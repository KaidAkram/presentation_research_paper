import * as THREE from 'three';

export interface BakedSplatDataset {
  totalCount: number;
  surfaceCount: number;
  haloCount: number;
  floatsPerSplat: number;
  data: Float32Array; // interleaved 16 floats/splat
  boundingSphereRadius: number;
}

const FLOATS_PER_SPLAT = 16;

// Cache fetched & parsed splat binary buffers globally so slide navigation never refetches
const datasetCache = new Map<string, Promise<BakedSplatDataset>>();

export function loadBakedSplatDataset(url: string): Promise<BakedSplatDataset> {
  const existing = datasetCache.get(url);
  if (existing) return existing;

  THREE.DefaultLoadingManager.itemStart(url);
  const p = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching splat binary ${url}`);
      return res.arrayBuffer();
    })
    .then((buf) => {
      const data = new Float32Array(buf);
      const totalCount = Math.floor(data.length / FLOATS_PER_SPLAT);
      // Halo group is strictly appended after surfaceCount (5500) in bake_splat_samples.py
      let haloCount = 0;
      for (let i = 0; i < totalCount; i++) {
        if ((Math.round(data[i * FLOATS_PER_SPLAT + 14]) & 1) !== 0) {
          haloCount++;
        }
      }
      const surfaceCount = totalCount - haloCount;
      let maxR = 1.4;
      for (let i = 0; i < totalCount; i++) {
        const off = i * FLOATS_PER_SPLAT;
        const r = Math.hypot(data[off], data[off + 1], data[off + 2]);
        if (r > maxR) maxR = r;
      }
      return {
        totalCount,
        surfaceCount,
        haloCount,
        floatsPerSplat: FLOATS_PER_SPLAT,
        data,
        boundingSphereRadius: maxR + 1.2, // includes halo, spikes, and ballooning expansion bounds
      };
    }).catch(error=>{THREE.DefaultLoadingManager.itemError(url);throw error;})
    .finally(()=>THREE.DefaultLoadingManager.itemEnd(url));

  datasetCache.set(url, p);
  return p;
}

/**
 * Reusable non-allocating O(N) 1024-bin bucket back-to-front view-space sorter
 * that reorders every attribute coherently in a single interleaved InstancedBuffer.
 */
export class SplatDepthSorter {
  private readonly maxCount: number;
  private readonly depths: Float32Array;
  private readonly buckets: Int32Array;
  private readonly order: Int32Array;
  private readonly sortedInterleaved: Float32Array;
  private readonly lastCamLocal = new THREE.Vector3(999, 999, 999);
  private lastModeKey = '';

  constructor(maxCount: number) {
    this.maxCount = maxCount;
    this.depths = new Float32Array(maxCount);
    this.buckets = new Int32Array(1024);
    this.order = new Int32Array(maxCount);
    this.sortedInterleaved = new Float32Array(maxCount * FLOATS_PER_SPLAT);
  }

  public getBuffer(): Float32Array {
    return this.sortedInterleaved;
  }

  public sortIfNeeded(
    src: Float32Array,
    activeIndices: Int32Array,
    activeCount: number,
    camLocalPos: THREE.Vector3,
    camForwardLocal: THREE.Vector3,
    modeKey: string,
    force = false
  ): boolean {
    if (activeCount <= 0) return false;
    const distSq = this.lastCamLocal.distanceToSquared(camLocalPos);
    if (!force && modeKey === this.lastModeKey && distSq < 0.0025) {
      return false;
    }
    this.lastCamLocal.copy(camLocalPos);
    this.lastModeKey = modeKey;

    const fx = camForwardLocal.x;
    const fy = camForwardLocal.y;
    const fz = camForwardLocal.z;
    const cx = camLocalPos.x;
    const cy = camLocalPos.y;
    const cz = camLocalPos.z;

    let minD = Infinity;
    let maxD = -Infinity;
    for (let i = 0; i < activeCount; i++) {
      const idx = activeIndices[i];
      const off = idx * FLOATS_PER_SPLAT;
      // Signed projection depth along camera view forward vector (larger = further back!)
      const dx = src[off] - cx;
      const dy = src[off + 1] - cy;
      const dz = src[off + 2] - cz;
      const d = dx * fx + dy * fy + dz * fz;
      this.depths[i] = d;
      if (d < minD) minD = d;
      if (d > maxD) maxD = d;
    }

    const span = Math.max(maxD - minD, 1e-4);
    const invSpan = 1023.0 / span;
    const bins = this.buckets;
    bins.fill(0);

    // Back-to-front: bin 0 holds farthest splats (largest depth), bin 1023 holds nearest
    for (let i = 0; i < activeCount; i++) {
      const b = Math.min(1023, Math.max(0, 1023 - Math.floor((this.depths[i] - minD) * invSpan)));
      bins[b]++;
    }

    let running = 0;
    for (let b = 0; b < 1024; b++) {
      const c = bins[b];
      bins[b] = running;
      running += c;
    }

    const ord = this.order;
    for (let i = 0; i < activeCount; i++) {
      const b = Math.min(1023, Math.max(0, 1023 - Math.floor((this.depths[i] - minD) * invSpan)));
      ord[bins[b]++] = activeIndices[i];
    }

    const out = this.sortedInterleaved;
    for (let i = 0; i < activeCount; i++) {
      const srcOff = ord[i] * FLOATS_PER_SPLAT;
      const dstOff = i * FLOATS_PER_SPLAT;
      out.set(src.subarray(srcOff, srcOff + FLOATS_PER_SPLAT), dstOff);
    }
    return true;
  }
}

const SPLAT_VERTEX_SHADER = /* glsl */ `
precision highp float;

attribute vec3 aCorner;
attribute vec3 aPos;
attribute vec4 aQuat;
attribute vec3 aScale;
attribute vec3 aColor;
attribute float aOpacity;
attribute float aFlags;
attribute float aPhase;

uniform vec2 uViewport;
uniform vec2 uFocal;
uniform float uTime;
uniform float uDensityScale;
uniform float uOpacityThreshold;
uniform float uShowHalo;
uniform float uSplatMix;
uniform int uMode;        // 0=normal, 1=sparse, 2=ellipsoids, 3=hedgehog, 4=ballooning, 5=pruning
uniform int uHighlight;   // 0=all, 1=mu, 2=sigma, 3=alpha, 4=sh
uniform int uShDegree;    // 0..3

varying vec2 vLocal;
varying vec3 vColor;
varying float vAlpha;
varying float vEllipseEdge;

mat3 quatToMat3(vec4 q) {
  float x = q.x, y = q.y, z = q.z, w = q.w;
  float xx = x * x, yy = y * y, zz = z * z;
  float xy = x * y, xz = x * z, yz = y * z;
  float wx = w * x, wy = w * y, wz = w * z;
  return mat3(
    1.0 - 2.0 * (yy + zz), 2.0 * (xy + wz),       2.0 * (xz - wy),
    2.0 * (xy - wz),       1.0 - 2.0 * (xx + zz), 2.0 * (yz + wx),
    2.0 * (xz + wy),       2.0 * (yz - wx),       1.0 - 2.0 * (xx + yy)
  );
}

void main() {
  bool isHalo = mod(floor(aFlags + 0.5), 2.0) > 0.5;
  bool isBoundary = mod(floor((aFlags + 0.5) * 0.5), 2.0) > 0.5;
  bool isSpike = mod(floor((aFlags + 0.5) * 0.25), 2.0) > 0.5;

  // Whole-primitive visibility & activated-opacity pruning (distinct from raster fragment cutoff!)
  if (uSplatMix < 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  if (isHalo && uShowHalo < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  if (aOpacity < uOpacityThreshold) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  mat3 R = quatToMat3(aQuat);
  vec3 worldNormal = R[2];
  vec3 pos = aPos;
  vec3 sc = aScale * uDensityScale;
  vec3 col = aColor;
  float primOpacity = aOpacity * uSplatMix;
  vEllipseEdge = 0.0;

  if (uMode == 1) {
    // Sparse SfM initialization points: compact crisp Gaussian beads preserving exact silhouette
    sc = vec3(0.0045) * mix(1.0, 1.15, aPhase);
    col = mix(col * 0.65 + vec3(0.18, 0.42, 0.85) * 0.42, col, 0.55);
    primOpacity = 0.94 * uSplatMix;
  } else if (uMode == 2 || uHighlight == 2) {
    // Anisotropic ellipsoid visualization (covariance sigma highlight)
    sc = vec3(sc.x * 1.48, sc.y * 0.88, sc.z * 1.35);
    vEllipseEdge = 1.0;
    if (uHighlight == 2) {
      col = mix(col, vec3(0.22, 0.68, 0.98), 0.25);
    }
  } else if (uMode == 3 && isSpike) {
    // Hedgehog Overfitting (Section VI-C): eccentricity(Sigma) > 10^3 -> thin spikes along normal!
    float sway = 0.025 * sin(uTime * 2.0 + aPhase * 6.28318);
    pos += worldNormal * (0.14 + sway);
    sc = vec3(0.00022, 0.00022, 0.245); // ratio 0.245 / 0.00022 = 1113 > 10^3
    col = mix(vec3(0.98, 0.36, 0.34), vec3(1.0, 0.72, 0.70), aPhase);
    primOpacity = 0.92 * uSplatMix;
  } else if (uMode == 4 && isBoundary) {
    // Bounding Box Paradox (Section VI-B): r_bb clipping creates outward boundary stretch
    float stretchWave = 0.62 + 0.18 * sin(uTime * 2.2 + aPhase * 6.28318);
    pos.xz *= (1.0 + stretchWave);
    pos.y += 0.08 * stretchWave;
    sc.xy *= 2.35;
    sc.z *= 1.45;
    col = mix(col, vec3(0.96, 0.16, 0.14), 0.72);
    primOpacity = 0.88 * uSplatMix;
  }

  if (uHighlight == 1) {
    // Mean positions mu_i focus
    sc = vec3(0.014);
    col = mix(col, vec3(0.26, 0.64, 1.0), 0.70);
  } else if (uHighlight == 3) {
    // Transmittance / alpha wave modulation
    float wave = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.8 + aPhase * 6.28318));
    primOpacity *= wave;
    sc *= (0.75 + 0.28 * wave);
  }

  // Halo faint artifact visualization (Slide 10 pruning demo)
  if (isHalo) {
    // Amplify display alpha mildly so faint 0.001..0.025 halo points remain legible before pruning
    primOpacity = clamp(aOpacity * 16.0, 0.14, 0.55) * uSplatMix;
    col = vec3(0.32, 0.64, 0.98);
    sc = vec3(0.022);
  }

  // Transform mean to camera view space (camera looks down -Z)
  vec4 tView4 = modelViewMatrix * vec4(pos, 1.0);
  vec3 tView = tView4.xyz;
  float depth = -tView.z;
  if (depth < 0.08) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  // View-dependent illustrative SH-degree culinary sheen (NOT learned paper SH weights; PBR/view approximation)
  vec3 viewNormal = normalize(mat3(modelViewMatrix) * worldNormal);
  vec3 viewDir = normalize(-tView);
  vec3 keyDir = normalize(vec3(0.48, 0.72, 0.52));
  vec3 halfVec = normalize(keyDir + viewDir);
  float ndotl = max(dot(viewNormal, keyDir), 0.0);
  float spec2 = pow(max(dot(viewNormal, halfVec), 0.0), 18.0);
  float spec3 = pow(max(dot(viewNormal, halfVec), 0.0), 36.0);
  float fresnel = pow(1.0 - max(dot(viewNormal, viewDir), 0.0), 3.0);

  if (!isHalo && uMode != 1) {
    if (uShDegree == 0) {
      // L=0: pure diffuse isotropic base color
      col *= 0.94;
    } else if (uShDegree == 1) {
      // L=1: low-frequency directional diffuse gradient
      col *= (0.86 + 0.22 * ndotl);
    } else if (uShDegree == 2) {
      // L=2: warm specular glaze on melted mozzarella / olive oil / ragu sauce
      col = col * (0.84 + 0.22 * ndotl) + vec3(1.0, 0.94, 0.84) * (spec2 * 0.28);
    } else {
      // L=3: richer cubic edge sheen + grazing highlights
      col = col * (0.82 + 0.24 * ndotl)
          + vec3(1.0, 0.95, 0.88) * (spec3 * 0.40)
          + vec3(0.55, 0.78, 1.0) * (fresnel * 0.14);
    }
    if (uHighlight == 4) {
      col += vec3(0.85, 0.92, 1.0) * (spec2 * 0.35 + fresnel * 0.22);
    }
  }
  if (uHighlight == 4 && uMode == 1) {
    col += vec3(0.35, 0.55, 0.85) * (spec2 * 0.8 + fresnel * 0.3);
  }

  // 3D -> 2D perspective projection of Sigma = (W R S)(W R S)^T
  mat3 W = mat3(modelViewMatrix);
  vec3 wm0 = W * (R[0] * sc.x);
  vec3 wm1 = W * (R[1] * sc.y);
  vec3 wm2 = W * (R[2] * sc.z);

  float invZ = 1.0 / depth;
  float invZ2 = invZ * invZ;
  vec3 jRow0 = vec3(uFocal.x * invZ, 0.0, uFocal.x * tView.x * invZ2);
  vec3 jRow1 = vec3(0.0, uFocal.y * invZ, uFocal.y * tView.y * invZ2);

  vec3 row0 = vec3(dot(jRow0, wm0), dot(jRow0, wm1), dot(jRow0, wm2));
  vec3 row1 = vec3(dot(jRow1, wm0), dot(jRow1, wm1), dot(jRow1, wm2));

  // EWA 0.28 px^2 low-pass stabilizer prevents sub-pixel spike/shimmer disappearance
  float covA = dot(row0, row0) + 0.28;
  float covB = dot(row0, row1);
  float covC = dot(row1, row1) + 0.28;

  float mid = 0.5 * (covA + covC);
  float det = covA * covC - covB * covB;
  float disc = sqrt(max(0.05, mid * mid - det));
  float lambda1 = max(0.35, mid + disc);
  float lambda2 = max(0.35, mid - disc);

  vec2 e1;
  if (abs(covB) > 1e-4) {
    vec2 cand = vec2(covB, lambda1 - covA);
    e1 = length(cand) > 1e-4 ? normalize(cand) : vec2(1.0, 0.0);
  } else {
    e1 = covA >= covC ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  }
  vec2 e2 = vec2(-e1.y, e1.x);

  // Clamp visible minor/major pixel radii so extreme >10^3 hedgehog spikes stay crisp anti-aliased needles
  float r1 = clamp(sqrt(lambda1), 1.35, 220.0);
  float r2 = clamp(sqrt(lambda2), 1.15, 220.0);
  if (uMode == 3 && isSpike) {
    r2 = min(r2, 1.65);
  }

  vec2 pxOffset = (aCorner.x * r1) * e1 + (aCorner.y * r2) * e2;
  vec4 clipCenter = projectionMatrix * tView4;
  vec2 ndcCenter = clipCenter.xy / clipCenter.w;
  vec2 ndcOffset = pxOffset * (2.0 / uViewport);

  gl_Position = vec4((ndcCenter + ndcOffset) * clipCenter.w, clipCenter.z, clipCenter.w);
  vLocal = aCorner.xy;
  vColor = col;
  vAlpha = primOpacity;
}
`;

const SPLAT_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uRasterCutoff;

varying vec2 vLocal;
varying vec3 vColor;
varying float vAlpha;
varying float vEllipseEdge;

void main() {
  float r2 = dot(vLocal, vLocal);
  if (r2 > 9.0) discard; // strictly outside +/- 3 sigma support

  float gaussian = exp(-0.5 * r2);
  float alpha = vAlpha * gaussian;

  // Tiny fragment raster cutoff only — per-primitive pruning already happened via aOpacity < uOpacityThreshold
  if (alpha < uRasterCutoff) discard;

  vec3 col = vColor;
  if (vEllipseEdge > 0.5) {
    // Highlight 2-sigma anisotropic covariance rim cleanly in ellipsoids mode
    float ring = smoothstep(3.1, 3.85, r2) * (1.0 - smoothstep(4.2, 5.1, r2));
    col = mix(col, vec3(0.45, 0.82, 1.0), ring * 0.72);
    alpha = max(alpha, ring * 0.65 * vAlpha);
  }

  // Linear premultiplied radiance; the shared studio pass applies ACES/sRGB once.
  gl_FragColor = vec4(max(col, vec3(0.0)) * alpha, alpha);
}
`;

export function createGaussianSplatMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: SPLAT_VERTEX_SHADER,
    fragmentShader: SPLAT_FRAGMENT_SHADER,
    uniforms: {
      uViewport: { value: new THREE.Vector2(1440, 900) },
      uFocal: { value: new THREE.Vector2(1000, 1000) },
      uTime: { value: 0 },
      uDensityScale: { value: 1.0 },
      uOpacityThreshold: { value: 0.005 },
      uShowHalo: { value: 0.0 },
      uSplatMix: { value: 1.0 },
      uMode: { value: 0 },
      uHighlight: { value: 0 },
      uShDegree: { value: 2 },
      uRasterCutoff: { value: 0.002 },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    premultipliedAlpha: true,
    toneMapped: false, // handled smoothly inside fragment shader before premultiply
  });
}

export function createSplatInstancedGeometry(maxInstances: number): {
  geometry: THREE.InstancedBufferGeometry;
  interleavedAttr: THREE.InstancedInterleavedBuffer;
  array: Float32Array;
} {
  const geometry = new THREE.InstancedBufferGeometry();

  // Base billboard quad covering [-3, +3] sigma locally
  const corners = new Float32Array([
    -3.0, -3.0, 0.0,
     3.0, -3.0, 0.0,
     3.0,  3.0, 0.0,
    -3.0,  3.0, 0.0,
  ]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('aCorner', new THREE.BufferAttribute(corners, 3));
  geometry.setAttribute('position', new THREE.BufferAttribute(corners, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  const sorterBuffer = new Float32Array(maxInstances * FLOATS_PER_SPLAT);
  const interleavedAttr = new THREE.InstancedInterleavedBuffer(sorterBuffer, FLOATS_PER_SPLAT, 1);
  interleavedAttr.setUsage(THREE.DynamicDrawUsage);

  geometry.setAttribute('aPos', new THREE.InterleavedBufferAttribute(interleavedAttr, 3, 0));
  geometry.setAttribute('aQuat', new THREE.InterleavedBufferAttribute(interleavedAttr, 4, 3));
  geometry.setAttribute('aScale', new THREE.InterleavedBufferAttribute(interleavedAttr, 3, 7));
  geometry.setAttribute('aColor', new THREE.InterleavedBufferAttribute(interleavedAttr, 3, 10));
  geometry.setAttribute('aOpacity', new THREE.InterleavedBufferAttribute(interleavedAttr, 1, 13));
  geometry.setAttribute('aFlags', new THREE.InterleavedBufferAttribute(interleavedAttr, 1, 14));
  geometry.setAttribute('aPhase', new THREE.InterleavedBufferAttribute(interleavedAttr, 1, 15));

  geometry.instanceCount = 0;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.25, 0), 3.6);

  return { geometry, interleavedAttr, array: sorterBuffer };
}
