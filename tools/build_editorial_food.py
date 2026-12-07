"""Local GLB preparation: captured pizza surface and ingredient-textured PBR dishes.

No downloaded asset is described as a scan unless it actually comes from a capture.
The pasta and sandwich are authored illustrations, not the evaluated 3DGS checkpoints.
"""
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, binary_closing, binary_fill_holes, label, distance_transform_edt
from tools.glb_io import GlbBuilder, load_glb, read_accessor, extract_glb_image, compute_vertex_normals
from tools.mesh_geom import MeshParts, make_lathe, make_hollow_rigatoni, make_uv_sphere, make_basil_leaf, transform_verts
from tools.textures_pbr import height_to_normal, make_orm_image, make_stoneware_textures

OUT=Path('public/models')
OUT.mkdir(parents=True,exist_ok=True)
ATLAS=Image.open('public/assets/textures/sandwich-materials.png').convert('RGB')

def material(b,name,photo,roughness=.55,normal_strength=.9,coat=0):
    photo=photo.convert('RGB'); a=np.asarray(photo,dtype='f4')/255
    lum=a.mean(2);detail=lum-np.asarray(photo.filter(ImageFilter.GaussianBlur(2)),dtype='f4').mean(2)/255
    normal=height_to_normal(detail,normal_strength)
    rough=np.clip(roughness+(lum-.5)*.12,.22,.95)
    m=b.add_material(name,base_tex=b.add_pil_image(photo,name+'_albedo',fmt='JPEG',quality=94),mr_tex=b.add_pil_image(make_orm_image(np.ones_like(lum),rough,np.zeros_like(lum)),name+'_roughness',fmt='PNG'),normal_tex=b.add_pil_image(normal,name+'_normal',fmt='PNG'),normal_scale=.4,roughness=1)
    if coat:
        b.gltf.setdefault('extensionsUsed',[])
        if 'KHR_materials_clearcoat' not in b.gltf['extensionsUsed']:b.gltf['extensionsUsed'].append('KHR_materials_clearcoat')
        b.gltf['materials'][m]['extensions']={'KHR_materials_clearcoat':{'clearcoatFactor':coat,'clearcoatRoughnessFactor':.28}}
    return m

def plate(b,kind='ivory'):
    profile=[(0,.015),(.65,.015),(.92,.045),(1.08,.10),(1.10,.12),(1.075,.14),(.94,.09),(.65,.06),(0,.06)]
    p,i,u=make_lathe(profile,radial_seg=128)
    a,o,n=make_stoneware_textures(512,base_rgb=(225,224,214) if kind=='ivory' else (54,61,65),rough_val=.42)
    mat=b.add_material('glazed_ceramic',base_tex=b.add_pil_image(a),mr_tex=b.add_pil_image(o),normal_tex=b.add_pil_image(n),normal_scale=.2,roughness=1)
    prim=b.add_primitive(p,i,None,u,mat);mesh=b.add_mesh('ceramic_plate',[prim]);return b.add_node('plate_root',mesh=mesh)

def finish(b,variant,prims,plate_node,source):
    mesh=b.add_mesh('food_mesh',prims);food=b.add_node('food_root',mesh=mesh)
    b.add_node('dish_'+variant+'_root',children=[plate_node,food],root=True)
    path=OUT/('dish_'+variant+'.glb');info=b.write(str(path));info.update(source=source,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    print(variant,info,flush=True);return info

def pizza():
    data=np.load('artifacts/editorial/scan-1.npz');P=data['positions'];C=data['colors'];alpha=data['alpha']
    valid=(alpha>.28)&(np.linalg.norm(P[:,[0,2]],axis=1)<1.04)&(np.max(C,axis=1)>.07)
    P=P[valid];C=C[valid];lo,hi=np.quantile(P[:,1],[.01,.99]);valid=(P[:,1]>=lo)&(P[:,1]<=hi+.02);P=P[valid];C=C[valid]
    size=320;axis=np.linspace(-1.025,1.025,size);xx,zz=np.meshgrid(axis,axis)
    tree=cKDTree(P[:,[0,2]]);dist,ix=tree.query(np.c_[xx.ravel(),zz.ravel()],k=12,workers=4)
    h=np.quantile(P[ix,1],.8,axis=1).reshape(size,size);mask=(dist[:,3]<.028).reshape(size,size)
    mask=binary_fill_holes(binary_closing(mask,iterations=3))
    regions,count=label(mask)
    mask=regions==(np.bincount(regions.ravel())[1:].argmax()+1)
    mask=gaussian_filter(mask.astype(float),1.5)>.5
    h=gaussian_filter(h,1.15);h=h-h[mask].min()+.085
    vertices=np.c_[xx.ravel(),h.ravel(),zz.ravel()].astype('f4');ids=np.arange(size*size).reshape(size,size)
    a=ids[:-1,:-1];d=ids[1:,1:];bb=ids[:-1,1:];cc=ids[1:,:-1];v=mask[:-1,:-1]&mask[:-1,1:]&mask[1:,:-1]&mask[1:,1:]
    triangles=np.stack([a,cc,bb,bb,cc,d],axis=-1)[v].reshape(-1,3)
    top_count=len(vertices);bottom=vertices.copy();bottom[:,1]=.072
    faces=triangles.tolist()+((triangles[:,::-1]+top_count).tolist())
    directed=np.concatenate([triangles[:,[0,1]],triangles[:,[1,2]],triangles[:,[2,0]]])
    edges,first,counts=np.unique(np.sort(directed,axis=1),axis=0,return_index=True,return_counts=True)
    boundary=np.unique(edges[counts==1])
    signed=gaussian_filter(distance_transform_edt(mask)-distance_transform_edt(~mask),1.2)
    gy,gx=np.gradient(signed)
    row,col=np.divmod(boundary,size)
    gradient=np.c_[gx[row,col],gy[row,col]]
    offset=signed[row,col]/np.maximum((gradient*gradient).sum(1),.01)
    vertices[boundary,0]-=gradient[:,0]*offset*(axis[1]-axis[0])
    vertices[boundary,2]-=gradient[:,1]*offset*(axis[1]-axis[0])
    bottom[boundary,0]=vertices[boundary,0];bottom[boundary,2]=vertices[boundary,2]
    # Reverse each oriented top edge along the wall to keep outward winding.
    for a,c in directed[first[counts==1]]:faces.extend([[c,a,a+top_count],[c,a+top_count,c+top_count]])
    vertices=np.vstack([vertices,bottom]);uv=np.c_[(vertices[:,0]+1.025)/2.05,(vertices[:,2]+1.025)/2.05]
    # Texture is sampled from the captured 3D point colors, not a whole-dish photo pasted on a disc.
    weights=1/np.maximum(dist[:,:4],.002)**2;rgb=(C[ix[:,:4]]*weights[:,:,None]).sum(1)/weights.sum(1)[:,None]
    photo=Image.fromarray(np.uint8(np.clip(rgb.reshape(size,size,3)*255,0,255))).resize((2048,2048),Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.1,percent=80,threshold=3))
    b=GlbBuilder('editorial-food/capture-surface-1');m=material(b,'captured_pizza_surface',photo,.65,.6,.12);mat=b.add_primitive(vertices,np.asarray(faces,dtype='u4').ravel(),None,uv,m)
    return finish(b,'pizza',[mat],plate(b),{'type':'captured pizza surface reconstruction','input':'D:/3DGS/gaussian-splatting/output/glomap_v2/Dish_turning/Dishturningexp2/Dish_1_experiment_v2/point_cloud/iteration_best/point_cloud_web.ply','processing':'Opacity-filtered captured centers, closed variable-height surface, 2048px captured-color atlas. Pizza identity confirmed in source images.'})

def pasta():
    b=GlbBuilder('editorial-food/authored-rigatoni-1');rng=np.random.default_rng(71)
    # Streak the tube walls with a thin tomato coating. V follows the tube axis.
    grain=rng.random((1024,1024));patch=gaussian_filter(rng.random((1024,1024)),16)
    patch=(patch-patch.min())/max(.001,patch.max()-patch.min())
    streak=gaussian_filter(gaussian_filter(rng.standard_normal((1024,1024)),(36,7),mode='wrap'),2)
    coat=np.clip(.35+(patch-.5)*.65+streak*4,0,1)
    gold=np.array([170,96,30]);sauce=np.array([115,43,16]);rgb=gold[None,None,:]*(1-coat[:,:,None])+sauce[None,None,:]*coat[:,:,None]
    crop=Image.fromarray(np.uint8(np.clip(rgb+(grain[:,:,None]-.5)*6,0,255)))
    tube_mat=material(b,'sauce_coated_rigatoni',crop,.52,.35,.18)
    meat_rgb=np.array([92,34,18])[None,None,:]*(.82+patch[:,:,None]*.3)+(grain[:,:,None]-.5)*8
    sauce_photo=Image.fromarray(np.uint8(np.clip(meat_rgb,0,255)))
    # Sample just the minced meat and tomato, well inside the photographed bowl.
    ingredient=Image.open('public/assets/textures/pasta-albedo.png').convert('RGB')
    mince=ingredient.crop((578,278,642,330)).resize((512,512),Image.Resampling.BICUBIC)
    sauce_photo=Image.blend(sauce_photo.resize((512,512)),mince,.52)
    sauce_mat=material(b,'slow_cooked_ragu',sauce_photo,.51,.6,.17)
    tubes=MeshParts();meat=MeshParts();parmesan=MeshParts();leaves=MeshParts()
    base=make_hollow_rigatoni(length=.284,r_outer=.061,r_inner=.044,bend=.018,length_seg=10,radial_seg=48,ridge_amp=.0026,ridge_count=12,cut_tilt=.18)
    for n in range(58):
        angle=n*2.399963+ rng.uniform(-.2,.2);r=.71*np.sqrt(n/58);y=.235+.21*(1-(r/.75)**2)+rng.uniform(-.026,.026)
        sc=rng.uniform(.86,1.16);p=transform_verts(base[0],translate=(np.cos(angle)*r,y,np.sin(angle)*r),rx=rng.uniform(-.85,.85),ry=rng.uniform(0,6.28),rz=rng.uniform(-.8,.8),scale=(sc,sc,sc));tubes.add(p,base[1],base[2])
    # A connected bed and overlapping irregular pieces follow the mound, filling
    # the gaps between tubes and keeping the garnish in contact with the food.
    p,i,u=make_uv_sphere(.635,.15,.625,u_seg=72,v_seg=32,noise_amp=.085,center=(0,.209,0))
    meat.add(p,i,u)
    for n in range(230):
        a=rng.uniform(0,6.28);r=.68*np.sqrt(rng.uniform());y=.242+.216*(1-(r/.75)**2)+rng.uniform(-.034,.064)
        p,i,u=make_uv_sphere(rng.uniform(.021,.048),rng.uniform(.009,.025),rng.uniform(.019,.042),u_seg=12,v_seg=8,noise_amp=.25,seed=n,center=(np.cos(a)*r,y,np.sin(a)*r));meat.add(p,i,u)
    for n in range(130):
        a=rng.uniform(0,6.28);r=.6*np.sqrt(rng.uniform());y=.268+.211*(1-(r/.72)**2)+rng.uniform(-.01,.01)
        p,i,u=make_uv_sphere(.004+rng.uniform(0,.008),.001,.003+rng.uniform(0,.006),u_seg=6,v_seg=4,center=(np.cos(a)*r,y,np.sin(a)*r));parmesan.add(p,i,u)
    for x,y,z,a in [(0,.54,0,.4),(-.29,.43,.13,2.4),(.27,.46,-.22,4.5)]:
        p,i,u=make_basil_leaf(.22,.12,.018);leaves.add(transform_verts(p,translate=(x,y,z),rx=.1,ry=a),i,u)
    leaf=ATLAS.crop((0,ATLAS.height//2,ATLAS.width//2,ATLAS.height))
    leaf=ImageEnhance.Brightness(leaf).enhance(.62)
    leaf_mat=material(b,'fresh_basil',leaf,.58,.6)
    parm_mat=b.add_material('parmesan_flakes',base_color=(.83,.75,.55,1),roughness=.85)
    prims=[b.add_parts(tubes,tube_mat),b.add_parts(meat,sauce_mat),b.add_parts(parmesan,parm_mat),b.add_parts(leaves,leaf_mat)]
    p,i,u=make_lathe([(0,.01),(.4,.01),(.5,.04),(.75,.16),(.96,.34),(1,.40),(.98,.42),(.93,.34),(.68,.15),(.32,.075),(0,.075)],radial_seg=128)
    a,o,n=make_stoneware_textures(512,base_rgb=(38,44,48),rough_val=.5);m=b.add_material('black_glazed_stoneware',base_tex=b.add_pil_image(a),mr_tex=b.add_pil_image(o),normal_tex=b.add_pil_image(n),normal_scale=.2,roughness=1)
    bowl=b.add_node('plate_root',mesh=b.add_mesh('deep_bowl',[b.add_primitive(p,i,None,u,m)]))
    return finish(b,'pasta',prims,bowl,{'type':'authored PBR illustration','method':'58 individually transformed hollow ridged tubes, 230 ragu pieces over a sauce bed, 130 parmesan flakes and curved herbs. Authored albedo, normal and roughness maps with ingredient swatches from the project texture library. Created using Python glTF tooling.'})

def sandwich():
    g,blob=load_glb('tmp/candidates/sandwich_cand.glb');p=g['meshes'][0]['primitives'][0]
    v=read_accessor(g,blob,p['attributes']['POSITION']);n=read_accessor(g,blob,p['attributes']['NORMAL']);u=read_accessor(g,blob,p['attributes']['TEXCOORD_0']);f=read_accessor(g,blob,p['indices']).reshape(-1,3)
    v[:,[0,2]]-=(v[:,[0,2]].min(0)+v[:,[0,2]].max(0))/2;v*=.82;v[:,1]-=v[:,1].min();v[:,1]+=.07
    raw=np.asarray(extract_glb_image(g,blob,0).convert('RGB'))/255;center=u[f].mean(1);rgb=raw[(np.mod(center[:,1],1)*(raw.shape[0]-1)).astype(int),(np.mod(center[:,0],1)*(raw.shape[1]-1)).astype(int)]
    b=GlbBuilder('editorial-food/ingredient-retextured-cc0-1');half=ATLAS.width//2
    maps=[ATLAS.crop((0,0,half,half)),ATLAS.crop((half,0,half*2,half)),ATLAS.crop((0,half,half,half*2)),ATLAS.crop((half,half,half*2,half*2))]
    maps=[ImageEnhance.Brightness(m).enhance(gain) for m,gain in zip(maps,[.89,.84,.69,.76])]
    mats=[material(b,name,img,r,.8,.08 if k==3 else 0) for k,(name,img,r) in enumerate(zip(['toasted_bread','porous_crumb','fresh_lettuce','tomato_flesh'],maps,[.88,.92,.58,.42]))]
    meat=b.add_material('layered_meat_and_cheese',base_tex=b.add_pil_image(extract_glb_image(g,blob,0),'filling_detail',fmt='JPEG',quality=93),roughness=.64);wood=b.add_material('wooden_skewer',base_color=(.48,.30,.12,1),roughness=.86)
    normals=n[f].mean(1);y=v[f].mean(1)[:,1];red=(rgb[:,0]-rgb[:,1]>.36)&(rgb[:,1]<.52);green=(rgb[:,1]>rgb[:,0]*1.04)&(rgb[:,1]>rgb[:,2]*1.15)
    bread=((y<.24)|(y>.65))&(~red)&(~green)
    kind=np.full(len(f),4);kind[bread]=np.where(np.abs(normals[bread,1])>.55,0,1);kind[red]=3;kind[green]=2;kind[y>1.0]=5
    prims=[]
    for k,mat in enumerate(mats+[meat,wood]):
        tris=f[kind==k]
        if not len(tris):continue
        # Independent ingredient materials use physically scaled surface UVs.
        vv=v[tris].reshape(-1,3);nn=n[tris].reshape(-1,3);uv=np.c_[vv[:,0]/1.65+.5,vv[:,2]/1.65+.5]
        if k in [1,3]:
            side=(np.abs(nn[:,1])<.55) if k==3 else np.ones(len(vv),dtype=bool)
            uv[side,0]=np.where(np.abs(nn[side,0])>.5,vv[side,2],vv[side,0])/1.65+.5
            uv[side,1]=vv[side,1]/1.65+.25
        if k==4:uv=u[tris].reshape(-1,2)
        prims.append(b.add_primitive(vv,np.arange(len(vv),dtype='u4'),nn,uv,mat))
    return finish(b,'sandwich',prims,plate(b,'dark'),{'type':'CC0 mesh with authored PBR material upgrade','mesh_source':'https://mint.gg/free-3d-models/club-sandwich','license':'CC0-1.0','modifications':'Independent toasted-face, porous-crumb, leaf and tomato photographic material swatches, dielectric roughness and normal maps, centered pivot and authored stoneware plate. The source mesh is authored/generated, not a photogrammetry scan.'})

if __name__=='__main__':
    records={name:fn() for name,fn in [('pizza',pizza),('pasta',pasta),('sandwich',sandwich)]}
    (OUT/'PROVENANCE.json').write_text(json.dumps(records,indent=2),encoding='utf-8')
