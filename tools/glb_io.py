"""Pure-Python glTF 2.0 binary (.glb) reader, builder, normalizer, and helper library."""
from __future__ import annotations

import hashlib
import io
import json
import os
import struct
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image


def compute_vertex_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    """Compute area-weighted smooth vertex normals for indexed triangle meshes."""
    tris = positions[indices.reshape(-1, 3)]
    v0, v1, v2 = tris[:, 0], tris[:, 1], tris[:, 2]
    fn = np.cross(v1 - v0, v2 - v0)
    vn = np.zeros_like(positions, dtype=np.float64)
    idx3 = indices.reshape(-1, 3)
    np.add.at(vn, idx3[:, 0], fn)
    np.add.at(vn, idx3[:, 1], fn)
    np.add.at(vn, idx3[:, 2], fn)
    norms = np.linalg.norm(vn, axis=1, keepdims=True)
    norms = np.where(norms < 1e-12, 1.0, norms)
    vn = vn / norms
    zero_mask = np.linalg.norm(vn, axis=1) < 1e-6
    vn[zero_mask] = [0.0, 1.0, 0.0]
    return vn.astype(np.float32)


def pil_to_bytes(img: Image.Image, fmt: str = 'PNG', quality: int = 92) -> Tuple[bytes, str]:
    buf = io.BytesIO()
    if fmt.upper() == 'JPEG':
        img.convert('RGB').save(buf, format='JPEG', quality=quality, optimize=True)
        return buf.getvalue(), 'image/jpeg'
    img.save(buf, format='PNG', optimize=True)
    return buf.getvalue(), 'image/png'


def load_glb(path: str) -> Tuple[Dict[str, Any], bytes]:
    with open(path, 'rb') as f:
        data = f.read()
    magic, version, length = struct.unpack('<3I', data[:12])
    if magic != 0x46546C67 or version != 2:
        raise ValueError(f'Not a valid glTF 2.0 GLB: {path}')
    offset = 12
    gltf: Optional[Dict[str, Any]] = None
    bin_blob = b''
    while offset < length:
        chunk_len, chunk_type = struct.unpack('<2I', data[offset:offset + 8])
        chunk_data = data[offset + 8:offset + 8 + chunk_len]
        offset += 8 + chunk_len
        if chunk_type == 0x4E4F534A:
            gltf = json.loads(chunk_data.decode('utf-8'))
        elif chunk_type == 0x004E4942:
            bin_blob = chunk_data
    if gltf is None:
        raise ValueError(f'Missing JSON chunk in {path}')
    return gltf, bin_blob


def load_gltf(path: str) -> Tuple[Dict[str, Any], List[bytes], str]:
    base_dir = os.path.dirname(path)
    with open(path, 'r', encoding='utf-8') as f:
        gltf = json.load(f)
    buffers: List[bytes] = []
    for b in gltf.get('buffers', []):
        uri = b['uri']
        with open(os.path.join(base_dir, uri), 'rb') as bf:
            buffers.append(bf.read())
    return gltf, buffers, base_dir


def read_accessor(gltf: Dict[str, Any], bin_data: bytes, acc_idx: int) -> np.ndarray:
    acc = gltf['accessors'][acc_idx]
    bv = gltf['bufferViews'][acc['bufferView']]
    comp_map = {
        5120: np.int8,
        5121: np.uint8,
        5122: np.int16,
        5123: np.uint16,
        5125: np.uint32,
        5126: np.float32,
    }
    count_map = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    dtype = np.dtype(comp_map[acc['componentType']]).newbyteorder('<')
    n_comp = count_map[acc['type']]
    bv_offset = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    stride = bv.get('byteStride')
    count = acc['count']
    if stride and stride != dtype.itemsize * n_comp:
        out = np.empty((count, n_comp) if n_comp > 1 else (count,), dtype=dtype)
        for i in range(count):
            start = bv_offset + i * stride
            val = np.frombuffer(bin_data[start:start + dtype.itemsize * n_comp], dtype=dtype)
            out[i] = val if n_comp > 1 else val[0]
        return out
    total = count * n_comp
    arr = np.frombuffer(bin_data[bv_offset:bv_offset + total * dtype.itemsize], dtype=dtype, count=total)
    return arr.reshape((count, n_comp)).copy() if n_comp > 1 else arr.copy()


def extract_glb_image(gltf: Dict[str, Any], bin_data: bytes, img_idx: int) -> Image.Image:
    img_def = gltf['images'][img_idx]
    bv = gltf['bufferViews'][img_def['bufferView']]
    off = bv.get('byteOffset', 0)
    raw = bin_data[off:off + bv['byteLength']]
    return Image.open(io.BytesIO(raw)).copy()


class GlbBuilder:
    """Builds a self-contained glTF 2.0 binary (.glb) asset with clean nodes & PBR textures."""

    def __init__(self, generator: str = 'resource-aware-3dgs-asset-pipeline/1.0'):
        self.gltf: Dict[str, Any] = {
            'asset': {'version': '2.0', 'generator': generator},
            'scene': 0,
            'scenes': [{'name': 'Scene', 'nodes': []}],
            'nodes': [],
            'meshes': [],
            'materials': [],
            'textures': [],
            'images': [],
            'samplers': [
                {'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}
            ],
            'accessors': [],
            'bufferViews': [],
            'buffers': [{'byteLength': 0}],
        }
        self._buf = bytearray()

    def _append_bytes(self, data: bytes, align: int = 4, target: Optional[int] = None) -> int:
        pad = (-len(self._buf)) % align
        if pad:
            self._buf.extend(b'\x00' * pad)
        offset = len(self._buf)
        self._buf.extend(data)
        bv: Dict[str, Any] = {'buffer': 0, 'byteOffset': offset, 'byteLength': len(data)}
        if target is not None:
            bv['target'] = target
        self.gltf['bufferViews'].append(bv)
        return len(self.gltf['bufferViews']) - 1

    def add_image_bytes(self, data: bytes, mime_type: str, name: str = '') -> int:
        bv_idx = self._append_bytes(data, align=4)
        img: Dict[str, Any] = {'bufferView': bv_idx, 'mimeType': mime_type}
        if name:
            img['name'] = name
        self.gltf['images'].append(img)
        img_idx = len(self.gltf['images']) - 1
        self.gltf['textures'].append({'sampler': 0, 'source': img_idx})
        return len(self.gltf['textures']) - 1  # returns texture index

    def add_pil_image(self, img: Image.Image, name: str = '', fmt: str = 'PNG', quality: int = 92) -> int:
        raw, mime = pil_to_bytes(img, fmt=fmt, quality=quality)
        return self.add_image_bytes(raw, mime, name=name)

    def add_material(
        self,
        name: str,
        base_color: Tuple[float, float, float, float] = (1.0, 1.0, 1.0, 1.0),
        metallic: float = 0.0,
        roughness: float = 0.5,
        base_tex: Optional[int] = None,
        mr_tex: Optional[int] = None,
        normal_tex: Optional[int] = None,
        normal_scale: float = 1.0,
        emissive_factor: Optional[Tuple[float, float, float]] = None,
        emissive_tex: Optional[int] = None,
        double_sided: bool = False,
        alpha_mode: str = 'OPAQUE',
    ) -> int:
        pbr: Dict[str, Any] = {
            'baseColorFactor': [float(x) for x in base_color],
            'metallicFactor': float(metallic),
            'roughnessFactor': float(roughness),
        }
        if base_tex is not None:
            pbr['baseColorTexture'] = {'index': int(base_tex)}
        if mr_tex is not None:
            pbr['metallicRoughnessTexture'] = {'index': int(mr_tex)}
        mat: Dict[str, Any] = {
            'name': name,
            'pbrMetallicRoughness': pbr,
        }
        if normal_tex is not None:
            mat['normalTexture'] = {'index': int(normal_tex), 'scale': float(normal_scale)}
        if emissive_factor is not None:
            mat['emissiveFactor'] = [float(x) for x in emissive_factor]
        if emissive_tex is not None:
            mat['emissiveTexture'] = {'index': int(emissive_tex)}
        if double_sided:
            mat['doubleSided'] = True
        if alpha_mode != 'OPAQUE':
            mat['alphaMode'] = alpha_mode
        self.gltf['materials'].append(mat)
        return len(self.gltf['materials']) - 1

    def add_primitive(
        self,
        positions: np.ndarray,
        indices: np.ndarray,
        normals: Optional[np.ndarray] = None,
        uvs: Optional[np.ndarray] = None,
        material: int = 0,
    ) -> Dict[str, Any]:
        pos = np.ascontiguousarray(positions, dtype='<f4').reshape(-1, 3)
        if not np.all(np.isfinite(pos)):
            raise ValueError('Non-finite vertex positions detected')
        idx_flat = np.ascontiguousarray(indices).reshape(-1)
        if normals is None:
            norm = compute_vertex_normals(pos, idx_flat)
        else:
            norm = np.ascontiguousarray(normals, dtype='<f4').reshape(-1, 3)

        # Position accessor (ARRAY_BUFFER = 34962)
        pos_bv = self._append_bytes(pos.tobytes(), align=4, target=34962)
        pos_acc = len(self.gltf['accessors'])
        self.gltf['accessors'].append({
            'bufferView': pos_bv,
            'componentType': 5126,
            'count': int(len(pos)),
            'type': 'VEC3',
            'min': [float(x) for x in pos.min(axis=0)],
            'max': [float(x) for x in pos.max(axis=0)],
        })

        # Normal accessor
        norm_bv = self._append_bytes(norm.tobytes(), align=4, target=34962)
        norm_acc = len(self.gltf['accessors'])
        self.gltf['accessors'].append({
            'bufferView': norm_bv,
            'componentType': 5126,
            'count': int(len(norm)),
            'type': 'VEC3',
        })

        attrs: Dict[str, int] = {'POSITION': pos_acc, 'NORMAL': norm_acc}

        if uvs is not None:
            uv = np.ascontiguousarray(uvs, dtype='<f4').reshape(-1, 2)
            uv_bv = self._append_bytes(uv.tobytes(), align=4, target=34962)
            uv_acc = len(self.gltf['accessors'])
            self.gltf['accessors'].append({
                'bufferView': uv_bv,
                'componentType': 5126,
                'count': int(len(uv)),
                'type': 'VEC2',
            })
            attrs['TEXCOORD_0'] = uv_acc

        # Index accessor (ELEMENT_ARRAY_BUFFER = 34963)
        if len(pos) < 65535:
            idx_arr = np.ascontiguousarray(idx_flat, dtype='<u2')
            comp_type = 5123
        else:
            idx_arr = np.ascontiguousarray(idx_flat, dtype='<u4')
            comp_type = 5125
        idx_bv = self._append_bytes(idx_arr.tobytes(), align=4, target=34963)
        idx_acc = len(self.gltf['accessors'])
        self.gltf['accessors'].append({
            'bufferView': idx_bv,
            'componentType': comp_type,
            'count': int(len(idx_arr)),
            'type': 'SCALAR',
        })

        return {
            'attributes': attrs,
            'indices': idx_acc,
            'material': int(material),
        }

    def add_parts(self, parts: Any, material: int = 0) -> Dict[str, Any]:
        pos, idx, uv = parts.build()
        return self.add_primitive(pos, idx, None, uv, material=material)

    def add_mesh(self, name: str, primitives: List[Dict[str, Any]]) -> int:
        self.gltf['meshes'].append({'name': name, 'primitives': primitives})
        return len(self.gltf['meshes']) - 1

    def add_node(
        self,
        name: str,
        mesh: Optional[int] = None,
        translation: Optional[List[float]] = None,
        rotation: Optional[List[float]] = None,
        scale: Optional[List[float]] = None,
        children: Optional[List[int]] = None,
        root: bool = True,
    ) -> int:
        node: Dict[str, Any] = {'name': name}
        if mesh is not None:
            node['mesh'] = int(mesh)
        if translation is not None:
            node['translation'] = [float(x) for x in translation]
        if rotation is not None:
            node['rotation'] = [float(x) for x in rotation]
        if scale is not None:
            node['scale'] = [float(x) for x in scale]
        if children:
            node['children'] = [int(c) for c in children]
        self.gltf['nodes'].append(node)
        idx = len(self.gltf['nodes']) - 1
        if root:
            self.gltf['scenes'][0]['nodes'].append(idx)
        return idx

    def write(self, path: str) -> Dict[str, Any]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        # Clean empty top-level arrays so glTF validator stays happy
        for key in ('textures', 'images', 'materials', 'meshes', 'accessors', 'bufferViews'):
            if not self.gltf[key]:
                del self.gltf[key]
        if 'textures' not in self.gltf and 'samplers' in self.gltf:
            del self.gltf['samplers']

        # Pad BIN chunk to 4-byte boundary with zeros
        bin_pad = (-len(self._buf)) % 4
        if bin_pad:
            self._buf.extend(b'\x00' * bin_pad)
        if len(self._buf) == 0:
            del self.gltf['buffers']
            bin_bytes = b''
        else:
            self.gltf['buffers'][0]['byteLength'] = len(self._buf)
            bin_bytes = bytes(self._buf)

        json_bytes = json.dumps(self.gltf, separators=(',', ':')).encode('utf-8')
        json_pad = (-len(json_bytes)) % 4
        if json_pad:
            json_bytes += b' ' * json_pad

        total_len = 12 + 8 + len(json_bytes) + (8 + len(bin_bytes) if bin_bytes else 0)
        header = struct.pack('<3I', 0x46546C67, 2, total_len)
        json_hdr = struct.pack('<2I', len(json_bytes), 0x4E4F534A)
        parts = [header, json_hdr, json_bytes]
        if bin_bytes:
            parts.append(struct.pack('<2I', len(bin_bytes), 0x004E4942))
            parts.append(bin_bytes)

        out = b''.join(parts)
        with open(path, 'wb') as f:
            f.write(out)

        sha256 = hashlib.sha256(out).hexdigest()
        tri_count = 0
        for mesh in self.gltf.get('meshes', []):
            for prim in mesh.get('primitives', []):
                if 'indices' in prim:
                    tri_count += self.gltf['accessors'][prim['indices']]['count'] // 3
        return {
            'path': path,
            'bytes': len(out),
            'sha256': sha256,
            'triangles': tri_count,
            'nodes': [n.get('name') for n in self.gltf.get('nodes', [])],
            'images': len(self.gltf.get('images', [])),
        }
