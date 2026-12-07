"""Automated strict glTF 2.0 structural, material, pivot & manifest validator for all 18 GLB assets."""
from __future__ import annotations

import hashlib
import json
import os
import struct
import sys
from typing import Any, Dict, List

import numpy as np

from tools.glb_io import extract_glb_image, load_glb, read_accessor

MODELS_DIR = 'public/assets/models'

EXPECTED_CONTRACTS: Dict[str, Dict[str, Any]] = {
    'dish_pizza.glb': {'nodes': ['dish_pizza_root', 'plate_root', 'food_root'], 'grounded_y0': True, 'food': True},
    'dish_pasta.glb': {'nodes': ['dish_pasta_root', 'plate_root', 'food_root'], 'grounded_y0': True, 'food': True},
    'dish_sandwich.glb': {'nodes': ['dish_sandwich_root', 'plate_root', 'food_root'], 'grounded_y0': True, 'food': True},
    'rtx_gpu.glb': {'nodes': ['rtx_gpu_root', 'gpu_chassis', 'fan_left', 'fan_right'], 'grounded_y0': False, 'food': False},
    'webar_smartphone.glb': {'nodes': ['webar_smartphone_root', 'phone_chassis', 'screen'], 'grounded_y0': False, 'food': False},
    'printed_menu.glb': {'nodes': ['printed_menu_root'], 'grounded_y0': True, 'food': False},
    'camera_mini.glb': {'nodes': ['camera_mini_root'], 'grounded_y0': True, 'food': False},
    'turntable_studio_rig.glb': {'nodes': ['turntable_studio_rig_root', 'turntable_base', 'platter', 'tripod_camera', 'studio_floodlight'], 'grounded_y0': True, 'food': False},
    'boxing_ring.glb': {'nodes': ['boxing_ring_root'], 'grounded_y0': True, 'food': False},
    'balance_scale.glb': {'nodes': ['balance_scale_root', 'scale_column', 'beam', 'left_pan', 'right_pan'], 'grounded_y0': True, 'food': False},
    'pointer_hand.glb': {'nodes': ['pointer_hand_root', 'index_tip'], 'grounded_y0': True, 'food': False},
    'research_paper_stack.glb': {'nodes': ['research_paper_stack_root'], 'grounded_y0': False, 'food': False},
}
for _p in range(1, 7):
    EXPECTED_CONTRACTS[f'paper_page_{_p}.glb'] = {'nodes': [f'paper_page_{_p}'], 'grounded_y0': False, 'food': False, 'paper': True}


def _node_transform(node: Dict[str, Any]) -> np.ndarray:
    m = np.eye(4, dtype=np.float64)
    if 'matrix' in node:
        return np.array(node['matrix'], dtype=np.float64).reshape(4, 4).T
    t = node.get('translation', [0.0, 0.0, 0.0])
    s = node.get('scale', [1.0, 1.0, 1.0])
    q = node.get('rotation', [0.0, 0.0, 0.0, 1.0])
    x, y, z, w = q
    rot = np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0.0],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0.0],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0.0],
        [0.0, 0.0, 0.0, 1.0],
    ], dtype=np.float64)
    sc = np.diag([s[0], s[1], s[2], 1.0])
    tr = np.eye(4, dtype=np.float64)
    tr[:3, 3] = t
    return tr @ rot @ sc @ m


def validate_one(name: str, spec: Dict[str, Any]) -> Dict[str, Any]:
    path = os.path.join(MODELS_DIR, name)
    if not os.path.isfile(path):
        raise AssertionError(f'Missing required GLB: {path}')

    with open(path, 'rb') as f:
        raw = f.read()
    magic, ver, length = struct.unpack('<3I', raw[:12])
    assert magic == 0x46546C67 and ver == 2, f'{name}: invalid glTF header'
    assert length == len(raw), f'{name}: header length {length} != file length {len(raw)}'

    gltf, bin_blob = load_glb(path)
    nodes = gltf.get('nodes', [])
    node_names = {n.get('name') for n in nodes if n.get('name')}
    for req in spec['nodes']:
        assert req in node_names, f'{name}: missing required node "{req}" (found {sorted(node_names)})'

    # Validate images & dimensions
    images_meta = []
    for i, img_def in enumerate(gltf.get('images', [])):
        pil_img = extract_glb_image(gltf, bin_blob, i)
        w, h = pil_img.size
        assert 64 <= w <= 4096 and 64 <= h <= 4096, f'{name}: image {i} bad size {w}x{h}'
        images_meta.append(f'{w}x{h}')

    # Validate meshes/accessors/bounds & world bbox
    # Traverse scene hierarchy
    world_pts: List[np.ndarray] = []
    tri_total = 0

    def walk(node_idx: int, parent_mat: np.ndarray):
        nonlocal tri_total
        node = nodes[node_idx]
        wmat = parent_mat @ _node_transform(node)
        if 'mesh' in node:
            mesh = gltf['meshes'][node['mesh']]
            for prim in mesh.get('primitives', []):
                pos = read_accessor(gltf, bin_blob, prim['attributes']['POSITION'])
                assert np.all(np.isfinite(pos)), f'{name}: non-finite positions'
                if 'NORMAL' in prim['attributes']:
                    norm = read_accessor(gltf, bin_blob, prim['attributes']['NORMAL'])
                    assert np.all(np.isfinite(norm)), f'{name}: non-finite normals'
                if 'TEXCOORD_0' in prim['attributes']:
                    uv = read_accessor(gltf, bin_blob, prim['attributes']['TEXCOORD_0'])
                    assert np.all(np.isfinite(uv)), f'{name}: non-finite UVs'
                idx = read_accessor(gltf, bin_blob, prim['indices'])
                assert idx.min() >= 0 and idx.max() < len(pos), f'{name}: index out of bounds'
                tri_total += len(idx) // 3
                hom = np.hstack([pos, np.ones((len(pos), 1), dtype=np.float64)])
                world_pts.append((hom @ wmat.T)[:, :3])
        for c_idx in node.get('children', []):
            walk(c_idx, wmat)

    for r_idx in gltf['scenes'][gltf.get('scene', 0)]['nodes']:
        walk(r_idx, np.eye(4, dtype=np.float64))

    stacked = np.vstack(world_pts)
    bmin = stacked.min(axis=0)
    bmax = stacked.max(axis=0)
    size = bmax - bmin

    if spec.get('grounded_y0'):
        assert abs(float(bmin[1])) < 0.025, f'{name}: expected y0 grounded base, got min_y={bmin[1]:.4f}'

    if spec.get('paper'):
        aspect = float(size[0] / max(size[1], 1e-6))
        assert abs(aspect - (612.0 / 792.0)) < 0.015, f'{name}: bad US Letter aspect {aspect:.4f}'

    # Food PBR sanity: food materials must not be metallic!
    food_mat_keywords = ('pizza', 'pasta', 'ragu', 'rigatoni', 'mozzarella', 'basil', 'sandwich')
    for mat in gltf.get('materials', []):
        mname = mat.get('name', '').lower()
        pbr = mat.get('pbrMetallicRoughness', {})
        if any(k in mname for k in food_mat_keywords):
            assert float(pbr.get('metallicFactor', 1.0)) == 0.0, f'{name}: food material {mname} has non-zero metallicFactor'
            if 'metallicRoughnessTexture' in pbr:
                tex_idx = pbr['metallicRoughnessTexture']['index']
                img_idx = gltf['textures'][tex_idx]['source']
                mr_arr = np.asarray(extract_glb_image(gltf, bin_blob, img_idx).convert('RGB'))
                max_b = int(mr_arr[:, :, 2].max())
                assert max_b <= 10, f'{name}: food MR texture {mname} blue(metallic) max={max_b} > 10'

    sha = hashlib.sha256(raw).hexdigest()
    return {
        'name': name,
        'kb': round(len(raw) / 1024, 1),
        'tris': tri_total,
        'boundsMin': [round(float(x), 3) for x in bmin],
        'boundsMax': [round(float(x), 3) for x in bmax],
        'size': [round(float(x), 3) for x in size],
        'images': images_meta,
        'sha256_16': sha[:16],
        'sha256': sha,
    }


def main():
    failures = 0
    results: List[Dict[str, Any]] = []
    for name, spec in EXPECTED_CONTRACTS.items():
        try:
            res = validate_one(name, spec)
            results.append(res)
            print(f"[PASS] {name:26s} {res['kb']:7.1f} KB | {res['tris']:6d} tris | size={res['size']} | minY={res['boundsMin'][1]}")
        except Exception as exc:
            failures += 1
            print(f"[FAIL] {name:26s} -> {exc}")

    manifest_path = os.path.join(MODELS_DIR, 'ASSET_MANIFEST.json')
    if os.path.isfile(manifest_path):
        with open(manifest_path, 'r', encoding='utf-8') as f:
            man = json.load(f)
        by_name = {a['name']: a for a in man.get('assets', [])}
        for res in results:
            m = by_name.get(res['name'])
            if not m or m.get('sha256') != res['sha256']:
                failures += 1
                print(f"[FAIL] ASSET_MANIFEST checksum mismatch for {res['name']}")
    else:
        failures += 1
        print(f"[FAIL] Missing {manifest_path}")

    print(f'\nValidated {len(results)}/{len(EXPECTED_CONTRACTS)} GLBs cleanly ({failures} failures).')
    sys.exit(1 if failures else 0)


if __name__ == '__main__':
    main()
