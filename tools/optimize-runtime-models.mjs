import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, simplify, textureCompress, draco, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const directory = 'public/models';
const backup = 'artifacts/performance/original-models';
await fs.mkdir(backup, { recursive: true });
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
});
const heroes = new Set(['pasta_bowl_-_polycam.glb','pizza.glb','e76432de58f045f2a4384b03bf2e1f6e.glb']);
const unused = new Set(['dish_pasta.glb','dish_pizza.glb','dish_sandwich.glb']);
const triangles = document => document.getRoot().listMeshes().reduce((sum, mesh) =>
  sum + mesh.listPrimitives().reduce((n, primitive) => n + (primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION').getCount()) / 3, 0), 0);
const results = [];
for (const filename of new Set([...(await fs.readdir(directory)).filter(name => name.endsWith('.glb')), ...unused])) {
  const file = path.join(directory, filename);
  const saved = path.join(backup, filename);
  try { await fs.access(saved); } catch { await fs.copyFile(file, saved); }
  const before = await fs.stat(saved);
  const document = await io.read(saved);
  const beforeTriangles = triangles(document);
  if (unused.has(filename)) {
    await fs.rm(file, {force:true});
    results.push({ filename, before_bytes: before.size, before_triangles: beforeTriangles, removed: true, after_bytes: 0, after_triangles: 0 });
    continue;
  }
  const hero = heroes.has(filename);
  const target = hero ? 25000 : filename === 'club_sandwich_pile.glb' ? 7500 : 9000;
  const simplifier = filename === 'club_sandwich_pile.glb' ? {
    ...MeshoptSimplifier,
    simplify: (indices, positions, stride, count, error, flags=[]) => MeshoptSimplifier.simplify(indices,positions,stride,count,error,[...flags,'Permissive']),
  } : MeshoptSimplifier;
  await document.transform(
    dedup(),
    weld(),
    simplify({ simplifier, ratio: Math.min(1, target / beforeTriangles), error: hero ? .008 : .04 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: hero ? [1024,1024] : [512,512], quality: 85, effort: 70 }),
    prune({ keepLeaves: true }),
    draco({ method: 'edgebreaker', encodeSpeed: 5, decodeSpeed: 7, quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }),
  );
  await io.write(file, document);
  const after = await fs.stat(file);
  const row = { filename, before_bytes: before.size, after_bytes: after.size, before_triangles: beforeTriangles, after_triangles: triangles(document), texture_limit: hero ? 1024 : 512 };
  results.push(row);
  console.log(JSON.stringify(row));
}
await fs.writeFile('artifacts/performance/model-sizes.json', JSON.stringify(results, null, 2));
const metadata=JSON.parse(await fs.readFile(path.join(directory,'LOCAL_ASSETS.json'),'utf8'));
for(const asset of metadata){
  const row=results.find(result=>result.filename===asset.file);
  const bytes=await fs.readFile(path.join(directory,asset.file));
  Object.assign(asset,{bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),
    triangles:row.after_triangles,texture_limit:row.texture_limit,texture_format:'WebP',
    preparation:'Centered pivot, uniform scale, simplified geometry, 1024px hero / 512px decorative WebP textures, Draco compression'});
}
await fs.writeFile(path.join(directory,'LOCAL_ASSETS.json'),JSON.stringify(metadata,null,2));
await fs.writeFile(path.join(directory,'PROVENANCE.json'),JSON.stringify(Object.fromEntries(metadata.map(asset=>[asset.kind,asset])),null,2));
