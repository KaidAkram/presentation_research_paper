import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
import sharp from 'sharp';
import fs from 'node:fs/promises';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
const assets=JSON.parse(await fs.readFile('public/models/LOCAL_ASSETS.json','utf8'));
const result=[];
for(const asset of assets){
  const path='public/models/'+asset.file,document=await io.read(path),root=document.getRoot();
  const triangles=root.listMeshes().reduce((sum,mesh)=>sum+mesh.listPrimitives().reduce((n,p)=>n+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),0);
  const textures=[];
  for(const texture of root.listTextures()){
    const metadata=await sharp(texture.getImage()).metadata();
    if(metadata.width>asset.texture_limit||metadata.height>asset.texture_limit||metadata.format!=='webp')throw new Error('Texture limit: '+asset.file);
    textures.push({width:metadata.width,height:metadata.height,format:metadata.format});
  }
  const bytes=(await fs.stat(path)).size,hero=['pasta','pizza','sandwich'].includes(asset.kind);
  if(bytes>3000000||triangles>(hero?30000:10000))throw new Error('Model budget: '+asset.file);
  result.push({file:asset.file,triangles,bytes,textures});
}
const bytes=result.reduce((sum,row)=>sum+row.bytes,0);
if(bytes>15000000)throw new Error('Total model budget');
await fs.writeFile('artifacts/performance/asset-verification.json',JSON.stringify({bytes,assets:result},null,2));
console.log('Verified',result.length,'Draco/WebP GLBs;',bytes,'bytes total.');
