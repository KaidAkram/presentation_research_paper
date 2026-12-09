import { publicAsset } from '../../publicAsset';
import React, { Component, ErrorInfo, ReactNode, Suspense, useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  getModelsForSlide,
  MODEL_ASSETS,
  ModelKey,
} from '../../data/modelManifest';
import { SLIDES } from '../../data/slides';
import { useSceneActive } from './SceneActivity';

export type NodeMap = Record<string, THREE.Object3D>;

const preloadedKeys = new Set<ModelKey>();
useGLTF.setDecoderPath(publicAsset('/decoders/draco/'));


/** Priority-preloads required assets for active + adjacent slides without eagerly decoding all 6 heavy page images. */
export function preloadSlideAssets(slideIndex: number): void {
  const indices = [slideIndex];
  for (const idx of indices) {
    const slide = SLIDES[idx];
    for (const key of getModelsForSlide(slide.id)) {
      // The animated GPU is assembled directly in Three.js.
      if (key === 'rtx_gpu') continue;
      // Never eagerly preload heavy full paper pages unless active or Slide 12->13 adjacent
      const spec = MODEL_ASSETS[key];
      if (spec.pagedPaperTexture && idx !== slideIndex && slide.id !== 13) continue;
      if (!preloadedKeys.has(key)) {
        preloadedKeys.add(key);
        useGLTF.preload(spec.url);
      }
    }
  }
}

export class AssetErrorBoundary extends Component<
  { fallback?: ReactNode; assetLabel?: string; children: ReactNode },
  { error: Error | null }
> {
  constructor(props: { fallback?: ReactNode; assetLabel?: string; children: ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(
      `[ModelAsset3D] Failed loading "${this.props.assetLabel || 'asset'}":`,
      error,
      info.componentStack
    );
  }

  render() {
    if (this.state.error) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

interface ModelAsset3DProps {
  modelKey: ModelKey;
  /** Clone individual materials so per-instance mutations (opacity/SH/dither) never affect shared loader cache */
  cloneMaterials?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  onReady?: (nodes: NodeMap, root: THREE.Object3D) => void;
  /** Pure material preparation before the model's first draw. */
  prepareMaterials?: (nodes: NodeMap, root: THREE.Object3D) => void;
  fallback?: ReactNode;
  children?: ReactNode;
}

const LoadedModelInner: React.FC<ModelAsset3DProps> = ({
  modelKey,
  cloneMaterials = false,
  castShadow = true,
  receiveShadow = true,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onReady,
  prepareMaterials,
  children,
}) => {
  const spec = MODEL_ASSETS[modelKey];
  const gltf = useGLTF(spec.url);
  const active=useSceneActive();
  const gl = useThree((s)=>s.gl);
  const ownedMaterialsRef = useRef<THREE.Material[]>([]);

  const { instance, nodesMap } = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene);
    const map: NodeMap = {};
    const clonedMats: THREE.Material[] = [];

    cloned.traverse((obj) => {
      if (obj.name) {
        map[obj.name] = obj;
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        if (modelKey.startsWith('dish_')) {
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const material of materials) {
            const map = (material as THREE.MeshStandardMaterial).map;
            if (map) map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
          }
        }
        if (spec.pagedPaperTexture) {
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const material of materials) {
            if (!(material instanceof THREE.MeshStandardMaterial) || !material.map) continue;
            material.map.anisotropy = gl.capabilities.getMaxAnisotropy();
            material.map.needsUpdate = true;
            if (!material.name.endsWith('_face')) continue;
            material.roughness = 0.85;
            material.envMapIntensity = 0.15;
            // Preserve subpixel ink contrast when an entire IEEE page fits on screen.
            // Limit compensation to minified neutral ink so photographs retain their color.
            material.onBeforeCompile = (shader) => {
              shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
                #include <map_fragment>
                float chroma = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))
                             - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
                float reduction = max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * ${material.map!.image.width.toFixed(1)};
                float ink = (1.0 - smoothstep(0.015, 0.12, chroma)) * smoothstep(1.0, 3.5, reduction);
                diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.0 + 3.5 * ink));
              `);
            };
            material.customProgramCacheKey = () => 'printed-ink-' + material.map!.image.width;
          }
        }
        if (cloneMaterials) {
          if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((m) => {
              const cm = m.clone();
              clonedMats.push(cm);
              return cm;
            });
          } else if (mesh.material) {
            const cm = mesh.material.clone();
            clonedMats.push(cm);
            mesh.material = cm;
          }
        }
      }
    });

    for (const req of spec.requiredNodes) {
      if (!map[req]) {
        console.warn(`[ModelAsset3D] Expected node "${req}" not found in ${spec.url}`);
      }
    }

    prepareMaterials?.(map,cloned);
    return { instance: cloned, nodesMap: map, clonedMats };
  }, [gltf.scene, spec.url, spec.requiredNodes, spec.pagedPaperTexture, cloneMaterials, castShadow, receiveShadow,gl,prepareMaterials]);

  useEffect(() => {
    onReady?.(nodesMap, instance);
  }, [nodesMap,instance,onReady]);

  useEffect(()=>{
    instance.traverse(object=>{
      const mesh=object as THREE.Mesh;
      if(!mesh.isMesh)return;
      if(!mesh.userData.stageRaycast)mesh.userData.stageRaycast=mesh.raycast;
      mesh.raycast=active?mesh.userData.stageRaycast:()=>{};
    });
  },[instance,active]);

  useEffect(() => {
    const mats: THREE.Material[] = [];
    if (cloneMaterials) {
      instance.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = (obj as THREE.Mesh).material;
          if (Array.isArray(m)) mats.push(...m);
          else if (m) mats.push(m);
        }
      });
    }
    ownedMaterialsRef.current = mats;

    return () => {
      // ONLY dispose materials cloned for this instance — NEVER dispose loader-cached geometry or textures!
      for (const m of ownedMaterialsRef.current) {
        m.dispose();
      }
      ownedMaterialsRef.current = [];
    };
  }, [instance, cloneMaterials]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={instance} />
      {children}
    </group>
  );
};

export const ModelAsset3D: React.FC<ModelAsset3DProps> = (props) => {
  const spec = MODEL_ASSETS[props.modelKey];
  const fallbackNode = props.fallback ?? null;
  return (
    <AssetErrorBoundary assetLabel={spec.url} fallback={fallbackNode}>
      <Suspense fallback={fallbackNode}>
        <LoadedModelInner {...props} />
      </Suspense>
    </AssetErrorBoundary>
  );
};
