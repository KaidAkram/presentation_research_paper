import { publicAsset } from '../../publicAsset';
import * as THREE from 'three';

type SurfaceKind = 'dough' | 'pepperoni' | 'pasta' | 'leaf' | 'stone' | 'linen' | 'paper' | 'metal' | 'cheese' | 'ragu';
const cache = new Map<string, THREE.Texture>();
export function randomSource(seed: number) {
  return () => { seed = (Math.imul(1664525, seed) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
}
const loader = new THREE.TextureLoader();
/** Deterministic maps are baked by tools/bake-studio-surfaces.mjs, not on the UI thread. */
function buildSurface(kind: SurfaceKind) {
  for (const suffix of ['color','normal','roughness']) {
    const map = loader.load(publicAsset(`/assets/textures/studio/${kind}-${suffix}.webp`));
    map.colorSpace = suffix === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    cache.set(suffix === 'color' ? kind : `${kind}-${suffix}`, map);
  }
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
