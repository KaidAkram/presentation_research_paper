import { useSceneFrame as useFrame } from './SceneActivity';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SPLAT_ASSETS } from '../../data/modelManifest';
import { ModelAsset3D, type NodeMap } from './ModelAsset3D';
import {
  BakedSplatDataset,
  createGaussianSplatMaterial,
  createSplatInstancedGeometry,
  loadBakedSplatDataset,
  SplatDepthSorter,
} from './GaussianSplatMaterial';
import { dampFactor, usePresentationClock } from './PresentationTimeline';
import { Inspectable3D } from './ModelInspection';
import { CovarianceCloud } from './VolumetricGaussian';

export type DishVariant = 'pizza' | 'pasta' | 'sandwich';
export type SplatVisualMode =
  | 'normal'
  | 'mesh'
  | 'sparse'
  | 'ellipsoids'
  | 'hedgehog'
  | 'ballooning'
  | 'pruning';

interface GaussianDish3DProps {
  variant?: DishVariant;
  mode?: SplatVisualMode;
  shDegree?: 0 | 1 | 2 | 3;
  opacityThreshold?: number;
  highlightPart?: 'all' | 'mu' | 'sigma' | 'alpha' | 'sh';
  scale?: number;
  rotationSpeed?: number;
  initialRotationY?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  /** Upper surface-splat budget for this instance (supports 5,500 hero or ~1,800 stage LOD). */
  maxSplats?: number;
  /** Keep the physical ceramic/wood plate solid beneath Gaussian splats (default true). */
  showPlate?: boolean;
  /** Optional smooth animated morph cycle (GLB Mesh -> Sparse SfM -> Full 3DGS Splats). */
  morphSequence?: boolean;
  /** Explicit override 0=splats, 1=GLB mesh */
  meshMixOverride?: number;
  inspectable?: boolean;
  hedgehogOverlay?: boolean;
  onSolidReady?: () => void;
  meshOpacityRef?: React.MutableRefObject<number>;
}

const MODE_INT: Record<SplatVisualMode, number> = {
  normal: 0,
  mesh: 0,
  sparse: 1,
  ellipsoids: 2,
  hedgehog: 3,
  ballooning: 4,
  pruning: 5,
};

const HIGHLIGHT_INT: Record<'all' | 'mu' | 'sigma' | 'alpha' | 'sh', number> = {
  all: 0,
  mu: 1,
  sigma: 2,
  alpha: 3,
  sh: 4,
};

export const GaussianDish3D: React.FC<GaussianDish3DProps> = ({
  hedgehogOverlay = false,
  onSolidReady,
  meshOpacityRef,
  variant = 'pizza',
  mode = 'normal',
  shDegree = 2,
  opacityThreshold = 0.005,
  highlightPart = 'all',
  scale = 1,
  rotationSpeed = 0.09,
  initialRotationY = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  maxSplats = 5500,
  showPlate = true,
  morphSequence = false,
  meshMixOverride,
  inspectable = true,
}) => {
  const spinRef = useRef<THREE.Group>(null);
  const splatMeshRef = useRef<THREE.Mesh>(null);
  const pickProxyRef = useRef<THREE.Mesh>(null);
  const clockRef = usePresentationClock();
  const lastReplayGenRef = useRef<number>(clockRef.current.replayGen);
  const { size } = useThree();

  const [dataset, setDataset] = useState<BakedSplatDataset | null>(null);
  const foodGroupRef = useRef<THREE.Object3D | null>(null);
  const plateGroupRef = useRef<THREE.Object3D | null>(null);
  const foodMatsRef = useRef<Array<{ mat: THREE.MeshStandardMaterial; baseTransparent: boolean; baseDepthWrite: boolean }>>([]);
  const meshMixRef = useRef<number>(meshMixOverride ?? (mode === 'mesh' || mode === 'normal' ? 1 : 0));

  // Temporary non-allocating math objects reused every frame
  const tmpInvMat = useMemo(() => new THREE.Matrix4(), []);
  const tmpCamLocal = useMemo(() => new THREE.Vector3(), []);
  const tmpCamFwdWorld = useMemo(() => new THREE.Vector3(), []);
  const tmpCamFwdLocal = useMemo(() => new THREE.Vector3(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpRotMat = useMemo(() => new THREE.Matrix4(), []);

  const needsSplats = !['normal','mesh'].includes(mode) || hedgehogOverlay || morphSequence || meshMixOverride===0;
  useEffect(() => {
    if(!needsSplats)return;
    let mounted = true;
    loadBakedSplatDataset(SPLAT_ASSETS[variant].url)
      .then((d) => {
        if (mounted) setDataset(d);
      })
      .catch((err) => {
        console.error('[GaussianDish3D] Failed to load splat dataset:', err);
      });
    return () => {
      mounted = false;
    };
  }, [variant,needsSplats]);

  const { geometry, interleavedAttr, material, sorter, activeIndices, activeMeta } = useMemo(() => {
    const cap = dataset ? dataset.totalCount : 1;
    const { geometry: geo, interleavedAttr: attr } = createSplatInstancedGeometry(cap);
    const mat = createGaussianSplatMaterial();
    const s = new SplatDepthSorter(cap);
    const indices = new Int32Array(cap);

    let surfaceActive = 0;
    let haloActive = 0;
    let totalActive = 0;
    if (dataset) {
      const targetSurf = Math.min(dataset.surfaceCount, Math.max(200, maxSplats));
      const stride = Math.max(1, dataset.surfaceCount / targetSurf);
      for (let k = 0; k < targetSurf; k++) {
        const idx = Math.min(dataset.surfaceCount - 1, Math.floor(k * stride));
        indices[totalActive++] = idx;
        surfaceActive++;
      }
      // Include halo primitives immediately after surface splats (controlled smoothly by uShowHalo uniform)
      for (let h = dataset.surfaceCount; h < dataset.totalCount; h++) {
        indices[totalActive++] = h;
        haloActive++;
      }
      geo.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(0, 0.25, 0),
        dataset.boundingSphereRadius
      );
    }

    return {
      geometry: geo,
      interleavedAttr: attr,
      material: mat,
      sorter: s,
      activeIndices: indices,
      activeMeta: { surfaceActive, haloActive, totalActive },
    };
  }, [dataset, maxSplats]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  const handleModelReady = useMemo(
    () => (nodes: NodeMap) => {
      const food = nodes.food_root ?? null;
      const plate = nodes.plate_root ?? null;
      foodGroupRef.current = food;
      plateGroupRef.current = plate;

      const list: Array<{ mat: THREE.MeshStandardMaterial; baseTransparent: boolean; baseDepthWrite: boolean }> = [];
      if (food) {
        food.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = (obj as THREE.Mesh).material;
            const mats = Array.isArray(m) ? m : [m];
            for (const item of mats) {
              if (item && (item as THREE.MeshStandardMaterial).isMaterial) {
                const std = item as THREE.MeshStandardMaterial;
                list.push({
                  mat: std,
                  baseTransparent: std.transparent,
                  baseDepthWrite: std.depthWrite,
                });
              }
            }
          }
        });
      }
      foodMatsRef.current = list;
      onSolidReady?.();
    },
    [onSolidReady]
  );

  useFrame(({ camera }, rawDelta) => {
    const dt = clockRef.current.isPlaying ? Math.min(rawDelta, 0.05) : 0;

    // Reset rotational alignment deterministically on Replay or slide transition
    if (lastReplayGenRef.current !== clockRef.current.replayGen) {
      lastReplayGenRef.current = clockRef.current.replayGen;
      if (spinRef.current) {
        spinRef.current.rotation.y = initialRotationY;
      }
      meshMixRef.current = mode === 'mesh' || mode === 'normal' ? 1 : 0;
    }

    if (spinRef.current) {
      spinRef.current.rotation.y += dt * rotationSpeed;
    }

    if (plateGroupRef.current) {
      plateGroupRef.current.visible = showPlate;
    }

    // Compute smooth GLB-Mesh vs Gaussian-Splat mix
    // The regular exhibit uses full surface detail. Sparse / covariance / failure
    // demonstrations deliberately retain their explanatory Gaussian rendering.
    let targetMeshMix = mode === 'mesh' || (mode === 'normal' && highlightPart === 'all') ? 1.0 : 0.0;
    if (typeof meshMixOverride === 'number') {
      targetMeshMix = THREE.MathUtils.clamp(meshMixOverride, 0, 1);
    } else if (morphSequence) {
      const cycle = clockRef.current.slideTime % 9.0;
      if (cycle < 2.2) targetMeshMix = 1.0; // Clean GLB Mesh
      else if (cycle < 4.5) targetMeshMix = 0.0; // Sparse/Splat
      else targetMeshMix = 0.0;
    }

    meshMixRef.current = THREE.MathUtils.lerp(
      meshMixRef.current,
      targetMeshMix,
      dt > 0 ? dampFactor(8, dt) : 1
    );
    const meshAlpha = meshMixRef.current;
    if (splatMeshRef.current) splatMeshRef.current.visible = meshAlpha < 0.999 && mode !== 'ellipsoids';

    // Update food_root GLB opacity/visibility cleanly without fighting depth buffer
    if (foodGroupRef.current) {
      foodGroupRef.current.visible = meshAlpha > 0.015;
      for (const entry of foodMatsRef.current) {
        const fading = meshAlpha < 0.99;
        entry.mat.transparent = meshOpacityRef ? true : fading ? true : entry.baseTransparent;
        entry.mat.opacity = meshAlpha * (meshOpacityRef?.current??1);
        entry.mat.depthWrite = fading ? meshAlpha > 0.65 : entry.baseDepthWrite;
      }
    }

    // Update splat material uniforms & view-space depth sort
    if (!dataset || !spinRef.current || meshAlpha >= 0.999) return;

    const u = material.uniforms;
    u.uViewport.value.set(Math.max(size.width, 1), Math.max(size.height, 1));
    const proj = camera.projectionMatrix.elements;
    u.uFocal.value.set(0.5 * size.width * proj[0], 0.5 * size.height * proj[5]);
    u.uTime.value = clockRef.current.slideTime;

    const surfRatio = dataset.surfaceCount / Math.max(1, activeMeta.surfaceActive);
    u.uDensityScale.value = Math.min(1.65, Math.sqrt(surfRatio));
    u.uOpacityThreshold.value =
      mode === 'pruning' || mode === 'normal' ? opacityThreshold : 0.0;
    u.uShowHalo.value = mode === 'pruning' ? 1.0 : 0.0;

    // Crossfade curve: avoid brief blackness or over-alpha mid-transition
    const splatMix = 1.0 - Math.pow(meshAlpha, 1.35);
    u.uSplatMix.value = splatMix;

    const effMode = morphSequence && clockRef.current.slideTime % 9.0 >= 2.2 && clockRef.current.slideTime % 9.0 < 4.4
      ? 'sparse'
      : mode;
    u.uMode.value = MODE_INT[effMode];
    u.uHighlight.value = HIGHLIGHT_INT[highlightPart];
    u.uShDegree.value = shDegree;

    // Transform camera into splat group's local space for back-to-front depth sort
    spinRef.current.updateWorldMatrix(true, false);
    tmpInvMat.copy(spinRef.current.matrixWorld).invert();
    tmpCamLocal.copy(camera.position).applyMatrix4(tmpInvMat);
    camera.getWorldDirection(tmpCamFwdWorld);
    tmpQuat.setFromRotationMatrix(tmpRotMat.extractRotation(tmpInvMat));
    tmpCamFwdLocal.copy(tmpCamFwdWorld).applyQuaternion(tmpQuat).normalize();

    const includeHalo = mode === 'pruning';
    const activeCount = includeHalo ? activeMeta.totalActive : activeMeta.surfaceActive;
    const modeKey = `${variant}-${activeCount}-${effMode}`;

    const resorted = sorter.sortIfNeeded(
      dataset.data,
      activeIndices,
      activeCount,
      tmpCamLocal,
      tmpCamFwdLocal,
      modeKey,
      geometry.instanceCount !== activeCount
    );

    if (resorted) {
      (interleavedAttr.array as Float32Array).set(
        sorter.getBuffer().subarray(0, activeCount * dataset.floatsPerSplat)
      );
      interleavedAttr.needsUpdate = true;
      geometry.instanceCount = activeCount;
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Inspectable3D asset={variant} enabled={inspectable}>
      <group ref={spinRef} rotation={[0, initialRotationY, 0]}>
        <ModelAsset3D modelKey={`dish_${variant}`} cloneMaterials onReady={handleModelReady} />
        {hedgehogOverlay && dataset && <HedgehogNeedles dataset={dataset} />}
        {dataset && (
          <mesh
            ref={splatMeshRef}
            name="gaussian-raster-preview"
            userData={{ pickable: false }}
            raycast={() => { /* GPU-only billboard positions have no valid CPU triangle hit area. */ }}
            geometry={geometry}
            material={material}
            frustumCulled={false}
            renderOrder={4}
          />
        )}
        <mesh ref={pickProxyRef} visible={false} name={`bounded-${variant}-splat-picker`}
          userData={{ pickProxy: true }}
          position={[0, variant === 'sandwich' ? .7 : variant === 'pasta' ? .32 : .15, 0]}
          raycast={(raycaster, hits) => {
            if (meshMixRef.current < .99 && pickProxyRef.current) THREE.Mesh.prototype.raycast.call(pickProxyRef.current, raycaster, hits);
          }}>
          <boxGeometry args={[1.95, variant === 'sandwich' ? 1.4 : variant === 'pasta' ? .64 : .3, 1.95]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </group>
      {dataset && mode === 'ellipsoids' && <CovarianceCloud dataset={dataset} parameter={highlightPart} />}
      </Inspectable3D>
    </group>
  );
};

function HedgehogNeedles({dataset}:{dataset:BakedSplatDataset}) {
  const mesh=useRef<THREE.InstancedMesh>(null);
  const clock=usePresentationClock();
  const scratch=useMemo(()=>new THREE.Object3D(),[]);
  const direction=useMemo(()=>new THREE.Vector3(),[]);
  useFrame(()=>{
    if(!mesh.current)return;
    const amount=THREE.MathUtils.smoothstep(clock.current.slideTime,2,8);
    for(let i=0;i<180;i++){
      const n=Math.floor(i*dataset.surfaceCount/180)*16,d=dataset.data;
      direction.set(d[n]*.3,.55+Math.abs(d[n+1]),d[n+2]*.3).normalize();
      const length=amount*(.16+.4*(.5+.5*Math.sin(i*13.7)));
      scratch.position.set(d[n],d[n+1],d[n+2]).addScaledVector(direction,length*.5);
      scratch.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP,direction);
      scratch.scale.set(.0024,length,.0024);scratch.updateMatrix();mesh.current.setMatrixAt(i,scratch.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,180]} name="hedgehog-overfitting-needles">
    <coneGeometry args={[1,1,5]} /><meshStandardMaterial color="#b65d3a" metalness={.25} roughness={.35} />
  </instancedMesh>;
}
