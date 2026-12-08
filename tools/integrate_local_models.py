"""Prepare supplied GLBs without altering the downloaded originals."""
from pathlib import Path
import io
import json
import struct
import hashlib
import shutil
import numpy as np
from PIL import Image
from tools.glb_io import load_glb, read_accessor
from tools.bake_splat_samples import _node_matrix

SOURCE=Path('C:/Users/Akram KAID/Downloads')
OUTPUT=Path('public/models')
FILES={
    'pasta_bowl_-_polycam.glb':'pasta',
    'pizza.glb':'pizza',
    'e76432de58f045f2a4384b03bf2e1f6e.glb':'sandwich',
    'panuccis_pizza.glb':'decorative_pizza',
    'club_sandwich_pile.glb':'decorative_sandwich',
    'stamp_of_the_jewish_religious_congregation.glb':'stamp',
}

def prepare(filename,kind):
    source=SOURCE/filename
    gltf,binary=load_glb(str(source))
    original_views=gltf['bufferViews']
    vertices=[]
    def walk(index,parent):
        node=gltf['nodes'][index]
        world=parent@_node_matrix(node)
        if 'mesh' in node:
            for primitive in gltf['meshes'][node['mesh']]['primitives']:
                positions=read_accessor(gltf,binary,primitive['attributes']['POSITION'])
                vertices.append((np.c_[positions,np.ones(len(positions))]@world.T)[:,:3])
        for child in node.get('children',[]):walk(child,world)
    roots=gltf['scenes'][gltf.get('scene',0)]['nodes']
    for root in roots:walk(root,np.eye(4))
    positions=np.concatenate(vertices)
    minimum=positions.min(0);maximum=positions.max(0)
    scale=(1.4/max(maximum-minimum)) if kind=='stamp' else 2.05/max((maximum-minimum)[[0,2]])
    center=(minimum+maximum)*.5
    translation=[-center[0]*scale,-minimum[1]*scale+.025,-center[2]*scale]
    normalized=len(gltf['nodes'])
    gltf['nodes'].append({'name':'food_root' if kind in ['pasta','pizza','sandwich'] else kind+'_surface',
                          'children':roots,'scale':[scale]*3,'translation':translation})
    plate=len(gltf['nodes']);gltf['nodes'].append({'name':'plate_root'})
    root=len(gltf['nodes']);gltf['nodes'].append({'name':'dish_'+kind+'_root','children':[normalized,plate]})
    gltf['scenes']=[{'nodes':[root]}];gltf['scene']=0
    for material in gltf.get('materials',[]):
        material.get('extensions',{}).pop('KHR_materials_unlit',None)
        pbr=material.setdefault('pbrMetallicRoughness',{})
        pbr['metallicFactor']=0
        pbr['roughnessFactor']=max(.45,pbr.get('roughnessFactor',.65))
    for field in ['extensionsUsed','extensionsRequired']:
        if field in gltf:gltf[field]=[e for e in gltf[field] if e!='KHR_materials_unlit']
    # Repack images and geometry into a compact buffer with portable embedded textures.
    chunks=[];views=[];length=0
    def append(data):
        nonlocal length
        padding=(-length)%4
        chunks.append(bytes(padding));length+=padding
        index=len(views);views.append({'buffer':0,'byteOffset':length,'byteLength':len(data)})
        chunks.append(data);length+=len(data)
        return index
    image_views={im['bufferView'] for im in gltf.get('images',[])}
    mapping={}
    for index,view in enumerate(original_views):
        if index in image_views:continue
        start=view.get('byteOffset',0)
        mapped=append(binary[start:start+view['byteLength']])
        for key in ['byteStride','target']:
            if key in view:views[mapped][key]=view[key]
        mapping[index]=mapped
    for accessor in gltf['accessors']:
        if 'bufferView' in accessor:accessor['bufferView']=mapping[accessor['bufferView']]
    for image in gltf.get('images',[]):
        view=original_views[image['bufferView']];start=view.get('byteOffset',0)
        im=Image.open(io.BytesIO(binary[start:start+view['byteLength']]))
        limit=3072 if kind in ['pasta','pizza','sandwich'] else 1536
        im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
        data=io.BytesIO()
        if im.mode=='RGBA' and im.getextrema()[3][0]<255:
            im.save(data,format='PNG',optimize=True);image['mimeType']='image/png'
        else:
            im.convert('RGB').save(data,format='JPEG',quality=93,optimize=True);image['mimeType']='image/jpeg'
        image['bufferView']=append(data.getvalue())
    gltf['bufferViews']=views;gltf['buffers']=[{'byteLength':length}]
    payload=b''.join(chunks);payload+=bytes((-len(payload))%4)
    text=json.dumps(gltf,separators=(',',':')).encode();text+=b' '*((-len(text))%4)
    data=struct.pack('<III',0x46546c67,2,28+len(text)+len(payload))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(payload),0x004e4942)+payload
    destination=OUTPUT/filename;destination.write_bytes(data)
    if kind in ['pasta','pizza','sandwich']:
        sample=Path('tmp/integrated-models');sample.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(destination,sample/('dish_'+kind+'.glb'))
    return {'file':filename,'kind':kind,'original_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),
            'source':gltf.get('asset',{}).get('extras',{}),'bytes':len(data),
            'preparation':'Centered horizontal pivot, grounded bottom, uniform scale, PBR materials, resized embedded textures'}

if __name__=='__main__':
    OUTPUT.mkdir(exist_ok=True)
    records=[]
    for name,kind in FILES.items():
        record=prepare(name,kind);records.append(record);print(name,record['bytes'],flush=True)
    (OUTPUT/'LOCAL_ASSETS.json').write_text(json.dumps(records,indent=2,ensure_ascii=False),encoding='utf-8')
