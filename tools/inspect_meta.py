import json
import os
import struct
from PIL import Image
import numpy as np


def inspect_glb(path):
    with open(path, 'rb') as f:
        d = f.read()
    jl = struct.unpack('<I', d[12:16])[0]
    g = json.loads(d[20:20 + jl])
    print('===', path, f'({len(d)} bytes) ===')
    for i, n in enumerate(g.get('nodes', [])):
        print(f'  node[{i}]: name={n.get("name")} mesh={n.get("mesh")} t={n.get("translation")} s={n.get("scale")}')
    for i, m in enumerate(g.get('materials', [])):
        pbr = m.get('pbrMetallicRoughness', {})
        print(f'  mat[{i}]: name={m.get("name")} met={pbr.get("metallicFactor")} rgh={pbr.get("roughnessFactor")} doubleSided={m.get("doubleSided")}')
    for i, a in enumerate(g.get('accessors', [])):
        if a.get('type') == 'VEC3' and 'min' in a:
            print(f'  acc[{i}]: count={a["count"]} min={[round(x, 4) for x in a["min"]]} max={[round(x, 4) for x in a["max"]]}')


def inspect_tex(path):
    im = np.array(Image.open(path))
    print(f'TEX {path}: shape={im.shape} min={im.min(axis=(0,1)).tolist()} mean={im.mean(axis=(0,1)).round(1).tolist()} max={im.max(axis=(0,1)).tolist()}')


for p in [
    'tmp/candidates/pizza_cand.glb',
    'tmp/candidates/sandwich_cand.glb',
    'tmp/candidates/hand_cand.glb',
]:
    if os.path.exists(p):
        inspect_glb(p)

for tp in [
    'tmp/polyhaven/Camera_01/textures/Camera_01_body_arm_1k.jpg',
    'tmp/polyhaven/Camera_01/textures/Camera_01_body_diff_1k.jpg',
    'tmp/polyhaven/carved_wooden_plate/textures/carved_wooden_plate_diff_1k.jpg',
    'tmp/polyhaven/carved_wooden_plate/textures/carved_wooden_plate_arm_1k.jpg',
]:
    if os.path.exists(tp):
        inspect_tex(tp)
