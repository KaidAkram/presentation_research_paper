import json, struct, numpy as np

# 1. Check Camera_01 body UVs & colors
with open('tmp/polyhaven/Camera_01/Camera_01.gltf') as f:
    g = json.load(f)
with open('tmp/polyhaven/Camera_01/Camera_01.bin', 'rb') as f:
    buf = f.read()

for p_idx, p in enumerate(g['meshes'][1]['primitives']):
    uv_acc = g['accessors'][p['attributes']['TEXCOORD_0']]
    uv_bv = g['bufferViews'][uv_acc['bufferView']]
    uv = np.frombuffer(buf[uv_bv['byteOffset']:uv_bv['byteOffset']+uv_bv['byteLength']], dtype='<f4').reshape(-1, 2)
    pos_acc = g['accessors'][p['attributes']['POSITION']]
    pos_bv = g['bufferViews'][pos_acc['bufferView']]
    pos = np.frombuffer(buf[pos_bv['byteOffset']:pos_bv['byteOffset']+pos_bv['byteLength']], dtype='<f4').reshape(-1, 3)
    print(f'Camera prim[{p_idx}] mat={p["material"]} verts={len(pos)} uv_min={uv.min(0).round(3).tolist()} uv_max={uv.max(0).round(3).tolist()} pos_min={pos.min(0).round(4).tolist()} pos_max={pos.max(0).round(4).tolist()}')

# 2. Check hand_cand.glb geometry sliced along Y to locate palm vs knuckle vs fingers!
with open('tmp/candidates/hand_cand.glb', 'rb') as f:
    d = f.read()
jl = struct.unpack('<I', d[12:16])[0]
hg = json.loads(d[20:20+jl])
bo = 20 + jl + 8
hbuf = d[bo:]
p_acc = hg['accessors'][hg['meshes'][0]['primitives'][0]['attributes']['POSITION']]
p_bv = hg['bufferViews'][p_acc['bufferView']]
hpos = np.frombuffer(hbuf[p_bv['byteOffset']:p_bv['byteOffset']+p_bv['byteLength']], dtype='<f4').reshape(-1, 3)
print('\nhand_cand slices along Y:')
for y0 in np.linspace(-0.95, 0.85, 19):
    y1 = y0 + 0.1
    m = (hpos[:,1] >= y0) & (hpos[:,1] < y1)
    if m.sum() > 0:
        sub = hpos[m]
        print(f'  y=[{y0:+.2f},{y1:+.2f}]: count={m.sum():4d}, x=[{sub[:,0].min():+.3f},{sub[:,0].max():+.3f}], z=[{sub[:,2].min():+.3f},{sub[:,2].max():+.3f}]')
