"""Build physical curled UV-mapped GLB assets for all 6 IEEE paper pages and stacked manuscript."""
from __future__ import annotations

import json
import os
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image

from tools.glb_io import GlbBuilder, compute_vertex_normals
from tools.textures_pbr import make_archival_paper_back

# Exact US Letter (612 x 792) proportions matching the IEEE PDF
PAGE_W = 2.60
PAGE_H = 2.60 * (792.0 / 612.0)  # 3.364705882352941
SHEET_THICKNESS = 0.007  # proportional visible crisp physical edge (~0.4mm equivalent at hero scale)


def paper_curl_z(u: np.ndarray | float, v: np.ndarray | float, curl_scale: float = 1.0) -> np.ndarray | float:
    """Deterministic gentle archival page curl matching TS paperCurlZ(u, v).
    u in [0, 1] left->right, v in [0, 1] top->bottom.
    Gentle upward arch in middle + soft bottom-right leaf curl.
    """
    ru = np.maximum(0.0, (u - 0.72) / 0.28)
    rv = np.maximum(0.0, (v - 0.35) / 0.65)
    corner_lift = 0.055 * (ru ** 2.1) * (0.28 + 0.72 * (rv ** 1.35))
    mid_bow = 0.012 * np.sin(u * np.pi)
    return curl_scale * (corner_lift + mid_bow)


def build_sheet_geometry(nu: int = 36, nv: int = 48, curl_scale: float = 1.0):
    u = np.linspace(0.0, 1.0, nu + 1, dtype=np.float32)
    v = np.linspace(0.0, 1.0, nv + 1, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)  # shape (nv+1, nu+1)

    x = (uu - 0.5) * PAGE_W
    y = (0.5 - vv) * PAGE_H
    zc = paper_curl_z(uu, vv, curl_scale=curl_scale).astype(np.float32)

    half_t = SHEET_THICKNESS * 0.5
    front_pos = np.stack([x, y, zc + half_t], axis=-1).reshape(-1, 3)
    front_uv = np.stack([uu, vv], axis=-1).reshape(-1, 2)

    back_pos = np.stack([x, y, zc - half_t], axis=-1).reshape(-1, 3)
    back_uv = np.stack([1.0 - uu, vv], axis=-1).reshape(-1, 2)

    cols = nu + 1
    f_idx: List[int] = []
    b_idx: List[int] = []
    # Note: u increases +X, v increases -Y, so grid triangle (a, c, b) has front normal +Z!
    # Wait let's verify: a=(i,j), b=(i,j+1) [+X], c=(i+1,j) [-Y].
    # (c - a) x (b - a) = (0,-dy,0) x (dx,0,0) = (0, 0, +dx*dy)!
    for r in range(nv):
        for c in range(nu):
            a = r * cols + c
            b = a + 1
            cc = a + cols
            d = cc + 1
            f_idx.extend([a, cc, b, b, cc, d])
            b_idx.extend([a, b, cc, b, d, cc])

    f_idx_arr = np.array(f_idx, dtype=np.uint32)
    b_idx_arr = np.array(b_idx, dtype=np.uint32)
    f_norm = compute_vertex_normals(front_pos, f_idx_arr)
    b_norm = compute_vertex_normals(back_pos, b_idx_arr)

    # Perimeter closed strip around all 4 edges (top, right, bottom, left) so paper has real thickness
    ring_coords: List[Tuple[int, int]] = []
    for c in range(nu):
        ring_coords.append((0, c))
    for r in range(nv):
        ring_coords.append((r, nu))
    for c in range(nu, 0, -1):
        ring_coords.append((nv, c))
    for r in range(nv, 0, -1):
        ring_coords.append((r, 0))

    edge_pos: List[np.ndarray] = []
    edge_uv: List[List[float]] = []
    edge_idx: List[int] = []
    n_ring = len(ring_coords)
    for k in range(n_ring):
        r0, c0 = ring_coords[k]
        r1, c1 = ring_coords[(k + 1) % n_ring]
        i0 = r0 * cols + c0
        i1 = r1 * cols + c1
        base = len(edge_pos)
        edge_pos.extend([front_pos[i0], front_pos[i1], back_pos[i0], back_pos[i1]])
        edge_uv.extend([[0.0, 0.0], [1.0, 0.0], [0.0, 1.0], [1.0, 1.0]])
        # Quad winding outward along perimeter
        edge_idx.extend([base, base + 1, base + 2, base + 1, base + 3, base + 2])

    edge_pos_arr = np.array(edge_pos, dtype=np.float32)
    edge_uv_arr = np.array(edge_uv, dtype=np.float32)
    edge_idx_arr = np.array(edge_idx, dtype=np.uint32)
    edge_norm = compute_vertex_normals(edge_pos_arr, edge_idx_arr)

    return (
        (front_pos, f_idx_arr, f_norm, front_uv),
        (back_pos, b_idx_arr, b_norm, back_uv),
        (edge_pos_arr, edge_idx_arr, edge_norm, edge_uv_arr),
    )


def build_all_paper_assets(out_dir: str = 'public/assets/models') -> List[Dict]:
    records: List[Dict] = []
    back_img = make_archival_paper_back(512)

    # 1. Six individual full-page GLB sheets (preserving full 1870x2420 crisp print detail)
    for page_num in range(1, 7):
        page_path = f'public/assets/paper/page_{page_num}.png'
        page_img = Image.open(page_path).convert('RGB')

        builder = GlbBuilder()
        tex_front = builder.add_pil_image(page_img, name=f'paper_page_{page_num}_front', fmt='PNG')
        tex_back = builder.add_pil_image(back_img, name='paper_archival_back', fmt='JPEG', quality=88)

        # Crisp archival paper: subtle ivory-white diffuse albedo so IEEE text preserves high contrast under studio lighting
        mat_front = builder.add_material(
            name=f'page_{page_num}_face',
            base_color=(1.0, 1.0, 1.0, 1.0),
            metallic=0.0,
            roughness=0.85,
            base_tex=tex_front,
        )
        mat_back = builder.add_material(
            name='paper_archival_back_edge',
            base_color=(0.97, 0.96, 0.94, 1.0),
            metallic=0.0,
            roughness=0.92,
            base_tex=tex_back,
        )

        front, back, edge = build_sheet_geometry(nu=36, nv=48, curl_scale=1.0)
        prim_front = builder.add_primitive(front[0], front[1], front[2], front[3], material=mat_front)
        prim_back = builder.add_primitive(back[0], back[1], back[2], back[3], material=mat_back)
        prim_edge = builder.add_primitive(edge[0], edge[1], edge[2], edge[3], material=mat_back)

        mesh_idx = builder.add_mesh(f'paper_page_{page_num}_mesh', [prim_front, prim_back, prim_edge])
        builder.add_node(f'paper_page_{page_num}', mesh=mesh_idx, root=True)

        out_path = os.path.join(out_dir, f'paper_page_{page_num}.glb')
        info = builder.write(out_path)
        info['name'] = f'paper_page_{page_num}.glb'
        info['source'] = f'Rendered 220 DPI US Letter IEEE paper page {page_num} ({page_img.size[0]}x{page_img.size[1]})'
        info['aspect'] = round(PAGE_W / PAGE_H, 5)
        records.append(info)
        print(f'Built {out_path}: {info["bytes"]//1024} KB, {info["triangles"]} tris')

    # 2. Layered under-stack mesh (5 thin subtly offset archival sheets sitting right behind active page)
    stack_builder = GlbBuilder()
    tex_stack = stack_builder.add_pil_image(back_img, name='stack_archival_paper', fmt='JPEG', quality=86)
    mat_sheet = stack_builder.add_material(
        name='stack_sheet_mat',
        base_color=(0.94, 0.93, 0.91, 1.0),
        metallic=0.0,
        roughness=0.92,
        base_tex=tex_stack,
    )
    mat_shadow_sheet = stack_builder.add_material(
        name='stack_sheet_deep',
        base_color=(0.87, 0.86, 0.84, 1.0),
        metallic=0.0,
        roughness=0.94,
        base_tex=tex_stack,
    )

    layer_nodes: List[int] = []
    offsets = [
        (-0.025, -0.022, -0.018, 0.018, 0.80, mat_sheet),
        (0.032, -0.044, -0.034, -0.024, 0.65, mat_sheet),
        (-0.048, -0.068, -0.052, 0.032, 0.50, mat_shadow_sheet),
        (0.055, -0.090, -0.070, -0.016, 0.35, mat_shadow_sheet),
        (-0.018, -0.112, -0.088, 0.008, 0.20, mat_shadow_sheet),
    ]
    for li, (ox, oy, oz, rot_z, c_scale, mat_id) in enumerate(offsets):
        f, b, e = build_sheet_geometry(nu=18, nv=24, curl_scale=c_scale)
        p_all = np.vstack([f[0], b[0], e[0]])
        n_all = np.vstack([f[2], b[2], e[2]])
        u_all = np.vstack([f[3], b[3], e[3]])
        o1 = len(f[0])
        o2 = o1 + len(b[0])
        i_all = np.concatenate([f[1], b[1] + o1, e[1] + o2])
        prim = stack_builder.add_primitive(p_all, i_all, n_all, u_all, material=mat_id)
        m_id = stack_builder.add_mesh(f'stack_sheet_{li}', [prim])
        # quaternion for small Z rotation
        qz = float(np.sin(rot_z * 0.5))
        qw = float(np.cos(rot_z * 0.5))
        n_id = stack_builder.add_node(
            f'stack_sheet_{li}',
            mesh=m_id,
            translation=[ox, oy, oz],
            rotation=[0.0, 0.0, qz, qw],
            root=False,
        )
        layer_nodes.append(n_id)

    stack_builder.add_node('research_paper_stack_root', children=layer_nodes, root=True)
    stack_path = os.path.join(out_dir, 'research_paper_stack.glb')
    stack_info = stack_builder.write(stack_path)
    stack_info['name'] = 'research_paper_stack.glb'
    stack_info['source'] = 'Layered 5-sheet physical manuscript backing stack matching US Letter curl geometry'
    records.append(stack_info)
    print(f'Built {stack_path}: {stack_info["bytes"]//1024} KB, {stack_info["triangles"]} tris')
    return records


if __name__ == '__main__':
    build_all_paper_assets()
