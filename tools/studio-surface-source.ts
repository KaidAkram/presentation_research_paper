import * as THREE from 'three';

type SurfaceKind = 'dough' | 'pepperoni' | 'pasta' | 'leaf' | 'stone' | 'linen' | 'paper' | 'metal' | 'cheese' | 'ragu';
const cache = new Map<string, THREE.CanvasTexture>();
export function randomSource(seed: number) {
  return () => { seed = (Math.imul(1664525, seed) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
}
function noiseGrid(cells: number, random: () => number) {
  const values = Float32Array.from({ length: cells * cells }, random);
  return (x: number, y: number) => {
    const u = x / 512 * cells, v = y / 512 * cells, i = Math.floor(u), j = Math.floor(v);
    const fx = u - i, fy = v - j, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
    const at = (dx: number, dy: number) => values[((j + dy) % cells) * cells + (i + dx) % cells];
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(0,0), at(1,0), a), THREE.MathUtils.lerp(at(0,1), at(1,1), a), b);
  };
}
function canvasTexture(pixels: ImageData, color = false) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  c.getContext('2d')!.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; return map;
}
/** Tileable, multiscale ingredient surfaces. Geometry carries the silhouette;
 * these maps supply baked variation, pores, oil response and fabric relief. */
function buildSurface(kind: SurfaceKind) {
  const random = randomSource([...kind].reduce((a,c)=>a+c.charCodeAt(0),17)*1781);
  const broad = noiseGrid(8, random), medium = noiseGrid(36, random), fine = noiseGrid(112, random);
  const color = new ImageData(512,512), height = new ImageData(512,512), rough = new ImageData(512,512), normal = new ImageData(512,512);
  const heights = new Float32Array(512*512);
  for (let y=0;y<512;y++) for(let x=0;x<512;x++) {
    const n=random(), a=broad(x,y), b=medium(x,y), c=fine(x,y), grain=n-.5;
    let rgb:number[], h=.5+grain*.12, r=.65;
    if(kind==='dough') {
      const baked=THREE.MathUtils.smoothstep(a*.35+b*.65,.34,.76), char=THREE.MathUtils.smoothstep(a*.2+b*.8,.72,.85);
      rgb=[204-baked*65-char*101,154-baked*81-char*61,83-baked*59-char*15].map(v=>v+grain*9+c*7);
      h=.35+c*.17+b*.2+char*.2;r=.76-char*.17;
    } else if(kind==='pepperoni') {
      const fat=THREE.MathUtils.smoothstep(c*.65+b*.35,.66,.78), spice=THREE.MathUtils.smoothstep(c,.79,.9);
      rgb=[130+b*38+fat*72-spice*70,31+b*17+fat*80-spice*22,16+b*12+fat*47];h=.38+c*.22+fat*.13;r=.37+b*.15-fat*.08;
    } else if(kind==='pasta') {
      const sauce=THREE.MathUtils.smoothstep(a*.4+b*.6,.24,.73);
      rgb=[177-sauce*37+grain*5,96-sauce*35+grain*3,36-sauce*12];h=.45+c*.08+b*.1;r=.44+b*.16;
    } else if(kind==='cheese') {
      const roast=THREE.MathUtils.smoothstep(b*.7+a*.3,.57,.79);
      rgb=[214-roast*59,190-roast*82,136-roast*64];h=.45+c*.13;r=.51+b*.13;
    } else if(kind==='ragu') {
      rgb=[104+b*48,29+b*30,13+b*15];h=.3+c*.35+b*.2;r=.32+b*.15;
    } else if(kind==='leaf') {
      const spine=Math.exp(-Math.pow((x-256)/3.2,2)), branch=Math.exp(-Math.pow((((y+Math.abs(x-256)*.57)%67)-33)/2,2));
      const vein=Math.max(spine,branch*.7);
      rgb=[24+a*16+vein*24,60+b*28+vein*35,15+a*12+vein*12];h=.3+vein*.35+c*.06;r=.4+b*.14;
    } else {
      const weave=kind==='linen' ? Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)*.12+Math.sin(x*Math.PI/8)*.04 : 0;
      const brushed=kind==='metal'?Math.sin(y*2.2)*.05+b*.05:0;
      h=.5+weave+brushed+(c-.5)*(kind==='stone'?.18:.06)+grain*.025;
      const value=128+(h-.5)*85;rgb=[value,value,value];r=kind==='metal'?.28+(h-.5)*.25:kind==='linen'?.87:.65;
    }
    const i=(y*512+x)*4;heights[y*512+x]=h;
    for(let k=0;k<3;k++){color.data[i+k]=rgb[k];height.data[i+k]=h*255;rough.data[i+k]=r*255;}
    color.data[i+3]=height.data[i+3]=rough.data[i+3]=255;
  }
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const at=(dx:number,dy:number)=>heights[((y+dy+512)%512)*512+(x+dx+512)%512];
    const n=new THREE.Vector3((at(-1,0)-at(1,0))*1.7,(at(0,-1)-at(0,1))*1.7,1).normalize(),i=(y*512+x)*4;
    normal.data[i]=(n.x*.5+.5)*255;normal.data[i+1]=(n.y*.5+.5)*255;normal.data[i+2]=(n.z*.5+.5)*255;normal.data[i+3]=255;
  }
  cache.set(kind,canvasTexture(color,true));cache.set(kind+'-height',canvasTexture(height));cache.set(kind+'-normal',canvasTexture(normal));cache.set(kind+'-roughness',canvasTexture(rough));
}
export function surfaceMap(kind: SurfaceKind) { if(!cache.has(kind))buildSurface(kind);return cache.get(kind)!; }
export function surfaceRelief(kind: SurfaceKind) { surfaceMap(kind);const strength=kind==='cheese'?.07:kind==='dough'?.2:kind==='pasta'?.12:.3;return {normalMap:cache.get(kind+'-normal')!,normalScale:new THREE.Vector2(strength,strength),roughnessMap:cache.get(kind+'-roughness')!}; }

export function basilGeometry() {
  const p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j <= 20; j++) {
    const t = j / 20, w = Math.sin(t * Math.PI) ** .8 * .078;
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, k = j * 11 + i, v = u * 2 - 1;
      p.push(v * w, .025 * Math.sin(t * Math.PI) * (1 - v * v) + v * v * .014 * Math.sin(t * 5), (t - .5) * .25);
      uv.push(u, t);
      if (j < 20 && i < 10) ix.push(k, k + 11, k + 1, k + 1, k + 11, k + 12);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

export function organicSphere(radius = 1, detail = 20) {
  const g = new THREE.SphereGeometry(radius, detail, Math.round(detail * .75)), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .05 * Math.sin(x * 18) * Math.cos(z * 13) * Math.sin(y * 15);
    p.setXYZ(i, x * n, y * n, z * n);
  }
  g.computeVertexNormals(); return g;
}
