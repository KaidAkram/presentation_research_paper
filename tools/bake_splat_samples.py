"""Offline area-weighted triangle surface sampler -> binary 3DGS presentation splats.

Reads finalized GLB assets (dish_pizza.glb, dish_pasta.glb, dish_sandwich.glb),
traverses strictly the `food_root` subtrees applying full node hierarchy matrices,
computes exact triangle areas, performs area-weighted barycentric sampling,
bilinearly samples the glTF textures (sRGB -> linear), computes right-handed local
tangent frames & anisotropic scales, appends a distinct low-opacity floating halo
group (opacity in [0.001, 0.025]), and writes compact Float32 binary buffers under
public/assets/splats/.
"""
from __future__ import annotations

import json
import os
from typing import Any, Dict, List, Tuple

import numpy as np
from PIL import Image

from tools.glb_io import compute_vertex_normals, extract_glb_image, load_glb, read_accessor

MODELS_DIR = 'public/models'
OUT_DIR = 'public/assets/splats'

SURFACE_COUNT = 5500
HALO_COUNT = 380


def _node_matrix(node: Dict[str, Any]) -> np.ndarray:
    if 'matrix' in node:
        return np.array(node['matrix'], dtype=np.float64).reshape(4, 4).T
    t = node.get('translation', [0.0, 0.0, 0.0])
    s = node.get('scale', [1.0, 1.0, 1.0])
    x, y, z, w = node.get('rotation', [0.0, 0.0, 0.0, 1.0])
    rot = np.array([
        [1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y - z * w), 2.0 * (x * z + y * w), 0.0],
        [2.0 * (x * y + z * w), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z - x * w), 0.0],
        [2.0 * (x * z - y * w), 2.0 * (y * z + x * w), 1.0 - 2.0 * (x * x + y * y), 0.0],
        [0.0, 0.0, 0.0, 1.0],
    ], dtype=np.float64)
    sc = np.diag([s[0], s[1], s[2], 1.0])
    tr = np.eye(4, dtype=np.float64)
    tr[:3, 3] = t
    return tr @ rot @ sc


def _srgb_to_linear(c: np.ndarray) -> np.ndarray:
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _bilinear_sample_repeat(img_lin: np.ndarray, uv: np.ndarray) -> np.ndarray:
    """img_lin: (H, W, 3) linear float32; uv: (N, 2) glTF UVs (0,0 top-left)."""
    h, w, _ = img_lin.shape
    u = np.mod(uv[:, 0], 1.0) * (w - 1)
    v = np.mod(uv[:, 1], 1.0) * (h - 1)
    x0 = np.floor(u).astype(np.int32)
    y0 = np.floor(v).astype(np.int32)
    x1 = (x0 + 1) % w
    y1 = (y0 + 1) % h
    fx = (u - x0)[:, None]
    fy = (v - y0)[:, None]
    c00 = img_lin[y0, x0]
    c10 = img_lin[y0, x1]
    c01 = img_lin[y1, x0]
    c11 = img_lin[y1, x1]
    return (c00 * (1 - fx) + c10 * fx) * (1 - fy) + (c01 * (1 - fx) + c11 * fx) * fy


def _rot_mat_to_quat(m: np.ndarray) -> np.ndarray:
    """Convert (N, 3, 3) proper rotation matrices [t1, t2, n] -> (N, 4) quaternions (qx, qy, qz, qw)."""
    n = len(m)
    q = np.zeros((n, 4), dtype=np.float32)
    for i in range(n):
        r = m[i]
        tr = r[0, 0] + r[1, 1] + r[2, 2]
        if tr > 0.0:
            s = np.sqrt(tr + 1.0) * 2.0
            q[i, 3] = 0.25 * s
            q[i, 0] = (r[2, 1] - r[1, 2]) / s
            q[i, 1] = (r[0, 2] - r[2, 0]) / s
            q[i, 2] = (r[1, 0] - r[0, 1]) / s
        elif r[0, 0] > r[1, 1] and r[0, 0] > r[2, 2]:
            s = np.sqrt(1.0 + r[0, 0] - r[1, 1] - r[2, 2]) * 2.0
            q[i, 3] = (r[2, 1] - r[1, 2]) / s
            q[i, 0] = 0.25 * s
            q[i, 1] = (r[0, 1] + r[1, 0]) / s
            q[i, 2] = (r[0, 2] + r[2, 0]) / s
        elif r[1, 1] > r[2, 2]:
            s = np.sqrt(1.0 + r[1, 1] - r[0, 0] - r[2, 2]) * 2.0
            q[i, 3] = (r[0, 2] - r[2, 0]) / s
            q[i, 0] = (r[0, 1] + r[1, 0]) / s
            q[i, 1] = 0.25 * s
            q[i, 2] = (r[1, 2] + r[2, 1]) / s
        else:
            s = np.sqrt(1.0 + r[2, 2] - r[0, 0] - r[1, 1]) * 2.0
            q[i, 3] = (r[1, 0] - r[0, 1]) / s
            q[i, 0] = (r[0, 2] + r[2, 0]) / s
            q[i, 1] = (r[1, 2] + r[2, 1]) / s
            q[i, 2] = 0.25 * s
        nrm = np.linalg.norm(q[i])
        if nrm > 1e-8:
            q[i] /= nrm
        else:
            q[i] = [0.0, 0.0, 0.0, 1.0]
    return q


def _collect_food_primitives(gltf: Dict[str, Any], bin_blob: bytes) -> List[Dict[str, Any]]:
    """Find `food_root` node index cleanly and accumulate all descendant mesh primitives in root space."""
    nodes = gltf.get('nodes', [])
    food_idx = None
    for idx, nd in enumerate(nodes):
        if nd.get('name') == 'food_root':
            food_idx = idx
            break
    if food_idx is None:
        raise ValueError('No food_root node found in GLB')

    # Find chain transform from scene root down to food_root's parent (in case food_root has ancestor offsets)
    world_mats: Dict[int, np.ndarray] = {}

    def walk(ni: int, pmat: np.ndarray):
        wmat = pmat @ _node_matrix(nodes[ni])
        world_mats[ni] = wmat
        for ci in nodes[ni].get('children', []):
            walk(ci, wmat)

    for r_idx in gltf['scenes'][gltf.get('scene', 0)]['nodes']:
        walk(r_idx, np.eye(4, dtype=np.float64))

    collected: List[Dict[str, Any]] = []

    def walk_food(ni: int):
        nd = nodes[ni]
        wmat = world_mats[ni]
        nmat = np.linalg.inv(wmat[:3, :3]).T
        if 'mesh' in nd:
            mesh = gltf['meshes'][nd['mesh']]
            for prim in mesh.get('primitives', []):
                pos = read_accessor(gltf, bin_blob, prim['attributes']['POSITION']).astype(np.float64)
                hom = np.hstack([pos, np.ones((len(pos), 1), dtype=np.float64)])
                w_pos = (hom @ wmat.T)[:, :3]

                idx = read_accessor(gltf, bin_blob, prim['indices']).astype(np.int64).reshape(-1, 3)

                if 'NORMAL' in prim['attributes']:
                    norm = read_accessor(gltf, bin_blob, prim['attributes']['NORMAL']).astype(np.float64)
                    w_norm = norm @ nmat.T
                else:
                    w_norm = compute_vertex_normals(w_pos.astype(np.float32), idx.astype(np.uint32)).astype(np.float64)
                n_len = np.linalg.norm(w_norm, axis=1, keepdims=True)
                w_norm = np.where(n_len > 1e-8, w_norm / np.maximum(n_len, 1e-8), np.array([0.0, 1.0, 0.0]))

                if 'TEXCOORD_0' in prim['attributes']:
                    uv = read_accessor(gltf, bin_blob, prim['attributes']['TEXCOORD_0']).astype(np.float64)
                else:
                    uv = np.zeros((len(w_pos), 2), dtype=np.float64)

                mat_idx = prim.get('material', 0)
                collected.append({
                    'pos': w_pos,
                    'norm': w_norm,
                    'uv': uv,
                    'idx': idx,
                    'mat_idx': mat_idx,
                })
        for ci in nd.get('children', []):
            walk_food(ci)

    walk_food(food_idx)
    return collected


def bake_dish_splats(variant: str, seed: int) -> Dict[str, Any]:
    glb_path = os.path.join(MODELS_DIR, f'dish_{variant}.glb')
    gltf, bin_blob = load_glb(glb_path)
    prims = _collect_food_primitives(gltf, bin_blob)

    # Decode material textures into linear RGB lookup tables
    mat_lin_textures: Dict[int, np.ndarray | None] = {}
    mat_factors: Dict[int, np.ndarray] = {}
    for mat_idx, mat in enumerate(gltf.get('materials', [])):
        pbr = mat.get('pbrMetallicRoughness', {})
        fac = np.array(pbr.get('baseColorFactor', [1.0, 1.0, 1.0, 1.0])[:3], dtype=np.float32)
        mat_factors[mat_idx] = fac
        if 'baseColorTexture' in pbr:
            tex_idx = pbr['baseColorTexture']['index']
            img_idx = gltf['textures'][tex_idx]['source']
            pil = extract_glb_image(gltf, bin_blob, img_idx).convert('RGB')
            arr_srgb = np.asarray(pil, dtype=np.float32) / 255.0
            mat_lin_textures[mat_idx] = _srgb_to_linear(arr_srgb).astype(np.float32)
        else:
            mat_lin_textures[mat_idx] = None

    # Concatenate triangles across all materials inside food_root while tracking per-triangle material index & area
    tri_p0: List[np.ndarray] = []
    tri_p1: List[np.ndarray] = []
    tri_p2: List[np.ndarray] = []
    tri_n0: List[np.ndarray] = []
    tri_n1: List[np.ndarray] = []
    tri_n2: List[np.ndarray] = []
    tri_uv0: List[np.ndarray] = []
    tri_uv1: List[np.ndarray] = []
    tri_uv2: List[np.ndarray] = []
    tri_mat: List[np.ndarray] = []

    for pr in prims:
        idx = pr['idx']
        tri_p0.append(pr['pos'][idx[:, 0]])
        tri_p1.append(pr['pos'][idx[:, 1]])
        tri_p2.append(pr['pos'][idx[:, 2]])
        tri_n0.append(pr['norm'][idx[:, 0]])
        tri_n1.append(pr['norm'][idx[:, 1]])
        tri_n2.append(pr['norm'][idx[:, 2]])
        tri_uv0.append(pr['uv'][idx[:, 0]])
        tri_uv1.append(pr['uv'][idx[:, 1]])
        tri_uv2.append(pr['uv'][idx[:, 2]])
        tri_mat.append(np.full(len(idx), pr['mat_idx'], dtype=np.int32))

    P0 = np.vstack(tri_p0)
    P1 = np.vstack(tri_p1)
    P2 = np.vstack(tri_p2)
    N0 = np.vstack(tri_n0)
    N1 = np.vstack(tri_n1)
    N2 = np.vstack(tri_n2)
    U0 = np.vstack(tri_uv0)
    U1 = np.vstack(tri_uv1)
    U2 = np.vstack(tri_uv2)
    TM = np.concatenate(tri_mat)

    e1 = P1 - P0
    e2 = P2 - P0
    cross_e = np.cross(e1, e2)
    areas = 0.5 * np.linalg.norm(cross_e, axis=1)
    valid = areas > 1e-10
    P0, P1, P2 = P0[valid], P1[valid], P2[valid]
    N0, N1, N2 = N0[valid], N1[valid], N2[valid]
    U0, U1, U2 = U0[valid], U1[valid], U2[valid]
    TM = TM[valid]
    areas = areas[valid]
    total_area = float(areas.sum())
    probs = areas / total_area

    rng = np.random.default_rng(seed)
    chosen_tris = rng.choice(len(areas), size=SURFACE_COUNT, replace=True, p=probs)

    # Uniform barycentric triangle coordinates (r1, r2)
    r1 = rng.random(SURFACE_COUNT)
    r2 = rng.random(SURFACE_COUNT)
    sr1 = np.sqrt(r1)
    w0 = (1.0 - sr1)[:, None]
    w1 = (sr1 * (1.0 - r2))[:, None]
    w2 = (sr1 * r2)[:, None]

    pos_s = (w0 * P0[chosen_tris] + w1 * P1[chosen_tris] + w2 * P2[chosen_tris]).astype(np.float32)
    nrm_s = w0 * N0[chosen_tris] + w1 * N1[chosen_tris] + w2 * N2[chosen_tris]
    n_len = np.linalg.norm(nrm_s, axis=1, keepdims=True)
    nrm_s = np.where(n_len > 1e-8, nrm_s / np.maximum(n_len, 1e-8), np.array([0.0, 1.0, 0.0])).astype(np.float32)
    uv_s = (w0 * U0[chosen_tris] + w1 * U1[chosen_tris] + w2 * U2[chosen_tris]).astype(np.float32)
    mat_s = TM[chosen_tris]

    # Sample linear surface color per material
    col_lin = np.zeros((SURFACE_COUNT, 3), dtype=np.float32)
    for m_idx in np.unique(mat_s):
        mask = mat_s == m_idx
        tex_lin = mat_lin_textures.get(int(m_idx))
        fac = mat_factors.get(int(m_idx), np.ones(3, dtype=np.float32))
        if tex_lin is not None:
            sampled = _bilinear_sample_repeat(tex_lin, uv_s[mask])
            col_lin[mask] = sampled * fac[None, :]
        else:
            jitter = rng.uniform(0.95, 1.05, size=(int(mask.sum()), 3)).astype(np.float32)
            col_lin[mask] = np.clip(fac[None, :] * jitter, 0.0, 1.0)

    # Construct tangent basis [t1, t2, n] -> SO(3) quaternion
    e_edge = (P1[chosen_tris] - P0[chosen_tris]).astype(np.float32)
    # Orthogonalize edge tangent against smooth normal
    dot_en = np.sum(e_edge * nrm_s, axis=1, keepdims=True)
    t1 = e_edge - dot_en * nrm_s
    t1_len = np.linalg.norm(t1, axis=1, keepdims=True)
    fallback_axis = np.where(np.abs(nrm_s[:, 0:1]) < 0.85, np.array([1.0, 0.0, 0.0], dtype=np.float32), np.array([0.0, 0.0, 1.0], dtype=np.float32))
    fb_t = np.cross(fallback_axis, nrm_s)
    t1 = np.where(t1_len > 1e-5, t1 / np.maximum(t1_len, 1e-5), fb_t / np.maximum(np.linalg.norm(fb_t, axis=1, keepdims=True), 1e-5))
    t2 = np.cross(nrm_s, t1)
    t2 = t2 / np.maximum(np.linalg.norm(t2, axis=1, keepdims=True), 1e-5)

    # Assemble (N, 3, 3) column basis [t1, t2, n]
    rot_mats = np.stack([t1, t2, nrm_s], axis=2).astype(np.float64)
    quats = _rot_mat_to_quat(rot_mats)

    # Compute physically anchored anisotropic covariance sigma scales
    # Total area divided by count determines tangent patch size; normal sigma is thin pancake
    avg_radius = np.sqrt(total_area / (np.pi * SURFACE_COUNT))
    # Modulate slightly with triangle sqrt(area) so broad surfaces fill seamlessly and tiny basil bits stay crisp
    tri_r = np.sqrt(areas[chosen_tris] / np.pi).astype(np.float32)
    sigma_base = np.clip(0.85 * avg_radius + 0.35 * tri_r, 0.011, 0.036)
    aniso = rng.uniform(0.82, 1.24, size=SURFACE_COUNT).astype(np.float32)
    sx = sigma_base * aniso
    sy = sigma_base / aniso
    sz = np.clip(sigma_base * rng.uniform(0.24, 0.38, size=SURFACE_COUNT).astype(np.float32), 0.004, 0.012)
    scales_s = np.stack([sx, sy, sz], axis=1).astype(np.float32)

    # Surface opacities safely well above any pruning cutoff (0.68..0.98)
    opacity_s = rng.uniform(0.68, 0.98, size=SURFACE_COUNT).astype(np.float32)

    # Identify outer boundary rim primitives (top 22% radial distance) + spike candidates (~every 7th upward-normal splat)
    radial_xz = np.hypot(pos_s[:, 0], pos_s[:, 2])
    r_thresh = np.percentile(radial_xz, 76)
    flags_s = np.zeros(SURFACE_COUNT, dtype=np.float32)
    is_boundary = radial_xz >= r_thresh
    flags_s = np.where(is_boundary, flags_s + 2.0, flags_s)
    is_spike = (np.arange(SURFACE_COUNT) % 7 == 0) & (nrm_s[:, 1] > 0.12)
    flags_s = np.where(is_spike, flags_s + 4.0, flags_s)
    phase_s = rng.random(SURFACE_COUNT).astype(np.float32)

    # Strictly separate HALO low-opacity outlier primitives (opacity in [0.001, 0.025])
    h_theta = rng.uniform(0.0, 2.0 * np.pi, size=HALO_COUNT).astype(np.float32)
    h_rad = rng.uniform(0.95, 1.55, size=HALO_COUNT).astype(np.float32)
    h_y = rng.uniform(0.04, 0.95, size=HALO_COUNT).astype(np.float32)
    pos_h = np.stack([np.cos(h_theta) * h_rad, h_y, np.sin(h_theta) * h_rad], axis=1).astype(np.float32)
    quat_h = np.tile(np.array([0.0, 0.0, 0.0, 1.0], dtype=np.float32), (HALO_COUNT, 1))
    scales_h = rng.uniform(0.018, 0.036, size=(HALO_COUNT, 3)).astype(np.float32)
    # Soft pale cool tint in linear RGB for pruning visibility without fighting dish contrast
    col_h = np.tile(np.array([0.36, 0.56, 0.92], dtype=np.float32), (HALO_COUNT, 1)) * rng.uniform(0.75, 1.15, size=(HALO_COUNT, 1)).astype(np.float32)
    opacity_h = np.linspace(0.0012, 0.0245, HALO_COUNT, dtype=np.float32)
    rng.shuffle(opacity_h)
    flags_h = np.ones(HALO_COUNT, dtype=np.float32)  # flag bit 1 = halo
    phase_h = rng.random(HALO_COUNT).astype(np.float32)

    # Combine [surface (0..5499), halo (5500..5879)] -> interleaved (5880, 16) float32
    pos_all = np.vstack([pos_s, pos_h])
    quat_all = np.vstack([quats, quat_h])
    scale_all = np.vstack([scales_s, scales_h])
    col_all = np.vstack([col_lin, col_h])
    op_all = np.concatenate([opacity_s, opacity_h])[:, None]
    fl_all = np.concatenate([flags_s, flags_h])[:, None]
    ph_all = np.concatenate([phase_s, phase_h])[:, None]

    packed = np.hstack([pos_all, quat_all, scale_all, col_all, op_all, fl_all, ph_all]).astype('<f4')
    assert np.all(np.isfinite(packed)), f'{variant}: non-finite baked splat values!'

    os.makedirs(OUT_DIR, exist_ok=True)
    bin_name = f'dish_{variant}.splatbin'
    bin_path = os.path.join(OUT_DIR, bin_name)
    packed.tofile(bin_path)

    print(
        f'Baked {bin_name}: {len(packed)} total ({SURFACE_COUNT} surface + {HALO_COUNT} halo), '
        f'area={total_area:.3f}, avg_r={avg_radius:.4f}, size={os.path.getsize(bin_path)//1024} KB'
    )
    return {
        'variant': variant,
        'file': f'/assets/splats/{bin_name}',
        'totalCount': int(len(packed)),
        'surfaceCount': SURFACE_COUNT,
        'haloCount': HALO_COUNT,
        'floatsPerSplat': 16,
        'surfaceArea': round(total_area, 4),
        'bytes': int(os.path.getsize(bin_path)),
    }


def main():
    dishes = []
    for var, seed in (('pizza', 101), ('pasta', 202), ('sandwich', 303)):
        dishes.append(bake_dish_splats(var, seed))

    manifest = {
        'format': 'float32-interleaved-16',
        'layout': [
            'pos.x', 'pos.y', 'pos.z',
            'quat.x', 'quat.y', 'quat.z', 'quat.w',
            'scale.x', 'scale.y', 'scale.z',
            'colorLin.r', 'colorLin.g', 'colorLin.b',
            'opacity', 'flags', 'phase',
        ],
        'note': (
            'Illustrative surface-sampled Gaussian splat clouds extracted offline by '
            'area-weighted barycentric sampling of food_root triangles from the normalized '
            'presentation GLBs; NOT trained 3DGS checkpoint files from the research experiments.'
        ),
        'dishes': {d['variant']: d for d in dishes},
    }
    with open(os.path.join(OUT_DIR, 'splats_manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)
    print('Wrote public/assets/splats/splats_manifest.json cleanly.')


if __name__ == '__main__':
    main()
