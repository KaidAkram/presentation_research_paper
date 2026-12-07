"""Reproducible asset preparation & procedural/hybrid modeling pipeline for all GLB assets."""
from __future__ import annotations

import json
import os
from typing import Any, Dict, List, Tuple

import numpy as np
from PIL import Image

from tools.glb_io import (
    GlbBuilder,
    compute_vertex_normals,
    extract_glb_image,
    load_glb,
    load_gltf,
    read_accessor,
)
from tools.mesh_geom import (
    MeshParts,
    make_basil_leaf,
    make_beveled_prism,
    make_box,
    make_curved_blade,
    make_cylinder,
    make_hollow_rigatoni,
    make_lathe,
    make_rounded_box,
    make_tube_along_curve,
    make_uv_sphere,
    transform_verts,
)
from tools.textures_pbr import (
    enhance_food_albedo,
    enrich_pizza_mr,
    enrich_sandwich_mr,
    enrich_walnut_wood,
    make_brass_textures,
    make_brushed_metal_textures,
    make_pasta_textures,
    make_printed_menu_spread,
    make_ragu_textures,
    make_ring_canvas_textures,
    make_smartphone_webar_screen,
    make_stoneware_textures,
)
from tools.build_paper_assets import build_all_paper_assets

OUT_DIR = 'public/assets/models'


def rot_axis_x(pts: np.ndarray, pivot: np.ndarray, angle_rad: float, weights: np.ndarray) -> np.ndarray:
    """Smoothly rotate points around +X passing through pivot, modulated by per-vertex weight [0..1]."""
    rel = pts - pivot
    ang = angle_rad * weights
    ca = np.cos(ang)
    sa = np.sin(ang)
    ny = rel[:, 1] * ca - rel[:, 2] * sa
    nz = rel[:, 1] * sa + rel[:, 2] * ca
    out = pts.copy()
    out[:, 1] = pivot[1] + ny
    out[:, 2] = pivot[2] + nz
    return out


def rot_axis_y(pts: np.ndarray, pivot: np.ndarray, angle_rad: float, weights: np.ndarray) -> np.ndarray:
    rel = pts - pivot
    ang = angle_rad * weights
    ca = np.cos(ang)
    sa = np.sin(ang)
    nx = rel[:, 0] * ca + rel[:, 2] * sa
    nz = -rel[:, 0] * sa + rel[:, 2] * ca
    out = pts.copy()
    out[:, 0] = pivot[0] + nx
    out[:, 2] = pivot[2] + nz
    return out


# ---------------------------------------------------------------------------
# 1. DISH PIZZA (Mint CC0 pizza refined + sculpted basil + Poly Haven walnut plate)
# ---------------------------------------------------------------------------
def build_dish_pizza() -> Dict[str, Any]:
    b = GlbBuilder()

    # Load Poly Haven carved_wooden_plate
    pg, pbufs, pdir = load_gltf('tmp/polyhaven/carved_wooden_plate/carved_wooden_plate.gltf')
    pprim = pg['meshes'][0]['primitives'][0]
    w_pos = read_accessor(pg, pbufs[0], pprim['attributes']['POSITION'])
    w_norm = read_accessor(pg, pbufs[0], pprim['attributes']['NORMAL'])
    w_uv = read_accessor(pg, pbufs[0], pprim['attributes']['TEXCOORD_0'])
    w_idx = read_accessor(pg, pbufs[0], pprim['indices'])

    # Normalize carved wooden plate: outer diameter ~2.16, center XZ, bottom y = 0.0
    cx = (w_pos[:, 0].min() + w_pos[:, 0].max()) * 0.5
    cz = (w_pos[:, 2].min() + w_pos[:, 2].max()) * 0.5
    w_pos[:, 0] -= cx
    w_pos[:, 2] -= cz
    w_pos *= 7.9
    w_pos[:, 1] -= w_pos[:, 1].min()

    wood_diff = enrich_walnut_wood(Image.open(os.path.join(pdir, 'textures/carved_wooden_plate_diff_1k.jpg')))
    wood_arm = Image.open(os.path.join(pdir, 'textures/carved_wooden_plate_arm_1k.jpg')).convert('RGB')
    # Ensure wood metallic B = 0, slight warm satin sheen G = 150..200
    warm_arr = np.asarray(wood_arm, dtype=np.uint8).copy()
    warm_arr[:, :, 2] = 0
    warm_arr[:, :, 1] = np.clip(warm_arr[:, :, 1].astype(np.int32) - 18, 95, 215).astype(np.uint8)
    wood_arm_clean = Image.fromarray(warm_arr, mode='RGB')
    wood_nor = Image.open(os.path.join(pdir, 'textures/carved_wooden_plate_nor_gl_1k.jpg')).convert('RGB')

    tex_w_alb = b.add_pil_image(wood_diff, 'wood_plate_alb', fmt='JPEG', quality=90)
    tex_w_arm = b.add_pil_image(wood_arm_clean, 'wood_plate_arm', fmt='PNG')
    tex_w_nor = b.add_pil_image(wood_nor, 'wood_plate_nor', fmt='JPEG', quality=90)
    mat_wood = b.add_material(
        'walnut_carved_plate',
        metallic=0.0,
        roughness=1.0,
        base_tex=tex_w_alb,
        mr_tex=tex_w_arm,
        normal_tex=tex_w_nor,
        normal_scale=1.1,
    )
    prim_plate = b.add_primitive(w_pos, w_idx, w_norm, w_uv, material=mat_wood)
    mesh_plate = b.add_mesh('plate_mesh', [prim_plate])
    n_plate = b.add_node('plate_root', mesh=mesh_plate, root=False)

    # Load Mint CC0 pizza candidate
    mg, mbin = load_glb('tmp/candidates/pizza_cand.glb')
    mprim = mg['meshes'][0]['primitives'][0]
    m_pos = read_accessor(mg, mbin, mprim['attributes']['POSITION'])
    m_norm = read_accessor(mg, mbin, mprim['attributes']['NORMAL'])
    m_uv = read_accessor(mg, mbin, mprim['attributes']['TEXCOORD_0'])
    m_idx = read_accessor(mg, mbin, mprim['indices'])

    m_pos[:, 0] -= (m_pos[:, 0].min() + m_pos[:, 0].max()) * 0.5
    m_pos[:, 2] -= (m_pos[:, 2].min() + m_pos[:, 2].max()) * 0.5
    m_pos *= 0.89
    m_pos[:, 1] -= m_pos[:, 1].min()
    # Set pizza cleanly on inner plate bed (~0.095 height inside carved wood plate)
    m_pos[:, 1] += 0.088

    raw_alb = extract_glb_image(mg, mbin, 0).resize((1024, 1024), Image.LANCZOS)
    raw_mr = extract_glb_image(mg, mbin, 1).resize((1024, 1024), Image.LANCZOS)
    raw_nor = extract_glb_image(mg, mbin, 2).resize((1024, 1024), Image.LANCZOS)
    enh_alb = enhance_food_albedo(raw_alb, sat=1.55, contrast=1.28, gamma=0.82, warm_shift=(1.08, 0.96, 0.84))
    clean_mr = enrich_pizza_mr(raw_mr, enh_alb)

    tex_p_alb = b.add_pil_image(enh_alb, 'pizza_alb', fmt='JPEG', quality=92)
    tex_p_mr = b.add_pil_image(clean_mr, 'pizza_mr', fmt='PNG')
    tex_p_nor = b.add_pil_image(raw_nor, 'pizza_nor', fmt='JPEG', quality=90)
    mat_pizza = b.add_material(
        'pizza_baked',
        metallic=0.0,
        roughness=1.0,
        base_tex=tex_p_alb,
        mr_tex=tex_p_mr,
        normal_tex=tex_p_nor,
        normal_scale=1.15,
    )
    prim_pizza = b.add_primitive(m_pos, m_idx, m_norm, m_uv, material=mat_pizza)

    # Fresh sculpted basil leaves scattered over mozzarella & pepperoni
    basil_parts = MeshParts()
    basil_spots = [
        (0.05, 0.255, 0.04, 0.12, 0.4, 0.05, 1.05),
        (-0.22, 0.252, -0.18, -0.08, 1.9, 0.10, 0.92),
        (0.28, 0.250, -0.22, 0.14, 3.2, -0.08, 0.88),
        (-0.14, 0.253, 0.30, 0.08, 4.7, 0.06, 0.95),
        (0.26, 0.248, 0.24, -0.12, 5.5, -0.10, 0.84),
        (-0.34, 0.250, 0.06, 0.15, 2.5, 0.08, 0.82),
    ]
    for bx, by, bz, rx, ry, rz, sc in basil_spots:
        lp, li, lu = make_basil_leaf(length=0.22 * sc, width=0.14 * sc, cup=0.025)
        lp = transform_verts(lp, translate=(bx, by, bz), rx=rx, ry=ry, rz=rz)
        basil_parts.add(lp, li, lu)
    bp, bi, bu = basil_parts.build()
    mat_basil = b.add_material(
        'fresh_basil',
        base_color=(0.14, 0.42, 0.16, 1.0),
        metallic=0.0,
        roughness=0.34,
        double_sided=True,
    )
    prim_basil = b.add_primitive(bp, bi, None, bu, material=mat_basil)

    mesh_food = b.add_mesh('food_mesh', [prim_pizza, prim_basil])
    n_food = b.add_node('food_root', mesh=mesh_food, root=False)
    b.add_node('dish_pizza_root', children=[n_plate, n_food], root=True)

    info = b.write(os.path.join(OUT_DIR, 'dish_pizza.glb'))
    info['name'] = 'dish_pizza.glb'
    info['source'] = (
        'Mint.gg CC0 pepperoni-pizza (enhanced albedo, dielectric roughness) + '
        'Poly Haven CC0 carved_wooden_plate (warm walnut finish) + sculpted basil garnish'
    )
    info['node_contract'] = ['dish_pizza_root', 'plate_root', 'food_root']
    print(f'Built dish_pizza.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 2. DISH PASTA (Glazed stoneware bowl + ragu + 56 hollow fluted rigatoni + mozzarella + basil)
# ---------------------------------------------------------------------------
def build_dish_pasta() -> Dict[str, Any]:
    b = GlbBuilder()

    # Bowl: wide dark glazed ceramic pasta bowl resting at y=0
    bowl_profile = [
        (0.00, 0.000),
        (0.42, 0.000),
        (0.46, 0.022),
        (0.68, 0.115),
        (0.88, 0.245),
        (0.98, 0.365),
        (1.01, 0.405),
        (0.985, 0.428),
        (0.935, 0.415),
        (0.84, 0.275),
        (0.62, 0.145),
        (0.32, 0.072),
        (0.00, 0.062),
    ]
    bp, bi, bu = make_lathe(bowl_profile, radial_seg=48)
    s_alb, s_orm, s_nor = make_stoneware_textures(512, base_rgb=(42, 49, 64), rough_val=0.28)
    tex_s_alb = b.add_pil_image(s_alb, 'bowl_alb', fmt='JPEG', quality=88)
    tex_s_orm = b.add_pil_image(s_orm, 'bowl_orm', fmt='PNG')
    tex_s_nor = b.add_pil_image(s_nor, 'bowl_nor', fmt='JPEG', quality=88)
    mat_bowl = b.add_material(
        'stoneware_bowl',
        metallic=0.0,
        roughness=1.0,
        base_tex=tex_s_alb,
        mr_tex=tex_s_orm,
        normal_tex=tex_s_nor,
    )
    prim_bowl = b.add_primitive(bp, bi, None, bu, material=mat_bowl)
    mesh_plate = b.add_mesh('plate_mesh', [prim_bowl])
    n_plate = b.add_node('plate_root', mesh=mesh_plate, root=False)

    # Sauce bed strictly nested inside inner stoneware bowl radius curve
    rp, ri, ru = make_uv_sphere(0.66, 0.12, 0.66, u_seg=28, v_seg=14, noise_amp=0.10, seed=11, center=(0.0, 0.205, 0.0))
    # Clamp radial & bottom vertices inside the glazed bowl cavity so zero sauce pokes outside
    r_horiz = np.hypot(rp[:, 0], rp[:, 2])
    r_max_allowed = np.where(rp[:, 1] < 0.24, 0.56, 0.72)
    shrink = np.where(r_horiz > r_max_allowed, r_max_allowed / np.maximum(r_horiz, 1e-5), 1.0)
    rp[:, 0] *= shrink
    rp[:, 2] *= shrink
    rp[:, 1] = np.maximum(rp[:, 1], 0.135)
    r_alb, r_orm, r_nor = make_ragu_textures(512)
    tex_r_alb = b.add_pil_image(r_alb, 'ragu_alb', fmt='JPEG', quality=90)
    tex_r_orm = b.add_pil_image(r_orm, 'ragu_orm', fmt='PNG')
    tex_r_nor = b.add_pil_image(r_nor, 'ragu_nor', fmt='JPEG', quality=90)
    mat_ragu = b.add_material(
        'tomato_ragu',
        metallic=0.0,
        roughness=1.0,
        base_tex=tex_r_alb,
        mr_tex=tex_r_orm,
        normal_tex=tex_r_nor,
        normal_scale=1.3,
    )
    prim_ragu = b.add_primitive(rp, ri, None, ru, material=mat_ragu)

    # 56 Hollow Curved Fluted Rigatoni Tubes arranged in an appetizing mound
    rig_parts = MeshParts()
    rng = np.random.default_rng(2026)
    base_tp, base_ti, base_tu = make_hollow_rigatoni(
        length=0.25, r_outer=0.052, r_inner=0.032, bend=0.038, length_seg=7, radial_seg=16, ridge_amp=0.0024, cut_tilt=0.18
    )
    # 3 concentric layered rings of nestled rigatoni
    for idx_t in range(56):
        ring_t = idx_t / 56.0
        ang = idx_t * 2.3999632 + rng.uniform(-0.18, 0.18)  # golden angle distribution
        rad = 0.62 * np.sqrt(ring_t)
        mound_h = 0.21 + 0.22 * (1.0 - (rad / 0.70) ** 2) + rng.uniform(-0.02, 0.035)
        px = np.cos(ang) * rad
        pz = np.sin(ang) * rad
        rx = rng.uniform(-0.55, 0.55)
        ry = rng.uniform(0.0, 2.0 * np.pi)
        rz = rng.uniform(-0.48, 0.48)
        sc = rng.uniform(0.90, 1.12)
        tp = transform_verts(base_tp, translate=(px, mound_h, pz), rx=rx, ry=ry, rz=rz, scale=(sc, sc, sc))
        rig_parts.add(tp, base_ti, base_tu)

    tp_all, ti_all, tu_all = rig_parts.build()
    p_alb, p_orm, p_nor = make_pasta_textures(512)
    tex_p_alb = b.add_pil_image(p_alb, 'pasta_alb', fmt='JPEG', quality=90)
    tex_p_orm = b.add_pil_image(p_orm, 'pasta_orm', fmt='PNG')
    tex_p_nor = b.add_pil_image(p_nor, 'pasta_nor', fmt='JPEG', quality=90)
    mat_pasta = b.add_material(
        'durum_rigatoni',
        metallic=0.0,
        roughness=1.0,
        base_tex=tex_p_alb,
        mr_tex=tex_p_orm,
        normal_tex=tex_p_nor,
        normal_scale=1.1,
    )
    prim_pasta = b.add_primitive(tp_all, ti_all, None, tu_all, material=mat_pasta)

    # Extra sauce droplets clinging around top pasta + creamy mozzarella curds + basil garnish
    mozz_parts = MeshParts()
    mozz_locs = [
        (0.10, 0.41, 0.06, 0.075, 0.042, 0.068, 1),
        (-0.18, 0.37, 0.14, 0.082, 0.038, 0.070, 2),
        (0.24, 0.34, -0.15, 0.068, 0.036, 0.062, 3),
        (-0.08, 0.39, -0.20, 0.074, 0.040, 0.058, 4),
        (-0.30, 0.31, -0.06, 0.065, 0.034, 0.060, 5),
        (0.04, 0.36, 0.28, 0.062, 0.032, 0.056, 6),
        (0.32, 0.29, 0.12, 0.058, 0.030, 0.054, 7),
        (-0.14, 0.34, -0.34, 0.054, 0.028, 0.052, 8),
    ]
    for mx, my, mz, s0, s1, s2, sd in mozz_locs:
        mp, mi, mu = make_uv_sphere(s0, s1, s2, u_seg=14, v_seg=10, noise_amp=0.18, seed=sd, center=(mx, my, mz))
        mozz_parts.add(mp, mi, mu)
    mp_all, mi_all, mu_all = mozz_parts.build()
    mat_mozz = b.add_material('melted_mozzarella', base_color=(0.98, 0.93, 0.78, 1.0), metallic=0.0, roughness=0.25)
    prim_mozz = b.add_primitive(mp_all, mi_all, None, mu_all, material=mat_mozz)

    basil_parts = MeshParts()
    for bx, by, bz, rx, ry, rz in [
        (0.02, 0.47, 0.01, 0.20, 0.3, -0.1),
        (-0.09, 0.45, 0.07, 0.15, 2.2, 0.15),
        (0.11, 0.43, -0.08, -0.18, 4.1, 0.12),
        (-0.18, 0.38, -0.12, 0.22, 5.4, -0.18),
        (0.19, 0.38, 0.11, 0.12, 1.1, -0.15),
    ]:
        lp, li, lu = make_basil_leaf(length=0.22, width=0.14, cup=0.028)
        basil_parts.add(transform_verts(lp, translate=(bx, by, bz), rx=rx, ry=ry, rz=rz), li, lu)
    lp_all, li_all, lu_all = basil_parts.build()
    mat_basil = b.add_material('fresh_basil', base_color=(0.13, 0.40, 0.15, 1.0), metallic=0.0, roughness=0.34, double_sided=True)
    prim_basil = b.add_primitive(lp_all, li_all, None, lu_all, material=mat_basil)

    mesh_food = b.add_mesh('food_mesh', [prim_ragu, prim_pasta, prim_mozz, prim_basil])
    n_food = b.add_node('food_root', mesh=mesh_food, root=False)
    b.add_node('dish_pasta_root', children=[n_plate, n_food], root=True)

    info = b.write(os.path.join(OUT_DIR, 'dish_pasta.glb'))
    info['name'] = 'dish_pasta.glb'
    info['source'] = (
        'Authored procedural culinary 3D model: glazed stoneware bowl, ragu mound, '
        '56 curved hollow fluted rigatoni tubes, melted mozzarella curds, and basil leaves'
    )
    info['node_contract'] = ['dish_pasta_root', 'plate_root', 'food_root']
    print(f'Built dish_pasta.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 3. DISH SANDWICH (Mint CC0 sandwich refined + artisanal matte black ceramic plate)
# ---------------------------------------------------------------------------
def build_dish_sandwich() -> Dict[str, Any]:
    b = GlbBuilder()

    # Sleek matte-black ceramic architectural plate resting at y=0
    plate_profile = [
        (0.00, 0.000),
        (0.70, 0.000),
        (0.80, 0.015),
        (1.03, 0.088),
        (1.05, 0.105),
        (1.01, 0.116),
        (0.76, 0.045),
        (0.66, 0.036),
        (0.00, 0.036),
    ]
    pp, pi, pu = make_lathe(plate_profile, radial_seg=48)
    s_alb, s_orm, s_nor = make_stoneware_textures(512, base_rgb=(28, 32, 42), rough_val=0.44)
    tex_p_alb = b.add_pil_image(s_alb, 'black_plate_alb', fmt='JPEG', quality=88)
    tex_p_orm = b.add_pil_image(s_orm, 'black_plate_orm', fmt='PNG')
    tex_p_nor = b.add_pil_image(s_nor, 'black_plate_nor', fmt='JPEG', quality=88)
    mat_plate = b.add_material(
        'matte_black_plate',
        metallic=0.0,
        roughness=1.0,
        base_tex=tex_p_alb,
        mr_tex=tex_p_orm,
        normal_tex=tex_p_nor,
    )
    prim_plate = b.add_primitive(pp, pi, None, pu, material=mat_plate)
    mesh_plate = b.add_mesh('plate_mesh', [prim_plate])
    n_plate = b.add_node('plate_root', mesh=mesh_plate, root=False)

    # Load Mint CC0 club sandwich
    sg, sbin = load_glb('tmp/candidates/sandwich_cand.glb')
    sprim = sg['meshes'][0]['primitives'][0]
    s_pos = read_accessor(sg, sbin, sprim['attributes']['POSITION'])
    s_norm = read_accessor(sg, sbin, sprim['attributes']['NORMAL'])
    s_uv = read_accessor(sg, sbin, sprim['attributes']['TEXCOORD_0'])
    s_idx = read_accessor(sg, sbin, sprim['indices'])

    s_pos[:, 0] -= (s_pos[:, 0].min() + s_pos[:, 0].max()) * 0.5
    s_pos[:, 2] -= (s_pos[:, 2].min() + s_pos[:, 2].max()) * 0.5
    s_pos *= 0.80
    s_pos[:, 1] -= s_pos[:, 1].min()
    s_pos[:, 1] += 0.036  # sits solidly on ceramic plate center surface

    raw_alb = extract_glb_image(sg, sbin, 0).resize((1024, 1024), Image.LANCZOS)
    raw_mr = extract_glb_image(sg, sbin, 1).resize((1024, 1024), Image.LANCZOS)
    raw_nor = extract_glb_image(sg, sbin, 2).resize((1024, 1024), Image.LANCZOS)
    enh_alb = enhance_food_albedo(raw_alb, sat=1.54, contrast=1.24, gamma=0.83, warm_shift=(1.05, 0.99, 0.86))
    clean_mr = enrich_sandwich_mr(raw_mr, enh_alb)

    tex_s_alb = b.add_pil_image(enh_alb, 'sandwich_alb', fmt='JPEG', quality=92)
    tex_s_mr = b.add_pil_image(clean_mr, 'sandwich_mr', fmt='PNG')
    tex_s_nor = b.add_pil_image(raw_nor, 'sandwich_nor', fmt='JPEG', quality=90)
    mat_sand = b.add_material(
        'club_sandwich',
        metallic=0.0,
        roughness=1.0,
        base_tex=tex_s_alb,
        mr_tex=tex_s_mr,
        normal_tex=tex_s_nor,
        normal_scale=1.1,
    )
    prim_sand = b.add_primitive(s_pos, s_idx, s_norm, s_uv, material=mat_sand)
    mesh_food = b.add_mesh('food_mesh', [prim_sand])
    n_food = b.add_node('food_root', mesh=mesh_food, root=False)
    b.add_node('dish_sandwich_root', children=[n_plate, n_food], root=True)

    info = b.write(os.path.join(OUT_DIR, 'dish_sandwich.glb'))
    info['name'] = 'dish_sandwich.glb'
    info['source'] = (
        'Mint.gg CC0 club-sandwich (warm toasted bread/fillings, zero metallic, dielectric PBR) + '
        'crafted matte-black stoneware restaurant plate'
    )
    info['node_contract'] = ['dish_sandwich_root', 'plate_root', 'food_root']
    print(f'Built dish_sandwich.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 4. RTX GPU (Precision dual-axial workstation GPU with articulating fan_left & fan_right)
# ---------------------------------------------------------------------------
def build_rtx_gpu() -> Dict[str, Any]:
    b = GlbBuilder()

    sh_alb, sh_orm, sh_nor = make_brushed_metal_textures(512, base_rgb=(54, 62, 76), metallic=0.86, roughness=0.30)
    bp_alb, bp_orm, bp_nor = make_brushed_metal_textures(512, base_rgb=(132, 140, 156), metallic=0.90, roughness=0.25)
    cu_alb, cu_orm, cu_nor = make_brushed_metal_textures(512, base_rgb=(205, 118, 68), metallic=0.94, roughness=0.22)

    mat_shroud = b.add_material(
        'titanium_shroud', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(sh_alb, 'shroud_alb', fmt='JPEG', quality=90),
        mr_tex=b.add_pil_image(sh_orm, 'shroud_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(sh_nor, 'shroud_nor', fmt='JPEG', quality=88),
    )
    mat_silver = b.add_material(
        'anodized_aluminum', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(bp_alb, 'alu_alb', fmt='JPEG', quality=90),
        mr_tex=b.add_pil_image(bp_orm, 'alu_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(bp_nor, 'alu_nor', fmt='JPEG', quality=88),
    )
    mat_copper = b.add_material(
        'copper_heatpipe', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(cu_alb, 'cu_alb', fmt='JPEG', quality=90),
        mr_tex=b.add_pil_image(cu_orm, 'cu_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(cu_nor, 'cu_nor', fmt='JPEG', quality=88),
    )
    mat_pcb = b.add_material('matte_pcb', base_color=(0.06, 0.08, 0.11, 1.0), metallic=0.1, roughness=0.62)
    mat_gold = b.add_material('pcie_gold_pins', base_color=(0.90, 0.72, 0.22, 1.0), metallic=0.95, roughness=0.20)
    mat_led = b.add_material(
        'rtx_edge_led',
        base_color=(0.25, 0.78, 1.0, 1.0),
        metallic=0.1,
        roughness=0.25,
        emissive_factor=(0.20, 0.68, 0.96),
    )

    shroud_parts = MeshParts()
    alu_parts = MeshParts()
    copper_parts = MeshParts()
    pcb_parts = MeshParts()
    gold_parts = MeshParts()
    led_parts = MeshParts()

    # Main PCB substrate inside shroud
    pcb_parts.add(*make_beveled_prism(2.58, 1.04, 0.036, corner_r=0.05, edge_bevel=0.006, center=(-0.03, 0.0, -0.10)))
    # PCIe x16 edge connector tab & gold contact fingers along -Y
    pcb_parts.add(*make_box(1.38, 0.12, 0.032, center=(-0.38, -0.58, -0.10)))
    for px in np.linspace(-1.02, 0.24, 34):
        gold_parts.add(*make_box(0.022, 0.095, 0.038, center=(float(px), -0.59, -0.10)))

    # Brushed backplate (-Z) & top aluminum cooling fins
    alu_parts.add(*make_beveled_prism(2.74, 1.14, 0.038, corner_r=0.06, edge_bevel=0.01, center=(0.0, 0.0, -0.155)))
    for fx in np.linspace(-1.26, 1.26, 36):
        alu_parts.add(*make_box(0.016, 1.06, 0.18, center=(float(fx), 0.0, -0.02)))

    # Sculpted Front Shroud cowling built around two recessed fan chambers (clean bezel borders!)
    # Upper & Lower longitudinal magnesium bridge rails + Center X-bridge + Left/Right endcaps
    shroud_parts.add(*make_beveled_prism(2.80, 0.145, 0.24, corner_r=0.04, edge_bevel=0.018, center=(0.0, 0.525, 0.05)))
    shroud_parts.add(*make_beveled_prism(2.80, 0.145, 0.24, corner_r=0.04, edge_bevel=0.018, center=(0.0, -0.525, 0.05)))
    shroud_parts.add(*make_beveled_prism(0.28, 1.18, 0.25, corner_r=0.05, edge_bevel=0.02, center=(-1.26, 0.0, 0.05)))
    shroud_parts.add(*make_beveled_prism(0.28, 1.18, 0.25, corner_r=0.05, edge_bevel=0.02, center=(1.26, 0.0, 0.05)))
    shroud_parts.add(*make_beveled_prism(0.26, 1.14, 0.26, corner_r=0.04, edge_bevel=0.02, center=(0.0, 0.0, 0.05)))

    # Dual cylindrical shroud fan rings (aluminum machined trim bevels framing each 9-blade fan)
    for fx in (-0.64, 0.64):
        ring_prof = [
            (0.455, -0.09), (0.505, -0.09), (0.515, 0.07), (0.49, 0.10), (0.455, 0.10), (0.448, 0.04), (0.455, -0.09)
        ]
        rp, ri, ru = make_lathe(ring_prof, radial_seg=42)
        alu_parts.add(transform_verts(rp, translate=(fx, 0.0, 0.115), rx=np.pi * 0.5), ri, ru)

    # 4 sintered copper heatpipes sweeping horizontally across the fin bay & wrapping the right end
    for hz_off, hy_off in ((-0.26, 0.04), (-0.09, 0.05), (0.09, 0.05), (0.26, 0.04)):
        pts = np.array([
            [-1.18, hz_off * 0.7, -0.03 + hy_off],
            [-0.4, hz_off, 0.02 + hy_off],
            [0.5, hz_off, 0.02 + hy_off],
            [1.18, hz_off * 0.85, -0.01 + hy_off],
            [1.30, hz_off * 0.4, -0.06],
        ])
        copper_parts.add(*make_tube_along_curve(pts, 0.030, radial_seg=10, closed_caps=True))

    # Brushed stainless steel I/O PCIe Bracket (-X end) + DisplayPort/HDMI blocks
    alu_parts.add(*make_box(0.04, 1.24, 0.36, center=(-1.41, -0.02, -0.02)))
    alu_parts.add(*make_box(0.18, 0.04, 0.36, center=(-1.48, 0.58, -0.02)))  # mounting ear
    for py in (-0.32, -0.10, 0.12, 0.34):
        pcb_parts.add(*make_box(0.06, 0.14, 0.11, center=(-1.425, py, -0.05)))

    # 12VHPWR power header & Restrained Cyan GeForce/Research Accent LED strip on top rail
    pcb_parts.add(*make_box(0.26, 0.12, 0.14, center=(0.45, 0.61, -0.01)))
    led_parts.add(*make_beveled_prism(1.75, 0.042, 0.07, corner_r=0.015, edge_bevel=0.005, center=(-0.22, 0.605, 0.08)))

    body_mesh = b.add_mesh('gpu_body_mesh', [
        b.add_parts(shroud_parts, material=mat_shroud),
        b.add_parts(alu_parts, material=mat_silver),
        b.add_parts(copper_parts, material=mat_copper),
        b.add_parts(pcb_parts, material=mat_pcb),
        b.add_parts(gold_parts, material=mat_gold),
        b.add_parts(led_parts, material=mat_led),
    ])
    n_body = b.add_node('gpu_chassis', mesh=body_mesh, root=False)

    # Articulated 9-Blade Axial Cooling Fans (rotation around local +Z axis!)
    def build_fan_mesh(name_prefix: str) -> int:
        hub_parts = MeshParts()
        blade_parts = MeshParts()
        # Stepped brushed metallic rotor hub (cylinder axis along Z after rx=+pi/2)
        hp, hi, hu = make_cylinder(0.135, 0.145, 0.075, radial_seg=28)
        hub_parts.add(transform_verts(hp, rx=np.pi * 0.5), hi, hu)
        cp, ci, cu = make_cylinder(0.105, 0.105, 0.082, radial_seg=24)
        hub_parts.add(transform_verts(cp, rx=np.pi * 0.5), ci, cu)

        bp, bi, bu = make_curved_blade(r_inner=0.125, r_outer=0.428, chord=0.118, thickness=0.014, pitch_deg=32.0)
        for bi_k in range(9):
            ang = (bi_k / 9.0) * 2.0 * np.pi
            blade_parts.add(transform_verts(bp, rz=ang), bi, bu)

        # Thin outer aerodynamic tip shroud linking the 9 blades cleanly (matches axial-tech RTX fans)
        tip_prof = [(0.422, -0.025), (0.440, -0.025), (0.440, 0.025), (0.422, 0.025), (0.422, -0.025)]
        tp, ti, tu = make_lathe(tip_prof, radial_seg=36)
        blade_parts.add(transform_verts(tp, rx=np.pi * 0.5), ti, tu)

        return b.add_mesh(f'{name_prefix}_mesh', [
            b.add_parts(hub_parts, material=mat_silver),
            b.add_parts(blade_parts, material=mat_shroud),
        ])

    fan_mesh_l = build_fan_mesh('fan_left')
    fan_mesh_r = build_fan_mesh('fan_right')
    n_fan_l = b.add_node('fan_left', mesh=fan_mesh_l, translation=[-0.64, 0.0, 0.145], root=False)
    n_fan_r = b.add_node('fan_right', mesh=fan_mesh_r, translation=[0.64, 0.0, 0.145], root=False)
    b.add_node('rtx_gpu_root', children=[n_body, n_fan_l, n_fan_r], root=True)

    info = b.write(os.path.join(OUT_DIR, 'rtx_gpu.glb'))
    info['name'] = 'rtx_gpu.glb'
    info['source'] = 'Authored CAD-precision hard-surface RTX 3070 Ti dual-fan workstation GPU'
    info['node_contract'] = ['rtx_gpu_root', 'gpu_chassis', 'fan_left', 'fan_right']
    info['fan_axis'] = 'Z'
    print(f'Built rtx_gpu.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 5. WEBAR SMARTPHONE (Machined titanium flagship + triple lens array + emissive screen)
# ---------------------------------------------------------------------------
def build_webar_smartphone() -> Dict[str, Any]:
    b = GlbBuilder()

    ti_alb, ti_orm, ti_nor = make_brushed_metal_textures(512, base_rgb=(188, 194, 206), metallic=0.90, roughness=0.26)
    mat_titanium = b.add_material(
        'brushed_titanium_rail', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(ti_alb, 'ti_alb', fmt='JPEG', quality=88),
        mr_tex=b.add_pil_image(ti_orm, 'ti_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(ti_nor, 'ti_nor', fmt='JPEG', quality=88),
    )
    mat_back_glass = b.add_material('frosted_slate_glass', base_color=(0.14, 0.17, 0.24, 1.0), metallic=0.15, roughness=0.32)
    mat_front_bezel = b.add_material('ceramic_shield_bezel', base_color=(0.04, 0.05, 0.08, 1.0), metallic=0.1, roughness=0.12)
    mat_lens_sapphire = b.add_material('camera_sapphire_optic', base_color=(0.05, 0.11, 0.22, 1.0), metallic=0.25, roughness=0.06)

    scr_img = make_smartphone_webar_screen(512, 1024)
    tex_scr = b.add_pil_image(scr_img, 'webar_screen_ui', fmt='PNG')
    mat_screen = b.add_material(
        'oled_webar_screen',
        base_color=(1.0, 1.0, 1.0, 1.0),
        metallic=0.0,
        roughness=0.14,
        base_tex=tex_scr,
        emissive_factor=(0.68, 0.74, 0.85),
        emissive_tex=tex_scr,
    )

    ti_parts = MeshParts()
    back_parts = MeshParts()
    bezel_parts = MeshParts()
    optic_parts = MeshParts()

    # Main titanium chassis frame (1.14 x 2.34 x 0.11)
    ti_parts.add(*make_beveled_prism(1.14, 2.34, 0.106, corner_r=0.16, edge_bevel=0.016))
    # Side power button (+X) & dual volume buttons + Action button (-X)
    ti_parts.add(*make_rounded_box(0.028, 0.22, 0.036, radius=0.008, center=(0.576, 0.28, 0.0)))
    ti_parts.add(*make_rounded_box(0.028, 0.09, 0.036, radius=0.008, center=(-0.576, 0.48, 0.0)))
    ti_parts.add(*make_rounded_box(0.028, 0.16, 0.036, radius=0.008, center=(-0.576, 0.28, 0.0)))
    ti_parts.add(*make_rounded_box(0.028, 0.16, 0.036, radius=0.008, center=(-0.576, 0.08, 0.0)))

    # Front black glass bezel slab (+Z) & matte back glass slab (-Z)
    bezel_parts.add(*make_beveled_prism(1.09, 2.29, 0.022, corner_r=0.14, edge_bevel=0.006, center=(0.0, 0.0, 0.045)))
    back_parts.add(*make_beveled_prism(1.09, 2.29, 0.020, corner_r=0.14, edge_bevel=0.005, center=(0.0, 0.0, -0.045)))

    # Rear Camera Island bump (-Z at upper-left) + 3 Titanium Rings + Sapphire Optics
    back_parts.add(*make_beveled_prism(0.46, 0.48, 0.034, corner_r=0.09, edge_bevel=0.008, center=(-0.25, 0.80, -0.068)))
    for lx, ly in ((-0.34, 0.90), (-0.34, 0.70), (-0.15, 0.80)):
        rp, ri, ru = make_cylinder(0.074, 0.078, 0.022, radial_seg=24)
        ti_parts.add(transform_verts(rp, translate=(lx, ly, -0.088), rx=np.pi * 0.5), ri, ru)
        op, oi, ou = make_cylinder(0.056, 0.056, 0.024, radial_seg=20)
        optic_parts.add(transform_verts(op, translate=(lx, ly, -0.090), rx=np.pi * 0.5), oi, ou)

    body_mesh = b.add_mesh('phone_body_mesh', [
        b.add_parts(ti_parts, material=mat_titanium),
        b.add_parts(back_parts, material=mat_back_glass),
        b.add_parts(bezel_parts, material=mat_front_bezel),
        b.add_parts(optic_parts, material=mat_lens_sapphire),
    ])
    n_body = b.add_node('phone_chassis', mesh=body_mesh, root=False)

    # Crisp flat UV-mapped OLED screen node facing +Z (width 1.02, height 2.21, z=+0.058)
    sx, sy = 1.02, 2.21
    # Rounded rectangle UV display grid
    sp, si, su = make_beveled_prism(sx, sy, 0.004, corner_r=0.11, edge_bevel=0.001, corner_segs=6, center=(0.0, 0.0, 0.0565))
    # Ensure front vertices have exact top-left UV (v_glTF = 0 at top +Y -> (0.5 - y/sy))
    #Wait: make_beveled_prism front cap has uvs = [x/sx+0.5, y/sy+0.5]; flip V so top +Y maps to v=0!
    su_fixed = su.copy()
    su_fixed[:, 0] = sp[:, 0] / sx + 0.5
    su_fixed[:, 1] = 0.5 - sp[:, 1] / sy
    scr_mesh = b.add_mesh('screen_mesh', [b.add_primitive(sp, si, None, su_fixed, material=mat_screen)])
    n_scr = b.add_node('screen', mesh=scr_mesh, root=False)

    b.add_node('webar_smartphone_root', children=[n_body, n_scr], root=True)

    info = b.write(os.path.join(OUT_DIR, 'webar_smartphone.glb'))
    info['name'] = 'webar_smartphone.glb'
    info['source'] = 'Authored CAD-precision titanium smartphone with UV-mapped WebAR food menu OLED screen'
    info['node_contract'] = ['webar_smartphone_root', 'phone_chassis', 'screen']
    info['screen_facing'] = '+Z'
    print(f'Built webar_smartphone.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 6. PRINTED MENU (Open hardcover tabletop Italian menu stand, base y=0, +Z facing)
# ---------------------------------------------------------------------------
def build_printed_menu() -> Dict[str, Any]:
    b = GlbBuilder()

    spread_img = make_printed_menu_spread(1024, 1024)
    tex_spread = b.add_pil_image(spread_img, 'printed_menu_spread', fmt='PNG')
    mat_spread = b.add_material('menu_pages_spread', metallic=0.0, roughness=0.84, base_tex=tex_spread)
    mat_cover = b.add_material('menu_linen_cover', base_color=(0.11, 0.16, 0.30, 1.0), metallic=0.05, roughness=0.82)
    mat_brass_clip = b.add_material('menu_brass_trim', base_color=(0.82, 0.65, 0.25, 1.0), metallic=0.92, roughness=0.25)

    cov_parts = MeshParts()
    brass_parts = MeshParts()
    page_parts = MeshParts()

    # Angled easel A-frame backing leg (-Z) + angled hardcover menu spread (~24 deg lean back)
    lean = -0.34  # lean top backward (-Z) so +Z face looks slightly upward toward viewer!
    # Left & Right hinged hardcover leather boards with center spine V-angle
    # Angle board fronts backward gently at outer edges (-Z) matching an open book resting open
    board_l = transform_verts(make_beveled_prism(0.92, 1.32, 0.036, 0.03, 0.008)[0], translate=(-0.495, 0.72, 0.005), ry=-0.08)
    _, bi_l, bu_l = make_beveled_prism(0.92, 1.32, 0.036, 0.03, 0.008)
    board_r = transform_verts(make_beveled_prism(0.92, 1.32, 0.036, 0.03, 0.008)[0], translate=(0.495, 0.72, 0.005), ry=0.08)
    _, bi_r, bu_r = make_beveled_prism(0.92, 1.32, 0.036, 0.03, 0.008)
    cov_parts.add(board_l, bi_l, bu_l)
    cov_parts.add(board_r, bi_r, bu_r)
    # Brass corner protectors & spine bar
    for cx, cy in ((-0.89, 1.34), (0.89, 1.34), (-0.89, 0.10), (0.89, 0.10)):
        brass_parts.add(*make_box(0.08, 0.08, 0.044, center=(cx, cy, -0.025)))
    brass_parts.add(*make_cylinder(0.024, 0.024, 1.34, radial_seg=14, center=(0.0, 0.72, 0.045)))

    # Gently curved open inner signature pages sitting proudly cleanly IN FRONT OF cover boards (+Z)!
    nu, nv = 28, 24
    u = np.linspace(0.0, 1.0, nu + 1, dtype=np.float32)
    v = np.linspace(0.0, 1.0, nv + 1, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    w_tot, h_tot = 1.72, 1.24
    px = (uu - 0.5) * w_tot
    py = 0.72 + (0.5 - vv) * h_tot
    # Natural open-book gully fold at u=0.5 + gentle forward arch per leaf sitting clearly ahead of cover boards
    dist_c = np.abs(uu - 0.5) * 2.0
    pz = 0.068 + 0.048 * np.sin(dist_c * np.pi) - 0.022 * (1.0 - dist_c) + (1.0 - dist_c) * 0.015 - dist_c * 0.045
    front_p = np.stack([px, py, pz], axis=-1).reshape(-1, 3)
    front_u = np.stack([uu, vv], axis=-1).reshape(-1, 2)
    cols = nu + 1
    p_idx = []
    for r in range(nv):
        for c in range(nu):
            a = r * cols + c
            b_i = a + 1
            cc = a + cols
            d = cc + 1
            p_idx.extend([a, cc, b_i, b_i, cc, d])
    page_parts.add(front_p, np.array(p_idx, dtype=np.uint32), front_u)

    # Combine & lean gently backward while adding sturdy brass easel stand touching y=0
    cp, ci, cu = cov_parts.build()
    bp, bi, bu = brass_parts.build()
    pp, pi, pu = page_parts.build()

    cp = transform_verts(cp, rx=lean)
    bp = transform_verts(bp, rx=lean)
    pp = transform_verts(pp, rx=lean)

    # Support brass rear prop strut + weighted base bar so menu rests cleanly on floor at y=0
    cov_all_min_y = min(cp[:, 1].min(), pp[:, 1].min())
    shift_y = -cov_all_min_y + 0.035
    cp[:, 1] += shift_y
    bp[:, 1] += shift_y
    pp[:, 1] += shift_y

    # Rear kick-stand foot at y=0
    sp_strut, si_strut, su_strut = make_cylinder(0.022, 0.022, 1.05, radial_seg=12)
    cov_parts2 = MeshParts()
    cov_parts2.add(cp, ci, cu)
    cov_parts2.add(transform_verts(sp_strut, translate=(0.0, 0.48, -0.44), rx=0.42), si_strut, su_strut)
    cov_parts2.add(*make_box(1.10, 0.036, 0.07, center=(0.0, 0.018, -0.58)))
    cp2, ci2, cu2 = cov_parts2.build()

    # Clamp everything >= y=0
    min_all = min(cp2[:, 1].min(), bp[:, 1].min(), pp[:, 1].min())
    cp2[:, 1] -= min_all
    bp[:, 1] -= min_all
    pp[:, 1] -= min_all

    mesh_menu = b.add_mesh('printed_menu_mesh', [
        b.add_primitive(cp2, ci2, None, cu2, material=mat_cover),
        b.add_primitive(bp, bi, None, bu, material=mat_brass_clip),
        b.add_primitive(pp, pi, None, pu, material=mat_spread),
    ])
    b.add_node('printed_menu_root', mesh=mesh_menu, root=True)

    info = b.write(os.path.join(OUT_DIR, 'printed_menu.glb'))
    info['name'] = 'printed_menu.glb'
    info['source'] = 'Authored open hardcover restaurant menu stand with UV-mapped menu typography & dish thumbnails'
    info['node_contract'] = ['printed_menu_root']
    print(f'Built printed_menu.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 7. CAMERA MINI & TURNTABLE STUDIO RIG (Poly Haven Camera_01 & flood_lights + precision platter)
# ---------------------------------------------------------------------------
def _extract_cleaned_camera_primitives(b: GlbBuilder, scale_target_width: float = 0.52) -> Tuple[List[Dict], float]:
    """Import Poly Haven Camera_01 without its floor strap, fix lens transmission, center XZ, base at y=0."""
    cg, cbufs, cdir = load_gltf('tmp/polyhaven/Camera_01/Camera_01.gltf')
    cbuf = cbufs[0]

    # Pre-bake material mapping (skip Camera_01_strap mat index 0!)
    # mat 1 = Camera_01_lens_body, mat 2 = Camera_01_lens (glass -> coated sapphire), mat 3 = Camera_01_body
    def load_ph_tex(rel_uri: str, fmt: str = 'JPEG') -> int:
        im = Image.open(os.path.join(cdir, rel_uri)).convert('RGB')
        # Important check: ensure Camera_01_body metallic B doesn't clip pure mirror white under RoomEnvironment
        return b.add_pil_image(im, os.path.basename(rel_uri), fmt=fmt, quality=90)

    def load_ph_arm(rel_uri: str, clamp_min_rough: int = 42, scale_metal: float = 0.85) -> int:
        arr = np.asarray(Image.open(os.path.join(cdir, rel_uri)).convert('RGB'), dtype=np.float32)
        arr[:, :, 1] = np.clip(arr[:, :, 1], clamp_min_rough, 245.0)
        arr[:, :, 2] = np.clip(arr[:, :, 2] * scale_metal, 0.0, 235.0)
        return b.add_pil_image(Image.fromarray(arr.astype(np.uint8), mode='RGB'), os.path.basename(rel_uri), fmt='PNG')

    mat_lens_body = b.add_material(
        'cam_lens_barrel', metallic=1.0, roughness=1.0,
        base_tex=load_ph_tex('textures/Camera_01_lens_body_diff_1k.jpg'),
        mr_tex=load_ph_arm('textures/Camera_01_lens_body_arm_1k.jpg'),
        normal_tex=load_ph_tex('textures/Camera_01_lens_body_nor_gl_1k.jpg'),
    )
    mat_body = b.add_material(
        'cam_body_leica', metallic=1.0, roughness=1.0,
        base_tex=load_ph_tex('textures/Camera_01_body_diff_1k.jpg'),
        mr_tex=load_ph_arm('textures/Camera_01_body_arm_1k.jpg', clamp_min_rough=58, scale_metal=0.72),
        normal_tex=load_ph_tex('textures/Camera_01_body_nor_gl_1k.jpg'),
    )
    mat_optic = b.add_material(
        'cam_glass_optic', base_color=(0.08, 0.14, 0.24, 0.68), metallic=0.18, roughness=0.08, alpha_mode='BLEND'
    )

    mat_remap = {1: mat_lens_body, 2: mat_optic, 3: mat_body}

    # Gather Mesh.016 primitives excluding mat 0 (strap rings/buckle if preferred; actually mat 0 is leatherette strap eyelets!)
    # Let's include mat 1, 2, 3 (body, lens barrel, glass) and exclude Camera_01_strap node!
    raw_prims = []
    all_p = []
    for prim in cg['meshes'][1]['primitives']:
        m_id = prim['material']
        if m_id not in mat_remap:
            continue
        p = read_accessor(cg, cbuf, prim['attributes']['POSITION']).copy()
        n = read_accessor(cg, cbuf, prim['attributes']['NORMAL']).copy()
        uv = read_accessor(cg, cbuf, prim['attributes']['TEXCOORD_0']).copy()
        ix = read_accessor(cg, cbuf, prim['indices']).copy()
        raw_prims.append((p, n, uv, ix, mat_remap[m_id]))
        all_p.append(p)

    stacked = np.vstack(all_p)
    w_raw = float(stacked[:, 0].max() - stacked[:, 0].min())
    scale_f = scale_target_width / max(w_raw, 1e-4)
    cx = float((stacked[:, 0].min() + stacked[:, 0].max()) * 0.5)
    cz = float((stacked[:, 2].min() + stacked[:, 2].max()) * 0.5)
    ymin = float(stacked[:, 1].min())
    ymax_scaled = float((stacked[:, 1].max() - ymin) * scale_f)

    out_prims = []
    for p, n, uv, ix, mat_idx in raw_prims:
        p[:, 0] = (p[:, 0] - cx) * scale_f
        p[:, 1] = (p[:, 1] - ymin) * scale_f
        p[:, 2] = (p[:, 2] - cz) * scale_f
        out_prims.append(b.add_primitive(p, ix, n, uv, material=mat_idx))
    return out_prims, ymax_scaled


def build_camera_mini() -> Dict[str, Any]:
    b = GlbBuilder()
    prims, cam_h = _extract_cleaned_camera_primitives(b, scale_target_width=0.50)
    mesh_cam = b.add_mesh('camera_body_mesh', prims)
    b.add_node('camera_mini_root', mesh=mesh_cam, root=True)
    info = b.write(os.path.join(OUT_DIR, 'camera_mini.glb'))
    info['name'] = 'camera_mini.glb'
    info['source'] = 'Poly Haven CC0 Camera_01 (cleaned: strap removed, optical sapphire lens fixed, normalized upright +Z lens axis)'
    info['node_contract'] = ['camera_mini_root']
    info['optical_axis'] = '+Z'
    print(f'Built camera_mini.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris, h={cam_h:.3f}')
    return info


def build_turntable_studio_rig() -> Dict[str, Any]:
    b = GlbBuilder()

    # Materials
    dark_alb, dark_orm, dark_nor = make_brushed_metal_textures(512, base_rgb=(42, 48, 60), metallic=0.84, roughness=0.34)
    plat_alb, plat_orm, plat_nor = make_brushed_metal_textures(512, base_rgb=(76, 84, 98), metallic=0.88, roughness=0.26)
    mat_chassis = b.add_material(
        'turntable_chassis_alu', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(dark_alb, 'tt_chassis_alb', fmt='JPEG', quality=88),
        mr_tex=b.add_pil_image(dark_orm, 'tt_chassis_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(dark_nor, 'tt_chassis_nor', fmt='JPEG', quality=88),
    )
    mat_platter = b.add_material(
        'turntable_platter_metal', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(plat_alb, 'tt_plat_alb', fmt='JPEG', quality=88),
        mr_tex=b.add_pil_image(plat_orm, 'tt_plat_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(plat_nor, 'tt_plat_nor', fmt='JPEG', quality=88),
    )
    mat_rubber = b.add_material('rubber_feet', base_color=(0.06, 0.06, 0.07, 1.0), metallic=0.0, roughness=0.88)
    mat_led_ring = b.add_material(
        'turntable_led_rim',
        base_color=(0.24, 0.78, 0.98, 1.0),
        metallic=0.1,
        roughness=0.2,
        emissive_factor=(0.22, 0.72, 0.96),
    )

    chassis_parts = MeshParts()
    rubber_parts = MeshParts()
    led_parts = MeshParts()

    # 6 leveling knurled rubber feet (y=0..0.04)
    for fi in range(6):
        ang = (fi / 6.0) * 2.0 * np.pi
        fx, fz = np.cos(ang) * 1.05, np.sin(ang) * 1.05
        fp, fi_x, fu = make_cylinder(0.08, 0.095, 0.045, radial_seg=16, center=(fx, 0.0225, fz))
        rubber_parts.add(fp, fi_x, fu)

    # Stepped chamfered turntable base housing (y=0.04..0.22)
    base_prof = [(0.0, 0.04), (1.16, 0.04), (1.18, 0.07), (1.16, 0.19), (1.08, 0.22), (0.0, 0.22)]
    chassis_parts.add(*make_lathe(base_prof, radial_seg=48))
    # Front angular telemetry display housing bezel (+Z face)
    chassis_parts.add(*make_beveled_prism(0.56, 0.13, 0.14, corner_r=0.02, edge_bevel=0.01, center=(0.0, 0.125, 1.15)))
    led_parts.add(*make_box(0.42, 0.055, 0.02, center=(0.0, 0.125, 1.225)))

    # LED Perimeter Halo collar around platter edge
    ring_prof = [(1.09, 0.205), (1.13, 0.205), (1.13, 0.230), (1.09, 0.230), (1.09, 0.205)]
    led_parts.add(*make_lathe(ring_prof, radial_seg=48))

    # Tripod stand holding hero camera at (-1.52, 0, 1.05) pointing inward toward dish center
    cam_pos = np.array([-1.48, 0.92, 1.02])
    # 3 slender tripod legs radiating from apex to floor y=0
    for ti in range(3):
        tang = ti * (2.0 * np.pi / 3.0) + 0.35
        foot = np.array([cam_pos[0] + np.cos(tang) * 0.48, 0.0, cam_pos[2] + np.sin(tang) * 0.48])
        apex = np.array([cam_pos[0], 0.72, cam_pos[2]])
        lp, li, lu = make_tube_along_curve(np.vstack([foot, apex]), 0.020, radial_seg=8, closed_caps=True)
        chassis_parts.add(lp, li, lu)
        fp, fi_x, fu = make_cylinder(0.028, 0.034, 0.028, radial_seg=10, center=(foot[0], 0.014, foot[2]))
        rubber_parts.add(fp, fi_x, fu)
    # Center column + ball head clamp
    chassis_parts.add(*make_cylinder(0.028, 0.032, 0.32, radial_seg=14, center=(cam_pos[0], 0.76, cam_pos[2])))
    chassis_parts.add(*make_uv_sphere(0.045, 0.045, 0.045, center=(cam_pos[0], 0.91, cam_pos[2])))

    # Add extracted Poly Haven Camera_01 mounted on the tripod aiming toward (0, 0.45, 0)
    cam_prims, _ = _extract_cleaned_camera_primitives(b, scale_target_width=0.44)
    yaw = float(np.arctan2(-cam_pos[0], -cam_pos[2]))
    qy = float(np.sin(yaw * 0.5))
    qw = float(np.cos(yaw * 0.5))
    cam_mesh = b.add_mesh('rig_camera_mesh', cam_prims)
    n_cam = b.add_node('tripod_camera', mesh=cam_mesh, translation=[float(cam_pos[0]), 0.925, float(cam_pos[2])], rotation=[0.0, qy, 0.0, qw], root=False)

    # Extract ONE standing studio single floodlight from Poly Haven flood_lights!
    fg, fbufs, fdir = load_gltf('tmp/polyhaven/flood_lights/flood_lights.gltf')
    fbuf = fbufs[0]
    fl_mat_main = b.add_material(
        'floodlight_body', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(Image.open(os.path.join(fdir, 'textures/flood_lights_diff_1k.jpg')).convert('RGB'), 'fl_diff', fmt='JPEG', quality=88),
        mr_tex=b.add_pil_image(Image.open(os.path.join(fdir, 'textures/flood_lights_arm_1k.jpg')).convert('RGB'), 'fl_arm', fmt='PNG'),
        normal_tex=b.add_pil_image(Image.open(os.path.join(fdir, 'textures/flood_lights_nor_gl_1k.jpg')).convert('RGB'), 'fl_nor', fmt='JPEG', quality=88),
    )
    fl_mat_emissive = b.add_material(
        'floodlight_lamp_emissive',
        base_color=(1.0, 0.96, 0.88, 1.0),
        metallic=0.0,
        roughness=0.15,
        emissive_factor=(0.95, 0.90, 0.78),
    )

    fl_prims = []
    # Nodes [56, 58, 59, 60]: standing_single_bar, light, stand, support
    fl_target = np.array([1.55, 0.0, -0.95])
    # Single floodlight raw position is centered at x=1.0! Shift local (-1.0, 0, 0), scale 0.95, rotate toward (0,0,0)
    fl_yaw = float(np.arctan2(-fl_target[0], -fl_target[2]))
    for node_idx in (56, 58, 59, 60):
        fn = fg['nodes'][node_idx]
        tr = fn.get('translation', [0.0, 0.0, 0.0])
        fm = fg['meshes'][fn['mesh']]
        for prim in fm['primitives']:
            p = read_accessor(fg, fbuf, prim['attributes']['POSITION']).copy()
            n = read_accessor(fg, fbuf, prim['attributes']['NORMAL']).copy()
            uv = read_accessor(fg, fbuf, prim['attributes']['TEXCOORD_0']).copy()
            ix = read_accessor(fg, fbuf, prim['indices']).copy()
            # Apply node's world translation then recenter around x=1.0 -> 0
            p[:, 0] += tr[0] - 1.0
            p[:, 1] += tr[1]
            p[:, 2] += tr[2]
            p *= 0.92
            p = transform_verts(p, translate=(float(fl_target[0]), 0.0, float(fl_target[2])), ry=fl_yaw)
            n = transform_verts(n, ry=fl_yaw)
            m_use = fl_mat_emissive if prim.get('material') == 1 else fl_mat_main
            fl_prims.append(b.add_primitive(p, ix, n, uv, material=m_use))

    fl_mesh = b.add_mesh('studio_light_mesh', fl_prims)
    n_light = b.add_node('studio_floodlight', mesh=fl_mesh, root=False)

    base_mesh = b.add_mesh('turntable_base_mesh', [
        b.add_parts(chassis_parts, material=mat_chassis),
        b.add_parts(rubber_parts, material=mat_rubber),
        b.add_parts(led_parts, material=mat_led_ring),
    ])
    n_base = b.add_node('turntable_base', mesh=base_mesh, root=False)

    # Articulated Rotating Platter child node at y = 0.22 (spins cleanly around Y!)
    plat_prof = [(0.0, 0.0), (1.07, 0.0), (1.08, 0.015), (1.06, 0.055), (1.04, 0.062), (0.0, 0.062)]
    pp, pi, pu = make_lathe(plat_prof, radial_seg=48)
    plat_mesh = b.add_mesh('platter_mesh', [b.add_primitive(pp, pi, None, pu, material=mat_platter)])
    n_platter = b.add_node('platter', mesh=plat_mesh, translation=[0.0, 0.22, 0.0], root=False)

    b.add_node('turntable_studio_rig_root', children=[n_base, n_platter, n_cam, n_light], root=True)

    info = b.write(os.path.join(OUT_DIR, 'turntable_studio_rig.glb'))
    info['name'] = 'turntable_studio_rig.glb'
    info['source'] = (
        'Authored brushed aluminum motorized turntable + articulated platter node + '
        'Poly Haven CC0 Camera_01 on tripod + Poly Haven CC0 flood_lights standing key lamp'
    )
    info['node_contract'] = ['turntable_studio_rig_root', 'turntable_base', 'platter', 'tripod_camera', 'studio_floodlight']
    info['platter_axis'] = 'Y'
    print(f'Built turntable_studio_rig.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 8. BOXING RING (DexWM-inspired championship arena: woven canvas mat, blue/red pads, catenary ropes)
# ---------------------------------------------------------------------------
def build_boxing_ring() -> Dict[str, Any]:
    b = GlbBuilder()

    m_alb, m_orm, m_nor = make_ring_canvas_textures(512)
    mat_mat = b.add_material(
        'ring_canvas_mat', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(m_alb, 'ring_mat_alb', fmt='JPEG', quality=90),
        mr_tex=b.add_pil_image(m_orm, 'ring_mat_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(m_nor, 'ring_mat_nor', fmt='JPEG', quality=88),
    )
    mat_apron = b.add_material('ring_apron', base_color=(0.05, 0.08, 0.18, 1.0), metallic=0.1, roughness=0.72)
    mat_steel = b.add_material('ring_post_steel', base_color=(0.76, 0.80, 0.86, 1.0), metallic=0.88, roughness=0.25)
    mat_blue = b.add_material('corner_pad_blue', base_color=(0.14, 0.36, 0.88, 1.0), metallic=0.05, roughness=0.42)
    mat_red = b.add_material('corner_pad_red', base_color=(0.82, 0.14, 0.18, 1.0), metallic=0.05, roughness=0.42)
    mat_rope = b.add_material('braided_rope', base_color=(0.94, 0.96, 0.99, 1.0), metallic=0.02, roughness=0.58)

    mat_parts = MeshParts()
    apron_parts = MeshParts()
    steel_parts = MeshParts()
    blue_parts = MeshParts()
    red_parts = MeshParts()
    rope_parts = MeshParts()

    # Apron Skirt Base (y=0.0..0.46), slightly inset chamfered plinth, topped with thick padded woven mat (y=0.46..0.54)
    apron_parts.add(*make_beveled_prism(8.55, 0.44, 6.55, corner_r=0.14, edge_bevel=0.04, center=(0.0, 0.22, 0.0)))
    # Top white woven canvas mat with chamfered edge overhang
    mp, mi, mu = make_beveled_prism(8.80, 0.12, 6.80, corner_r=0.18, edge_bevel=0.03, center=(0.0, 0.48, 0.0))
    # Map canvas UVs across XZ top face cleanly!
    mu_xz = np.column_stack([mp[:, 0] / 8.80 + 0.5, mp[:, 2] / 6.80 + 0.5]).astype(np.float32)
    mat_parts.add(mp, mi, mu_xz)

    # Four beveled corner posts & contoured turnbuckle cushions (-X = Blue, +X = Red)
    cx_r, cz_r = 4.10, 3.10
    corners = [
        (-cx_r, -cz_r, 'blue', np.pi * 0.25),
        (-cx_r, cz_r, 'blue', -np.pi * 0.25),
        (cx_r, -cz_r, 'red', np.pi * 0.75),
        (cx_r, cz_r, 'red', -np.pi * 0.75),
    ]
    for px, pz, side, diag_ang in corners:
        # Steel cylindrical corner post anchored cleanly into deck
        steel_parts.add(*make_cylinder(0.105, 0.115, 2.08, radial_seg=20, center=(px, 1.48, pz)))
        steel_parts.add(*make_uv_sphere(0.125, 0.075, 0.125, center=(px, 2.52, pz)))
        # Thick vertical corner cushion facing diagonal inward toward ring center
        in_dx = -np.sign(px) * 0.11
        in_dz = -np.sign(pz) * 0.11
        cp, ci, cu = make_rounded_box(0.28, 1.38, 0.28, radius=0.08, seg=4)
        cp = transform_verts(cp, translate=(px + in_dx, 1.46, pz + in_dz), ry=diag_ang)
        if side == 'blue':
            blue_parts.add(cp, ci, cu)
        else:
            red_parts.add(cp, ci, cu)
        # Rope anchor eyebolts at each rope height
        for ry in (0.92, 1.28, 1.64, 2.00):
            steel_parts.add(*make_uv_sphere(0.048, 0.048, 0.048, center=(px, ry, pz)))

    # 4 Taut Catenary-Sagged Ropes on each side
    rope_heights = (0.92, 1.28, 1.64, 2.00)
    sides = [
        ((-cx_r, -cz_r), (cx_r, -cz_r)),
        ((-cx_r, cz_r), (cx_r, cz_r)),
        ((-cx_r, -cz_r), (-cx_r, cz_r)),
        ((cx_r, -cz_r), (cx_r, cz_r)),
    ]
    s_t = np.linspace(0.0, 1.0, 18)
    sag = -0.045 * np.sin(s_t * np.pi)
    for y_h in rope_heights:
        for (x0, z0), (x1, z1) in sides:
            curve = np.column_stack([
                x0 + (x1 - x0) * s_t,
                y_h + sag,
                z0 + (z1 - z0) * s_t,
            ])
            rope_parts.add(*make_tube_along_curve(curve, 0.032, radial_seg=8, closed_caps=False))

    ring_mesh = b.add_mesh('boxing_ring_mesh', [
        b.add_parts(mat_parts, material=mat_mat),
        b.add_parts(apron_parts, material=mat_apron),
        b.add_parts(steel_parts, material=mat_steel),
        b.add_parts(blue_parts, material=mat_blue),
        b.add_parts(red_parts, material=mat_red),
        b.add_parts(rope_parts, material=mat_rope),
    ])
    b.add_node('boxing_ring_root', mesh=ring_mesh, root=True)

    info = b.write(os.path.join(OUT_DIR, 'boxing_ring.glb'))
    info['name'] = 'boxing_ring.glb'
    info['source'] = 'Authored championship arena with woven canvas mat, blue/red turnbuckle pads, and catenary ropes'
    info['node_contract'] = ['boxing_ring_root']
    info['deck_surface_y'] = 0.54
    print(f'Built boxing_ring.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 9. BALANCE SCALE (Ornate museum antique brass scale with articulated fulcrum beam & chains)
# ---------------------------------------------------------------------------
def build_balance_scale() -> Dict[str, Any]:
    b = GlbBuilder()

    br_alb, br_orm, br_nor = make_brass_textures(512)
    mat_brass = b.add_material(
        'antique_brass', metallic=1.0, roughness=1.0,
        base_tex=b.add_pil_image(br_alb, 'brass_alb', fmt='JPEG', quality=90),
        mr_tex=b.add_pil_image(br_orm, 'brass_orm', fmt='PNG'),
        normal_tex=b.add_pil_image(br_nor, 'brass_nor', fmt='JPEG', quality=88),
    )

    # Static pedestal + turned classical fluted column + sculpted winged eagle/crest finial
    col_profile = [
        (0.00, 0.00), (0.86, 0.00), (0.88, 0.05), (0.80, 0.11),
        (0.68, 0.14), (0.58, 0.22), (0.36, 0.28), (0.28, 0.38),
        (0.19, 0.44), (0.14, 0.65), (0.16, 0.90), (0.12, 1.30),
        (0.15, 1.55), (0.10, 1.85), (0.095, 2.75), (0.14, 2.92),
        (0.16, 3.04), (0.11, 3.16), (0.085, 3.30), (0.12, 3.40),
        (0.06, 3.55), (0.00, 3.58),
    ]
    stand_parts = MeshParts()
    stand_parts.add(*make_lathe(col_profile, radial_seg=36))

    # Sculpted heraldic winged eagle/crest finial sitting atop y=3.55..3.88
    stand_parts.add(*make_uv_sphere(0.095, 0.14, 0.095, center=(0.0, 3.66, 0.0)))
    stand_parts.add(*make_uv_sphere(0.062, 0.065, 0.068, center=(0.0, 3.82, 0.02)))
    for side_x in (-1.0, 1.0):
        wing_curve = np.array([
            [side_x * 0.05, 3.66, -0.02],
            [side_x * 0.19, 3.79, -0.03],
            [side_x * 0.34, 3.88, -0.04],
            [side_x * 0.42, 3.82, -0.03],
        ])
        stand_parts.add(*make_tube_along_curve(wing_curve, np.array([0.048, 0.042, 0.028, 0.015]), radial_seg=10, closed_caps=True))
    # Fulcrum yoke bracket framing center
    stand_parts.add(*make_box(0.24, 0.22, 0.18, center=(0.0, 3.22, 0.0)))
    n_stand = b.add_node('scale_column', mesh=b.add_mesh('scale_col_mesh', [b.add_parts(stand_parts, material=mat_brass)]), root=False)

    # Articulated BEAM node pivoted right at fulcrum (0, 3.22, 0)
    beam_parts = MeshParts()
    # Ornate arched twin filigree S-curve crossbar from x=-1.56 to +1.56
    t_b = np.linspace(-1.0, 1.0, 29)
    upper_arc = np.column_stack([
        t_b * 1.56,
        0.04 + 0.11 * np.cos(t_b * np.pi * 0.5) ** 2 - 0.09 * (t_b ** 2),
        np.zeros_like(t_b),
    ])
    radii_b = 0.042 - 0.018 * (np.abs(t_b) ** 1.2)
    beam_parts.add(*make_tube_along_curve(upper_arc, radii_b, radial_seg=12, closed_caps=True))
    # Lower tension bar + decorative center scroll & plumb pointer needle
    lower_arc = np.column_stack([
        t_b * 1.50,
        -0.05 + 0.05 * (1.0 - t_b * t_b),
        np.zeros_like(t_b),
    ])
    beam_parts.add(*make_tube_along_curve(lower_arc, 0.022, radial_seg=10, closed_caps=True))
    beam_parts.add(*make_cylinder(0.016, 0.004, 0.46, radial_seg=10, center=(0.0, -0.22, 0.0)))
    # End suspension rings at (+-1.54, -0.05, 0)
    for ex in (-1.54, 1.54):
        beam_parts.add(*make_uv_sphere(0.048, 0.048, 0.048, center=(ex, -0.05, 0.0)))

    # Helper to construct left_pan / right_pan at local pivot (0, 0, 0) directly under beam end
    def build_pan_node(name: str, tx: float) -> int:
        pan_parts = MeshParts()
        # Top swivel hook ring around local (0, 0, 0)
        pan_parts.add(*make_uv_sphere(0.040, 0.050, 0.040, center=(0.0, -0.03, 0.0)))
        pan_y = -1.46
        rim_r = 0.62
        # 3 articulated beaded brass chain strands fanning smoothly from pivot (0,-0.04,0) to rim lugs!
        for k in range(3):
            ang = (k / 3.0) * 2.0 * np.pi + 0.25
            lx, lz = np.cos(ang) * rim_r, np.sin(ang) * rim_r
            chain_pts = np.vstack([
                np.linspace(0.0, lx, 10),
                np.linspace(-0.04, pan_y + 0.02, 10),
                np.linspace(0.0, lz, 10),
            ]).T
            pan_parts.add(*make_tube_along_curve(chain_pts, 0.013, radial_seg=8, closed_caps=True))
            # Brass beads/links spaced cleanly down each chain
            for link_t in np.linspace(0.12, 0.90, 9):
                bx = lx * link_t
                by = -0.04 + (pan_y + 0.06) * link_t
                bz = lz * link_t
                pan_parts.add(*make_uv_sphere(0.020, 0.028, 0.020, u_seg=8, v_seg=6, center=(bx, by, bz)))
            # Rim lug ring
            pan_parts.add(*make_uv_sphere(0.032, 0.032, 0.032, center=(lx, pan_y + 0.015, lz)))

        # Dished hammered shallow brass tray resting centered at y = pan_y (bowl dip down to y = pan_y - 0.12)
        pan_prof = [
            (0.00, pan_y - 0.115),
            (0.42, pan_y - 0.095),
            (0.58, pan_y - 0.045),
            (0.65, pan_y + 0.015),
            (0.66, pan_y + 0.025),
            (0.61, pan_y + 0.015),
            (0.54, pan_y - 0.035),
            (0.38, pan_y - 0.078),
            (0.00, pan_y - 0.092),
        ]
        pan_parts.add(*make_lathe(pan_prof, radial_seg=40))
        pan_mesh = b.add_mesh(f'{name}_mesh', [b.add_parts(pan_parts, material=mat_brass)])
        return b.add_node(name, mesh=pan_mesh, translation=[tx, -0.05, 0.0], root=False)

    n_left_pan = build_pan_node('left_pan', -1.54)
    n_right_pan = build_pan_node('right_pan', 1.54)
    beam_mesh = b.add_mesh('beam_mesh', [b.add_parts(beam_parts, material=mat_brass)])
    n_beam = b.add_node('beam', mesh=beam_mesh, translation=[0.0, 3.22, 0.0], children=[n_left_pan, n_right_pan], root=False)
    b.add_node('balance_scale_root', children=[n_stand, n_beam], root=True)

    info = b.write(os.path.join(OUT_DIR, 'balance_scale.glb'))
    info['name'] = 'balance_scale.glb'
    info['source'] = 'Authored antique brass museum justice scale with crowned winged finial, pivoted beam, and 3-strand beaded chains'
    info['node_contract'] = ['balance_scale_root', 'scale_column', 'beam', 'left_pan', 'right_pan']
    info['fulcrum_pivot'] = [0.0, 3.22, 0.0]
    info['pan_surface_local_y'] = -1.55
    print(f'Built balance_scale.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris')
    return info


# ---------------------------------------------------------------------------
# 10. POINTER HAND (Articulated Mint CC0 robot hand posed to crisp pointing gesture + index_tip)
# ---------------------------------------------------------------------------
def build_pointer_hand() -> Dict[str, Any]:
    b = GlbBuilder()
    hg, hbin = load_glb('tmp/candidates/hand_cand.glb')
    prim = hg['meshes'][0]['primitives'][0]
    uv = read_accessor(hg, hbin, prim['attributes']['TEXCOORD_0']).copy()
    idx = read_accessor(hg, hbin, prim['indices']).copy()

    # Smooth finger curl around MCP & PIP joints (leaving INDEX cleanly extended!)
    # Spatial finger envelopes verified via vertex gap audit (zero gap at x=-0.30, -0.10, +0.065)
    # Palm faces +Z -> positive rotation around +X curls fingers naturally inward onto palm!
    pos = read_accessor(hg, hbin, prim['attributes']['POSITION']).copy()
    orig_y = pos[:, 1].copy()
    orig_x = pos[:, 0].copy()

    for cond, y_mcp, y_pip, a_mcp, a_pip in [
        (orig_x < -0.30, 0.36, 0.56, 1.48, 0.90),
        ((orig_x >= -0.30) & (orig_x < -0.10), 0.37, 0.61, 1.44, 0.88),
        ((orig_x >= -0.10) & (orig_x < 0.065), 0.37, 0.64, 1.38, 0.82),
    ]:
        w1 = np.where(cond, np.clip((orig_y - y_mcp) / 0.055, 0.0, 1.0), 0.0)
        pos = rot_axis_x(pos, np.array([0.0, y_mcp, 0.04], dtype=np.float32), a_mcp, w1)
        dy = y_pip - y_mcp
        pip_pivot = np.array([0.0, y_mcp + dy * np.cos(a_mcp), 0.04 + dy * np.sin(a_mcp)], dtype=np.float32)
        w2 = np.where(cond, np.clip((orig_y - y_pip) / 0.055, 0.0, 1.0), 0.0)
        pos = rot_axis_x(pos, pip_pivot, a_pip, w2)

    # Gentle natural inward tuck on Thumb (orig_x > 0.21, orig_y < 0.45)
    thumb_mask = (orig_x > 0.21) & (orig_y > -0.06) & (orig_y < 0.46)
    wt = np.where(thumb_mask, np.clip((orig_x - 0.21) / 0.06, 0.0, 1.0), 0.0)
    pos = rot_axis_y(pos, np.array([0.21, 0.14, 0.08], dtype=np.float32), 0.42, wt)

    # Slight clean poised forward tilt on Index finger (~-6 deg subtle taper forward)
    idx_mask = (orig_x >= 0.065) & (orig_y > 0.37)
    wi = np.where(idx_mask, np.clip((orig_y - 0.37) / 0.05, 0.0, 1.0), 0.0)
    pos = rot_axis_x(pos, np.array([0.18, 0.37, 0.04], dtype=np.float32), 0.12, wi)

    # Normalize scale so overall hand height = 1.0, wrist base at y = 0.0, centered X/Z at palm
    ymin = float(pos[:, 1].min())
    ymax = float(pos[:, 1].max())
    sc = 1.0 / max(ymax - ymin, 1e-4)
    cx = float((pos[:, 0].min() + pos[:, 0].max()) * 0.5)
    cz = float((pos[:, 2].min() + pos[:, 2].max()) * 0.5)
    pos[:, 0] = (pos[:, 0] - cx) * sc
    pos[:, 1] = (pos[:, 1] - ymin) * sc
    pos[:, 2] = (pos[:, 2] - cz) * sc

    norm = compute_vertex_normals(pos, idx)

    # Compute exact extended index fingertip location!
    ext_mask = (pos[:, 1] > 0.86)
    if np.any(ext_mask):
        tip_pts = pos[ext_mask]
        top_mask = tip_pts[:, 1] > (tip_pts[:, 1].max() - 0.015)
        tip_xyz = tip_pts[top_mask].mean(axis=0)
    else:
        tip_xyz = np.array([0.10, 0.99, 0.05], dtype=np.float32)

    # Enhance Mint.gg robot hand armor textures (clean crisp titanium white + obsidian dark rubber)
    raw_alb = extract_glb_image(hg, hbin, 0).resize((1024, 1024), Image.LANCZOS)
    raw_mr = extract_glb_image(hg, hbin, 1).resize((1024, 1024), Image.LANCZOS)
    raw_nor = extract_glb_image(hg, hbin, 2).resize((1024, 1024), Image.LANCZOS)
    # Brighten bright silver ceramic plates and darken dark elastomer knuckles slightly for crisp contrast
    alb_arr = np.asarray(raw_alb.convert('RGB'), dtype=np.float32) / 255.0
    alb_arr = np.clip((alb_arr - 0.5) * 1.18 + 0.56, 0.04, 0.97)
    mr_arr = np.asarray(raw_mr.convert('RGB'), dtype=np.float32) / 255.0
    # Lower metallicFactor on polymer armor while preserving joint metal highlight
    mr_arr[:, :, 2] = np.clip(mr_arr[:, :, 2] * 0.55, 0.0, 0.72)
    mr_arr[:, :, 1] = np.clip(mr_arr[:, :, 1] * 0.7 + 0.16, 0.20, 0.78)

    mat_hand = b.add_material(
        'robotic_hand_armor',
        metallic=1.0,
        roughness=1.0,
        base_tex=b.add_pil_image(Image.fromarray((alb_arr * 255).astype(np.uint8)), 'hand_alb', fmt='JPEG', quality=92),
        mr_tex=b.add_pil_image(Image.fromarray((mr_arr * 255).astype(np.uint8)), 'hand_mr', fmt='PNG'),
        normal_tex=b.add_pil_image(raw_nor, 'hand_nor', fmt='JPEG', quality=90),
    )

    hand_mesh = b.add_mesh('pointer_hand_mesh', [b.add_primitive(pos, idx, norm, uv, material=mat_hand)])
    n_tip = b.add_node('index_tip', translation=[float(tip_xyz[0]), float(tip_xyz[1]), float(tip_xyz[2])], root=False)
    b.add_node('pointer_hand_root', mesh=hand_mesh, children=[n_tip], root=True)

    info = b.write(os.path.join(OUT_DIR, 'pointer_hand.glb'))
    info['name'] = 'pointer_hand.glb'
    info['source'] = 'Mint.gg CC0 robot-hand reshaped smoothly into index-pointing gesture with explicit index_tip node'
    info['node_contract'] = ['pointer_hand_root', 'index_tip']
    info['index_tip_local'] = [round(float(x), 4) for x in tip_xyz]
    info['pointing_axis'] = '+Y'
    print(f'Built pointer_hand.glb: {info["bytes"]//1024} KB, {info["triangles"]} tris, index_tip={info["index_tip_local"]}')
    return info


def main():
    records: List[Dict[str, Any]] = []
    records.append(build_dish_pizza())
    records.append(build_dish_pasta())
    records.append(build_dish_sandwich())
    records.append(build_rtx_gpu())
    records.append(build_webar_smartphone())
    records.append(build_printed_menu())
    records.append(build_camera_mini())
    records.append(build_turntable_studio_rig())
    records.append(build_boxing_ring())
    records.append(build_balance_scale())
    records.append(build_pointer_hand())
    records.extend(build_all_paper_assets(OUT_DIR))

    manifest_path = os.path.join(OUT_DIR, 'ASSET_MANIFEST.json')
    manifest = {
        'generatedAt': '2026-12-05',
        'pipelineNote': (
            'Blender and Blender MCP were NOT available on this machine (verified absent from Program Files, PATH, and MCP servers). '
            'All GLB models were reproducibly constructed/cleaned, UV-mapped, normalized, and packed into binary glTF 2.0 '
            'via offline Python geometry/texture tools (tools/build_hero_assets.py, tools/build_paper_assets.py) and visually '
            'verified in headless Chromium Three.js WebGL2.'
        ),
        'provenanceNotice': (
            'All 3D food and hardware GLBs are illustrative physical presentation props, NOT direct 3DGS reconstructions '
            'or trained experimental outputs from the research paper.'
        ),
        'assets': records,
    }
    with open(manifest_path, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)

    credits_lines = [
        '# 3D Asset Provenance, Licenses & Attribution',
        '',
        '> **Pipeline Environment Disclosure:** Neither Blender nor a Blender MCP server is installed/exposed in this workspace environment. '
        'Every GLB below was cleaned, assembled, textured, and exported reproducibly using pure Python (`numpy`, `PIL`) glTF 2.0 tooling in `tools/`, '
        'then inspected via Playwright WebGL2 renders.',
        '',
        '> **Scientific Distinction:** Dish GLB models and surface-sampled splats are *illustrative presentation assets* representing Pizza, Pasta, and Sandwich menus; '
        'all quantitative benchmarks come directly from the IEEE research paper (`Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf`).',
        '',
        '| Asset (`public/assets/models/`) | License | Provenance & Modifications | Nodes / Pivots | SHA-256 (first 16) |',
        '|---|---|---|---|---|',
    ]
    for rec in records:
        lic = 'CC0 / Authored' if ('Mint.gg' in rec.get('source', '') or 'Poly Haven' in rec.get('source', '')) else 'Authored (Project)'
        nodes = ', '.join(rec.get('node_contract', rec.get('nodes', [])))
        credits_lines.append(
            f"| `{rec['name']}` | {lic} | {rec['source']} | `{nodes}` | `{rec['sha256'][:16]}` |"
        )
    with open(os.path.join(OUT_DIR, 'CREDITS.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(credits_lines) + '\n')

    print(f'Successfully generated {len(records)} GLB assets + ASSET_MANIFEST.json + CREDITS.md!')


if __name__ == '__main__':
    main()
