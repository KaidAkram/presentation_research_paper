import json, struct, numpy as np
from tools.glb_io import load_glb, load_gltf, read_accessor

# Pizza vs carved_wooden_plate
pg, pbin = load_glb('tmp/candidates/pizza_cand.glb')
ppos = read_accessor(pg, pbin, pg['meshes'][0]['primitives'][0]['attributes']['POSITION'])
print('pizza_cand pos min/max:', ppos.min(0).round(4), ppos.max(0).round(4))

cg, cbufs, _ = load_gltf('tmp/polyhaven/carved_wooden_plate/carved_wooden_plate.gltf')
cpos = read_accessor(cg, cbufs[0], cg['meshes'][0]['primitives'][0]['attributes']['POSITION'])
print('wooden_plate pos min/max:', cpos.min(0).round(4), cpos.max(0).round(4))

# Sandwich check Y vs Z extents
sg, sbin = load_glb('tmp/candidates/sandwich_cand.glb')
spos = read_accessor(sg, sbin, sg['meshes'][0]['primitives'][0]['attributes']['POSITION'])
print('sandwich_cand pos min/max:', spos.min(0).round(4), spos.max(0).round(4))
# Print slices along Y to see bread vs toothpick
for y0 in np.linspace(-0.85, 0.75, 9):
    m = (spos[:,1] >= y0) & (spos[:,1] < y0 + 0.2)
    if m.sum() > 0:
        sub = spos[m]
        print(f'  sand y=[{y0:+.2f},{y0+.2:+.2f}]: n={m.sum():4d} x=[{sub[:,0].min():+.3f},{sub[:,0].max():+.3f}] z=[{sub[:,2].min():+.3f},{sub[:,2].max():+.3f}]')

# Flood lights nodes
fg, fbufs, _ = load_gltf('tmp/polyhaven/flood_lights/flood_lights.gltf')
print('\nflood_lights nodes:')
for ni, n in enumerate(fg.get('nodes', [])):
    print(f'  [{ni}] {n.get("name")} t={n.get("translation")} mesh={n.get("mesh")}')
    if n.get('mesh') is not None:
        m = fg['meshes'][n['mesh']]
        p0 = read_accessor(fg, fbufs[0], m['primitives'][0]['attributes']['POSITION'])
        print(f'       min={p0.min(0).round(3)} max={p0.max(0).round(3)}')
