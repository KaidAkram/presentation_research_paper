import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, simplify, textureCompress, draco, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
});
const names = ['camera_mini','turntable_studio_rig','webar_smartphone','printed_menu','pointer_hand','research_paper_stack',
  ...Array.from({length:6},(_,i)=>'paper_page_'+(i+1))];
const backup = 'artifacts/performance/original-props';
await fs.mkdir(backup,{recursive:true});
const report=[];
for(const name of names){
  const file=path.join('public/assets/models',name+'.glb');
  const saved=path.join(backup,name+'.glb');
  try{await fs.access(saved);}catch{await fs.copyFile(file,saved);}
  const document=await io.read(saved),root=document.getRoot();
  const count=()=>root.listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((x,p)=>x+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),0);
  const before=count(),paper=name.startsWith('paper_page_');
  await document.transform(dedup(),weld(),
    simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,(paper?4000:10000)/before),error:paper?.001:.02}),
    textureCompress({encoder:sharp,targetFormat:'webp',resize:paper?[2048,3072]:[512,512],quality:85,lossless:paper,effort:60}),
    prune({keepLeaves:true}),draco({encodeSpeed:5,decodeSpeed:7}));
  await io.write(file,document);
  const row={name,before_bytes:(await fs.stat(saved)).size,after_bytes:(await fs.stat(file)).size,before_triangles:before,after_triangles:count()};
  report.push(row);console.log(JSON.stringify(row));
}
await fs.writeFile('artifacts/performance/prop-sizes.json',JSON.stringify(report,null,2));
