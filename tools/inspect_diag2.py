import json, struct, numpy as np

# Check exact gap around middle <-> index at y > 0.40
with open('tmp/candidates/hand_cand.glb', 'rb') as f:
    d = f.read()
jl = struct.unpack('<I', d[12:16])[0]
hg = json.loads(d[20:20+jl])
bo = 20 + jl + 8
hbuf = d[bo:]
p_acc = hg['accessors'][hg['meshes'][0]['primitives'][0]['attributes']['POSITION']]
p_bv = hg['bufferViews'][p_acc['bufferView']]
hpos = np.frombuffer(hbuf[p_bv['byteOffset']:p_bv['byteOffset']+p_bv['byteLength']], dtype='<f4').reshape(-1, 3)

sub = hpos[hpos[:,1] >= 0.44]
for x0 in np.linspace(0.03, 0.14, 12):
    x1 = x0 + 0.01
    m = (sub[:,0] >= x0) & (sub[:,0] < x1)
    print(f'x=[{x0:.3f},{x1:.3f}] y>=0.44: count={m.sum()}')

# Also inspect why Camera_01_body looked white: inspect pixels in Camera_01_body_arm_1k.jpg and UV region of body
from PIL import Image
arm = np.array(Image.open('tmp/polyhaven/Camera_01/textures/Camera_01_body_arm_1k.jpg'))
diff = np.array(Image.open('tmp/polyhaven/Camera_01/textures/Camera_01_body_diff_1k.jpg'))
print('Camera body diff bright pixels > 200 frac:', (diff.mean(2) > 200).mean())
print('Camera body metallic (B) mean:', arm[:,:,2].mean(), 'roughness (G) mean:', arm[:,:,1].mean(), 'AO (R) mean:', arm[:,:,0].mean())

with open('tmp/polyhaven/Camera_01/Camera_01.gltf') as f:
    cg = json.load(f)
with open('tmp/polyhaven/Camera_01/Camera_01.bin', 'rb') as f:
    cbuf = f.read()
for pi, p in enumerate(cg['meshes'][1]['primitives']):
    uv_acc = cg['accessors'][p['attributes']['TEXCOORD_0']]
    uv_bv = cg['bufferViews'][uv_acc['bufferView']]
    uv = np.frombuffer(cbuf[uv_bv['byteOffset']:uv_bv['byteOffset']+uv_bv['byteLength']], dtype='<f4').reshape(-1, 2)
    mat_name = cg['materials'][p['material']]['name']
    print(f'Camera prim[{pi}] {mat_name}: uv samples[0..2]={uv[:3].round(3).tolist()}')
