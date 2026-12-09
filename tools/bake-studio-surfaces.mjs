// Build the existing deterministic studio maps once, outside the browser.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { transform } from 'esbuild';
import sharp from 'sharp';

globalThis.ImageData = class {
  constructor(width,height){this.width=width;this.height=height;this.data=new Uint8ClampedArray(width*height*4);}
};
globalThis.document={createElement:()=>({width:0,height:0,getContext(){return {putImageData:pixels=>{this.pixels=pixels;}};}})};
const source=await fs.readFile('tools/studio-surface-source.ts','utf8');
const {code}=await transform(source,{loader:'ts',format:'esm'});
const moduleCode=code.replace('from "three"',`from ${JSON.stringify(pathToFileURL(path.resolve('node_modules/three/build/three.module.js')).href)}`);
const surface=await import('data:text/javascript;base64,'+Buffer.from(moduleCode).toString('base64'));
const directory='public/assets/textures/studio';
await fs.mkdir(directory,{recursive:true});
for(const kind of ['dough','pepperoni','pasta','leaf','stone','linen','paper','metal','cheese','ragu']){
  const albedo=surface.surfaceMap(kind);
  const relief=surface.surfaceRelief(kind);
  for(const [suffix,texture] of [['color',albedo],['normal',relief.normalMap],['roughness',relief.roughnessMap]]){
    const pixels=texture.image.pixels;
    await sharp(pixels.data,{raw:{width:pixels.width,height:pixels.height,channels:4}}).webp({lossless:true,effort:6}).toFile(`${directory}/${kind}-${suffix}.webp`);
  }
  console.log('Baked',kind);
}
await sharp('public/assets/textures/pizza-albedo.png').resize({width:1024,height:1024,fit:'inside',withoutEnlargement:true}).webp({quality:88}).toFile('public/assets/textures/menu-pizza.webp');
await sharp('public/assets/textures/dish-reference-pasta.jpg').resize({width:1024,height:1024,fit:'inside',withoutEnlargement:true}).webp({quality:88}).toFile('public/assets/textures/dish-reference-pasta.webp');
