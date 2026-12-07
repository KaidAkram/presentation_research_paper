"""High-detail procedural 3D geometry primitives for glTF 2.0 hero & dish assets."""
from __future__ import annotations

from typing import List, Optional, Tuple

import numpy as np


class MeshParts:
    """Accumulates triangle primitives in a shared vertex/UV buffer before building."""

    def __init__(self) -> None:
        self.pos_list: List[np.ndarray] = []
        self.uv_list: List[np.ndarray] = []
        self.idx_list: List[np.ndarray] = []
        self.v_offset = 0

    def add(self, pos: np.ndarray, idx: np.ndarray, uv: Optional[np.ndarray] = None) -> None:
        p = np.asarray(pos, dtype=np.float32).reshape(-1, 3)
        i = np.asarray(idx, dtype=np.uint32).reshape(-1)
        if uv is None:
            u = np.zeros((len(p), 2), dtype=np.float32)
            u[:, 0] = (p[:, 0] * 0.5 + 0.5)
            u[:, 1] = (p[:, 2] * 0.5 + 0.5)
        else:
            u = np.asarray(uv, dtype=np.float32).reshape(-1, 2)
        self.pos_list.append(p)
        self.uv_list.append(u)
        self.idx_list.append(i + self.v_offset)
        self.v_offset += len(p)

    def build(self) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        if not self.pos_list:
            return (
                np.zeros((0, 3), dtype=np.float32),
                np.zeros((0,), dtype=np.uint32),
                np.zeros((0, 2), dtype=np.float32),
            )
        return (
            np.vstack(self.pos_list),
            np.concatenate(self.idx_list),
            np.vstack(self.uv_list),
        )


def transform_verts(
    verts: np.ndarray,
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rx: float = 0.0,
    ry: float = 0.0,
    rz: float = 0.0,
    scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
) -> np.ndarray:
    v = np.asarray(verts, dtype=np.float32).copy()
    v[:, 0] *= scale[0]
    v[:, 1] *= scale[1]
    v[:, 2] *= scale[2]
    if rx != 0.0:
        c, s = np.cos(rx), np.sin(rx)
        y, z = v[:, 1].copy(), v[:, 2].copy()
        v[:, 1] = c * y - s * z
        v[:, 2] = s * y + c * z
    if ry != 0.0:
        c, s = np.cos(ry), np.sin(ry)
        x, z = v[:, 0].copy(), v[:, 2].copy()
        v[:, 0] = c * x + s * z
        v[:, 2] = -s * x + c * z
    if rz != 0.0:
        c, s = np.cos(rz), np.sin(rz)
        x, y = v[:, 0].copy(), v[:, 1].copy()
        v[:, 0] = c * x - s * y
        v[:, 1] = s * x + c * y
    v[:, 0] += translate[0]
    v[:, 1] += translate[1]
    v[:, 2] += translate[2]
    return v


def make_box(
    sx: float,
    sy: float,
    sz: float,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    # 6 faces x 4 vertices for crisp shading
    faces = [
        (([hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]), (1, 0, 0)),
        (([-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]), (-1, 0, 0)),
        (([-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]), (0, 1, 0)),
        (([-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]), (0, -1, 0)),
        (([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]), (0, 0, 1)),
        (([hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]), (0, 0, -1)),
    ]
    pos = []
    uv = []
    idx = []
    for fi, (quad, _) in enumerate(faces):
        base = fi * 4
        for p in quad:
            pos.append([p[0] + center[0], p[1] + center[1], p[2] + center[2]])
        uv.extend([[0, 0], [1, 0], [1, 1], [0, 1]])
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return (
        np.array(pos, dtype=np.float32),
        np.array(idx, dtype=np.uint32),
        np.array(uv, dtype=np.float32),
    )


def make_rounded_box(
    sx: float,
    sy: float,
    sz: float,
    radius: float = 0.05,
    seg: int = 4,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Smooth chamfered / rounded box via subdivided sphere-box clamping."""
    r = min(radius, sx * 0.45, sy * 0.45, sz * 0.45)
    ix, iy, iz = sx * 0.5 - r, sy * 0.5 - r, sz * 0.5 - r
    n = max(6, seg * 4)
    u = np.linspace(0, 1, n + 1, dtype=np.float32)
    v = np.linspace(0, 1, n // 2 + 1, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    theta = uu * np.pi * 2.0
    phi = vv * np.pi
    nx = np.sin(phi) * np.cos(theta)
    ny = np.cos(phi)
    nz = np.sin(phi) * np.sin(theta)
    px = np.sign(nx) * ix + nx * r + center[0]
    py = np.sign(ny) * iy + ny * r + center[1]
    pz = np.sign(nz) * iz + nz * r + center[2]
    pos = np.stack([px, py, pz], axis=-1).reshape(-1, 3)
    uv = np.stack([uu, vv], axis=-1).reshape(-1, 2)
    rows, cols = uu.shape
    idx_list = []
    for row in range(rows - 1):
        for col in range(cols - 1):
            a = row * cols + col
            b = a + 1
            c = a + cols
            d = c + 1
            idx_list.extend([a, b, c, b, d, c])
    return pos, np.array(idx_list, dtype=np.uint32), uv


def make_beveled_prism(
    sx: float,
    sy: float,
    sz: float,
    corner_r: float = 0.12,
    edge_bevel: float = 0.02,
    corner_segs: int = 6,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Crisp machined slab with rounded XY corners & beveled front/back Z rims."""
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    cr = min(corner_r, hx * 0.9, hy * 0.9)
    eb = min(edge_bevel, hz * 0.45, cr * 0.45)

    # 2D outer contour around XY rectangle with rounded corners (CCW)
    pts2d = []
    corners = [
        (hx - cr, hy - cr, 0.0),
        (-hx + cr, hy - cr, np.pi * 0.5),
        (-hx + cr, -hy + cr, np.pi),
        (hx - cr, -hy + cr, np.pi * 1.5),
    ]
    for cx, cy, a0 in corners:
        for i in range(corner_segs + 1):
            ang = a0 + (i / corner_segs) * (np.pi * 0.5)
            pts2d.append((cx + cr * np.cos(ang), cy + cr * np.sin(ang)))
    pts2d = np.array(pts2d, dtype=np.float32)
    m = len(pts2d)

    # Profile across Z (closed prism with front cap, bevel, side, back bevel, back cap)
    rings = [
        (1.0 - eb / max(cr, 1e-4), hz),
        (1.0, hz - eb),
        (1.0, -hz + eb),
        (1.0 - eb / max(cr, 1e-4), -hz),
    ]
    parts = MeshParts()
    ring_verts = []
    for scale_xy, z_val in rings:
        rv = np.column_stack([pts2d[:, 0] * scale_xy, pts2d[:, 1] * scale_xy, np.full(m, z_val, dtype=np.float32)])
        ring_verts.append(rv)

    # Side rings
    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        v = np.vstack([r0, r1])
        uvs = np.column_stack([
            np.tile(np.linspace(0, 1, m, dtype=np.float32), 2),
            np.concatenate([np.zeros(m, dtype=np.float32), np.ones(m, dtype=np.float32)]),
        ])
        inds = []
        for i in range(m):
            j = (i + 1) % m
            a, b, c, d = i, j, m + i, m + j
            inds.extend([a, c, b, b, c, d])
        parts.add(v, np.array(inds, dtype=np.uint32), uvs)

    # Front & Back Caps (+Z and -Z)
    for is_front in (True, False):
        rv = ring_verts[0] if is_front else ring_verts[-1]
        z_cap = hz if is_front else -hz
        c_pt = np.array([[0.0, 0.0, z_cap]], dtype=np.float32)
        v = np.vstack([c_pt, rv])
        uvs = np.column_stack([v[:, 0] / sx + 0.5, v[:, 1] / sy + 0.5])
        inds = []
        for i in range(m):
            j = (i + 1) % m
            if is_front:
                inds.extend([0, i + 1, j + 1])
            else:
                inds.extend([0, j + 1, i + 1])
        parts.add(v, np.array(inds, dtype=np.uint32), uvs)

    p, ix, u = parts.build()
    p = transform_verts(p, translate=center)
    return p, ix, u


def make_cylinder(
    r_top: float,
    r_bot: float,
    height: float,
    radial_seg: int = 24,
    cap: bool = True,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    parts = MeshParts()
    hy = height * 0.5
    angles = np.linspace(0, 2 * np.pi, radial_seg + 1, dtype=np.float32)
    ca, sa = np.cos(angles), np.sin(angles)
    # Side wall
    top_v = np.column_stack([r_top * ca, np.full_like(ca, hy), r_top * sa])
    bot_v = np.column_stack([r_bot * ca, np.full_like(ca, -hy), r_bot * sa])
    side_v = np.vstack([top_v, bot_v])
    n = radial_seg + 1
    side_uv = np.column_stack([
        np.tile(np.linspace(0, 1, n, dtype=np.float32), 2),
        np.concatenate([np.ones(n, dtype=np.float32), np.zeros(n, dtype=np.float32)]),
    ])
    side_idx = []
    for i in range(radial_seg):
        a, b = i, i + 1
        c, d = n + i, n + i + 1
        side_idx.extend([a, b, c, b, d, c])
    parts.add(side_v, np.array(side_idx, dtype=np.uint32), side_uv)

    if cap and r_top > 1e-6:
        cv = np.vstack([[[0.0, hy, 0.0]], top_v[:-1]])
        cuv = np.column_stack([cv[:, 0] / max(2 * r_top, 1e-5) + 0.5, cv[:, 2] / max(2 * r_top, 1e-5) + 0.5])
        cidx = []
        for i in range(radial_seg):
            j = (i + 1) % radial_seg
            cidx.extend([0, j + 1, i + 1])
        parts.add(cv, np.array(cidx, dtype=np.uint32), cuv)
    if cap and r_bot > 1e-6:
        cv = np.vstack([[[0.0, -hy, 0.0]], bot_v[:-1]])
        cuv = np.column_stack([cv[:, 0] / max(2 * r_bot, 1e-5) + 0.5, cv[:, 2] / max(2 * r_bot, 1e-5) + 0.5])
        cidx = []
        for i in range(radial_seg):
            j = (i + 1) % radial_seg
            cidx.extend([0, i + 1, j + 1])
        parts.add(cv, np.array(cidx, dtype=np.uint32), cuv)

    p, ix, u = parts.build()
    p = transform_verts(p, translate=center)
    return p, ix, u


def make_lathe(
    profile_ry: List[Tuple[float, float]],
    radial_seg: int = 40,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Revolve an ordered 2D (radius, y) curve around Y axis with clean normals & UVs."""
    n_prof = len(profile_ry)
    angles = np.linspace(0.0, 2.0 * np.pi, radial_seg + 1, dtype=np.float32)
    ca, sa = np.cos(angles), np.sin(angles)
    pts = []
    uvs = []
    for pi, (rad, yval) in enumerate(profile_ry):
        v_coord = pi / max(n_prof - 1, 1)
        for ri in range(radial_seg + 1):
            pts.append([rad * ca[ri], yval, rad * sa[ri]])
            uvs.append([ri / radial_seg, v_coord])
    pts_arr = np.array(pts, dtype=np.float32)
    uv_arr = np.array(uvs, dtype=np.float32)
    cols = radial_seg + 1
    idx = []
    for pi in range(n_prof - 1):
        for ri in range(radial_seg):
            a = pi * cols + ri
            b = a + 1
            c = a + cols
            d = c + 1
            idx.extend([a, c, b, b, c, d])
    return pts_arr, np.array(idx, dtype=np.uint32), uv_arr


def make_tube_along_curve(
    spine_pts: np.ndarray,
    radii: np.ndarray | float,
    radial_seg: int = 12,
    closed_caps: bool = False,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Sweep a circular cross-section along an arbitrary 3D polyline using Bishop/Frenet frames."""
    spine = np.asarray(spine_pts, dtype=np.float64)
    m = len(spine)
    if np.isscalar(radii):
        r_arr = np.full(m, float(radii), dtype=np.float64)
    else:
        r_arr = np.asarray(radii, dtype=np.float64)

    tangents = np.zeros_like(spine)
    tangents[0] = spine[1] - spine[0]
    tangents[-1] = spine[-1] - spine[-2]
    if m > 2:
        tangents[1:-1] = spine[2:] - spine[:-2]
    t_norms = np.linalg.norm(tangents, axis=1, keepdims=True)
    tangents /= np.where(t_norms < 1e-8, 1.0, t_norms)

    ref = np.array([0.0, 1.0, 0.0]) if abs(tangents[0, 1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    n0 = np.cross(tangents[0], ref)
    n0 /= max(np.linalg.norm(n0), 1e-8)

    normals = np.zeros_like(spine)
    binormals = np.zeros_like(spine)
    normals[0] = n0
    binormals[0] = np.cross(tangents[0], normals[0])
    for i in range(1, m):
        prev_n = normals[i - 1]
        t = tangents[i]
        proj = prev_n - np.dot(prev_n, t) * t
        nlen = np.linalg.norm(proj)
        if nlen < 1e-6:
            ref2 = np.array([1.0, 0.0, 0.0]) if abs(t[0]) < 0.9 else np.array([0.0, 1.0, 0.0])
            proj = np.cross(t, ref2)
            nlen = np.linalg.norm(proj)
        normals[i] = proj / max(nlen, 1e-8)
        binormals[i] = np.cross(t, normals[i])

    angles = np.linspace(0.0, 2.0 * np.pi, radial_seg + 1)
    ca, sa = np.cos(angles), np.sin(angles)

    parts = MeshParts()
    verts = []
    uvs = []
    for i in range(m):
        for j in range(radial_seg + 1):
            p = spine[i] + r_arr[i] * (ca[j] * normals[i] + sa[j] * binormals[i])
            verts.append(p)
            uvs.append([j / radial_seg, i / max(m - 1, 1)])
    cols = radial_seg + 1
    inds = []
    for i in range(m - 1):
        for j in range(radial_seg):
            a = i * cols + j
            b = a + 1
            c = a + cols
            d = c + 1
            inds.extend([a, b, c, b, d, c])
    parts.add(np.array(verts, dtype=np.float32), np.array(inds, dtype=np.uint32), np.array(uvs, dtype=np.float32))

    if closed_caps:
        for end_i, flip in ((0, True), (m - 1, False)):
            ring_v = [spine[end_i] + r_arr[end_i] * (ca[j] * normals[end_i] + sa[j] * binormals[end_i]) for j in range(radial_seg)]
            cv = np.vstack([[spine[end_i]], ring_v]).astype(np.float32)
            cuv = np.column_stack([np.zeros(len(cv), dtype=np.float32), np.zeros(len(cv), dtype=np.float32)])
            cidx = []
            for j in range(radial_seg):
                jn = (j + 1) % radial_seg
                if flip:
                    cidx.extend([0, jn + 1, j + 1])
                else:
                    cidx.extend([0, j + 1, jn + 1])
            parts.add(cv, np.array(cidx, dtype=np.uint32), cuv)

    return parts.build()


def make_hollow_rigatoni(
    length: float = 0.24,
    r_outer: float = 0.048,
    r_inner: float = 0.030,
    bend: float = 0.04,
    length_seg: int = 8,
    radial_seg: int = 16,
    ridge_amp: float = 0.0022,
    ridge_count: int = 12,
    cut_tilt: float = 0.22,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Curved hollow fluted pasta tube with angled penne/rigatoni open ends."""
    t = np.linspace(-0.5, 0.5, length_seg + 1)
    cx = t * length
    cy = bend * (1.0 - 4.0 * t * t)
    spine = np.column_stack([cx, cy, np.zeros_like(cx)])

    angles = np.linspace(0, 2 * np.pi, radial_seg + 1)[:-1]
    ridge = ridge_amp * np.cos(ridge_count * angles)

    tangents = np.zeros_like(spine)
    tangents[0] = spine[1] - spine[0]
    tangents[-1] = spine[-1] - spine[-2]
    tangents[1:-1] = spine[2:] - spine[:-2]
    tangents /= np.linalg.norm(tangents, axis=1, keepdims=True)

    # Outer wall (l = 0..length_seg), Inner wall, plus end annulus lips
    parts = MeshParts()
    out_rings = []
    in_rings = []
    for li, s in enumerate(t):
        tang = tangents[li]
        n = np.array([-tang[1], tang[0], 0.0])
        b = np.array([0.0, 0.0, 1.0])
        tilt_shift = (2.0 * abs(s)) * np.sign(s) * cut_tilt * r_outer
        orad = r_outer + ridge
        irad = np.full_like(orad, r_inner)
        or_pts = []
        in_pts = []
        for ai, a in enumerate(angles):
            dir_v = np.cos(a) * n + np.sin(a) * b
            off_along = (np.cos(a) * tilt_shift) if (li == 0 or li == len(t) - 1) else 0.0
            or_pts.append(spine[li] + orad[ai] * dir_v + off_along * tang)
            in_pts.append(spine[li] + irad[ai] * dir_v + off_along * tang)
        out_rings.append(np.array(or_pts, dtype=np.float32))
        in_rings.append(np.array(in_pts, dtype=np.float32))

    # Outer surface
    for li in range(length_seg):
        r0, r1 = out_rings[li], out_rings[li + 1]
        v = np.vstack([r0, r1])
        uvs = np.column_stack([
            np.tile(angles / (2 * np.pi), 2),
            np.concatenate([np.full(radial_seg, li / length_seg), np.full(radial_seg, (li + 1) / length_seg)]),
        ]).astype(np.float32)
        inds = []
        for j in range(radial_seg):
            jn = (j + 1) % radial_seg
            a, b, c, d = j, jn, radial_seg + j, radial_seg + jn
            inds.extend([a, b, c, b, d, c])
        parts.add(v, np.array(inds, dtype=np.uint32), uvs)

    # Inner dark cavity surface (flipped winding so normals face inward toward axis)
    for li in range(length_seg):
        r0, r1 = in_rings[li], in_rings[li + 1]
        v = np.vstack([r0, r1])
        uvs = np.column_stack([
            np.tile(angles / (2 * np.pi), 2),
            np.full(radial_seg * 2, 0.92, dtype=np.float32),  # sample darker inner pasta shade
        ]).astype(np.float32)
        inds = []
        for j in range(radial_seg):
            jn = (j + 1) % radial_seg
            a, b, c, d = j, jn, radial_seg + j, radial_seg + jn
            inds.extend([a, c, b, b, c, d])
        parts.add(v, np.array(inds, dtype=np.uint32), uvs)

    # Start and End cut annulus rims
    for end_li, flip in ((0, True), (length_seg, False)):
        ro = out_rings[end_li]
        ri = in_rings[end_li]
        v = np.vstack([ro, ri])
        uvs = np.column_stack([
            np.tile(angles / (2 * np.pi), 2),
            np.full(radial_seg * 2, 0.5, dtype=np.float32),
        ]).astype(np.float32)
        inds = []
        for j in range(radial_seg):
            jn = (j + 1) % radial_seg
            a, b, c, d = j, jn, radial_seg + j, radial_seg + jn
            if flip:
                inds.extend([a, c, b, b, c, d])
            else:
                inds.extend([a, b, c, b, d, c])
        parts.add(v, np.array(inds, dtype=np.uint32), uvs)

    return parts.build()


def make_basil_leaf(
    length: float = 0.24,
    width: float = 0.14,
    cup: float = 0.025,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Sculpted doubly-curved fresh sweet basil leaf."""
    nu, nv = 6, 10
    u = np.linspace(-1, 1, nu + 1)
    v = np.linspace(0, 1, nv + 1)
    uu, vv = np.meshgrid(u, v)
    w_profile = np.sin(vv * np.pi) ** 0.72 * width * 0.5
    px = uu * w_profile
    pz = (vv - 0.35) * length
    py = cup * (uu ** 2) + 0.025 * np.sin(vv * np.pi) - 0.015 * np.abs(uu) * np.sin(vv * 3.0)
    pos = np.stack([px, py, pz], axis=-1).reshape(-1, 3).astype(np.float32)
    uv = np.stack([(uu + 1) * 0.5, vv], axis=-1).reshape(-1, 2).astype(np.float32)
    cols = nu + 1
    inds = []
    for r in range(nv):
        for c in range(nu):
            a = r * cols + c
            b = a + 1
            cc = a + cols
            d = cc + 1
            inds.extend([a, cc, b, b, cc, d])
    return pos, np.array(inds, dtype=np.uint32), uv


def make_uv_sphere(
    rx: float,
    ry: float,
    rz: float,
    u_seg: int = 20,
    v_seg: int = 14,
    noise_amp: float = 0.0,
    seed: int = 1,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    u = np.linspace(0, 1, u_seg + 1, dtype=np.float32)
    v = np.linspace(0, 1, v_seg + 1, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    theta = uu * 2.0 * np.pi
    phi = vv * np.pi
    bx = np.sin(phi) * np.cos(theta)
    by = np.cos(phi)
    bz = np.sin(phi) * np.sin(theta)
    rad = np.ones_like(bx)
    if noise_amp > 0:
        rad += noise_amp * (
            np.sin(bx * 5.3 + seed) * np.cos(bz * 4.7)
            + 0.4 * np.sin(by * 7.1 + bx * 3.2)
            + rng.normal(0, 0.12, size=rad.shape)
        )
    px = bx * rx * rad + center[0]
    py = by * ry * rad + center[1]
    pz = bz * rz * rad + center[2]
    pos = np.stack([px, py, pz], axis=-1).reshape(-1, 3).astype(np.float32)
    uv = np.stack([uu, vv], axis=-1).reshape(-1, 2).astype(np.float32)
    cols = u_seg + 1
    inds = []
    for r in range(v_seg):
        for c in range(u_seg):
            a = r * cols + c
            b = a + 1
            cc = a + cols
            d = cc + 1
            inds.extend([a, b, cc, b, d, cc])
    return pos, np.array(inds, dtype=np.uint32), uv


def make_curved_blade(
    r_inner: float = 0.11,
    r_outer: float = 0.42,
    chord: float = 0.115,
    thickness: float = 0.012,
    pitch_deg: float = 34.0,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Swept axial RTX cooling fan blade extending along +Y from hub."""
    n_span = 8
    n_chord = 4
    s = np.linspace(r_inner, r_outer, n_span + 1)
    c = np.linspace(-0.5, 0.5, n_chord + 1)
    ss, cc = np.meshgrid(s, c)
    frac = (ss - r_inner) / (r_outer - r_inner)
    # Forward-swept width & curved trailing edge matching modern RTX axial fans
    local_chord = chord * (0.72 + 0.55 * np.sin(frac * np.pi * 0.85))
    sweep_x = -0.055 * (frac ** 1.4) + cc * local_chord
    pitch = np.deg2rad(pitch_deg * (1.15 - 0.35 * frac))
    px = sweep_x * np.cos(pitch)
    py = ss
    pz = sweep_x * np.sin(pitch) + 0.008 * (1 - 4 * cc * cc)

    parts = MeshParts()
    # Top & bottom sheets + edge skirt so blades read chunky and catch rim light
    for side in (0.5 * thickness, -0.5 * thickness):
        p = np.stack([px, py, pz + side], axis=-1).reshape(-1, 3).astype(np.float32)
        uv = np.stack([(cc + 0.5), frac], axis=-1).reshape(-1, 2).astype(np.float32)
        cols = n_span + 1
        inds = []
        for r in range(n_chord):
            for k in range(n_span):
                a = r * cols + k
                b = a + 1
                cc_i = a + cols
                d = cc_i + 1
                if side > 0:
                    inds.extend([a, cc_i, b, b, cc_i, d])
                else:
                    inds.extend([a, b, cc_i, b, d, cc_i])
        parts.add(p, np.array(inds, dtype=np.uint32), uv)
    return parts.build()
