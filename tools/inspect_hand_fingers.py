import json, struct, numpy as np

# Print hand X clusters above palm (y > 0.35)
with open('tmp/candidates/hand_cand.glb', 'rb') as f:
    d = f.read()
jl = struct.unpack('<I', d[12:16])[0]
hg = json.loads(d[20:20+jl])
bo = 20 + jl + 8
hbuf = d[bo:]
p_acc = hg['accessors'][hg['meshes'][0]['primitives'][0]['attributes']['POSITION']]
p_bv = hg['bufferViews'][p_acc['bufferView']]
hpos = np.frombuffer(hbuf[p_bv['byteOffset']:p_bv['byteOffset']+p_bv['byteLength']], dtype='<f4').reshape(-1, 3)

print('Fingers X distribution at y=[0.50, 0.70]:')
sub = hpos[(hpos[:,1] >= 0.50) & (hpos[:,1] <= 0.70)]
for x0 in np.linspace(-0.48, 0.28, 20):
    x1 = x0 + 0.04
    m = (sub[:,0] >= x0) & (sub[:,0] < x1)
    print(f'  x=[{x0:+.3f},{x1:+.3f}]: count={m.sum():3d}')

print('Fingers X distribution at y=[0.70, 0.96]:')
sub2 = hpos[hpos[:,1] >= 0.70]
for x0 in np.linspace(-0.45, 0.28, 19):
    x1 = x0 + 0.04
    m = (sub2[:,0] >= x0) & (sub2[:,0] < x1)
    if m.sum() > 0:
        s = sub2[m]
        print(f'  x=[{x0:+.3f},{x1:+.3f}]: count={m.sum():3d}, ymax={s[:,1].max():.3f}, z=[{s[:,2].min():+.3f},{s[:,2].max():+.3f}]')

print('Thumb X distribution at y=[-0.05, 0.45], x>0.20:')
sub3 = hpos[(hpos[:,1] >= -0.05) & (hpos[:,1] <= 0.45) & (hpos[:,0] > 0.20)]
print(f'  count={len(sub3)} x=[{sub3[:,0].min():.3f},{sub3[:,0].max():.3f}] y=[{sub3[:,1].min():.3f},{sub3[:,1].max():.3f}] z=[{sub3[:,2].min():.3f},{sub3[:,2].max():.3f}]')
