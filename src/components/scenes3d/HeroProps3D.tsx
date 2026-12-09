import { SceneActivity } from './SceneActivity';
import { useSceneFrame as useFrame } from './SceneActivity';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { PerspectiveCamera, RenderTexture } from '@react-three/drei';
import * as THREE from 'three';
import { GaussianDish3D, DishVariant, SplatVisualMode } from './GaussianDish3D';
import { ModelAsset3D, NodeMap } from './ModelAsset3D';
import { dampFactor, usePresentationClock } from './PresentationTimeline';
import { StudioGPU3D } from './StudioGPU3D';
import { Inspectable3D } from './ModelInspection';
import { makeRestaurantScreen } from './RestaurantScreen';
import { LuxuryMenu3D } from './LuxuryMenu3D';

export const WorkstationGPU3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  accentColor?: string;
  oomWarning?: boolean;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  oomWarning = false,
}) => {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Inspectable3D asset="gpu"><StudioGPU3D warning={oomWarning} /></Inspectable3D>
    </group>
  );
};

export const MobileWebARPhone3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  dishVariant?: DishVariant;
  dishMode?: SplatVisualMode;
  shDegree?: 0 | 1 | 2 | 3;
  maxSplats?: number;
  showBeam?: boolean;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  dishVariant = 'pizza',
  dishMode = 'normal',
  shDegree = 2,
  maxSplats = 2200,
}) => {
  const screen = useMemo(() => makeRestaurantScreen(dishVariant), [dishVariant]);
  const [previewReady,setPreviewReady]=useState(false);
  const markPreviewReady=useCallback(()=>setPreviewReady(true),[]);
  const handlePhoneReady = useMemo(() => (nodes: NodeMap) => {
    nodes.screen?.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const previous = (object as THREE.Mesh).material as THREE.MeshStandardMaterial;
      const material = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .05, reflectivity: .9, roughness: .16, metalness: 0 });
      (object as THREE.Mesh).material = material;
      previous.dispose();
      material.map = screen;
      material.emissiveMap = screen;
      material.emissive.set('#ffffff');
      material.emissiveIntensity = 0.35;
      material.color.set('#ffffff');
      material.roughness = 0.22;
      material.envMapIntensity = 0.18;
      material.needsUpdate = true;
    });
  }, [screen]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Inspectable3D asset="phone">
        <ModelAsset3D modelKey="webar_smartphone" cloneMaterials prepareMaterials={handlePhoneReady} castShadow receiveShadow />
        {/* Render the live preview into the glass surface. It stays inside the
            screen at every inspection angle and never intersects the chassis. */}
        <mesh position={[0, 0.13, 0.064]}>
          <planeGeometry args={[0.91, 1.0]} />
          <meshBasicMaterial transparent toneMapped={false}>
            <RenderTexture attach="map" width={256} height={282} samples={0} frames={previewReady?1:Infinity} compute={() => false}>
              <PerspectiveCamera makeDefault manual aspect={0.91} fov={39} position={[0, 2.9, 3.9]} onUpdate={(c) => c.lookAt(0, 0.15, 0)} />
              <ambientLight intensity={1.8} />
              <directionalLight position={[3, 5, 4]} intensity={2.2} />
              <SceneActivity active={!previewReady}><GaussianDish3D variant={dishVariant} mode={dishMode} shDegree={shDegree}
                scale={1.15} rotationSpeed={0.075} maxSplats={maxSplats} showPlate inspectable={false} onSolidReady={markPreviewReady} /></SceneActivity>
            </RenderTexture>
          </meshBasicMaterial>
        </mesh>
      </Inspectable3D>
    </group>
  );
};

export const PrintedMenu3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Inspectable3D asset="menu"><LuxuryMenu3D /></Inspectable3D>
  </group>
);

export const BoxingRing3D: React.FC<{
  position?: [number, number, number];
  scale?: number;
}> = ({ position = [0, -1.65, 0], scale = 1 }) => (
  <group position={position} scale={scale}>
    <ModelAsset3D modelKey="boxing_ring" castShadow receiveShadow />
  </group>
);

function buildPanIndicatorsGroup(
  count: number,
  colorHex: string,
  panLocalY = -1.45
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.32,
  });
  const geo = new THREE.SphereGeometry(0.105, 18, 16);

  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    if (i === 0) {
      m.position.set(0, panLocalY, 0);
    } else {
      const ang = ((i - 1) / Math.max(count - 1, 1)) * Math.PI * 2;
      m.position.set(Math.cos(ang) * 0.24, panLocalY + 0.012, Math.sin(ang) * 0.24);
    }
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }

  g.userData.ownedGeo = geo;
  g.userData.ownedMat = mat;
  return g;
}

export const GoldenScale3D: React.FC<{
  tiltAngle?: number;
  leftBalls?: number;
  rightBalls?: number;
  position?: [number, number, number];
  scale?: number;
}> = ({
  tiltAngle = 0.04,
  leftBalls = 5,
  rightBalls = 5,
  position = [0, -1.78, 0],
  scale = 0.92,
}) => {
  const clockRef = usePresentationClock();
  const beamRef = useRef<THREE.Object3D | null>(null);
  const leftPanRef = useRef<THREE.Object3D | null>(null);
  const rightPanRef = useRef<THREE.Object3D | null>(null);
  const lastReplayGenRef = useRef<number>(clockRef.current.replayGen);
  const attachedRef = useRef<{ left: THREE.Group | null; right: THREE.Group | null }>({
    left: null,
    right: null,
  });

  const handleReady = useMemo(
    () => (nodes: NodeMap) => {
      beamRef.current = nodes.beam ?? null;
      leftPanRef.current = nodes.left_pan ?? null;
      rightPanRef.current = nodes.right_pan ?? null;

      // Clean previously attached pan spheres if rebuilt
      if (attachedRef.current.left && leftPanRef.current) {
        leftPanRef.current.remove(attachedRef.current.left);
      }
      if (attachedRef.current.right && rightPanRef.current) {
        rightPanRef.current.remove(attachedRef.current.right);
      }

      if (leftPanRef.current) {
        const lg = buildPanIndicatorsGroup(leftBalls, '#10B981', -1.45);
        leftPanRef.current.add(lg);
        attachedRef.current.left = lg;
      }
      if (rightPanRef.current) {
        const rg = buildPanIndicatorsGroup(rightBalls, '#F59E0B', -1.45);
        rightPanRef.current.add(rg);
        attachedRef.current.right = rg;
      }
    },
    [leftBalls, rightBalls]
  );

  useEffect(() => {
    return () => {
      const cleanupGroup = (parent: THREE.Object3D | null, grp: THREE.Group | null) => {
        if (!grp) return;
        parent?.remove(grp);
        (grp.userData.ownedGeo as THREE.BufferGeometry | undefined)?.dispose();
        (grp.userData.ownedMat as THREE.Material | undefined)?.dispose();
      };
      cleanupGroup(leftPanRef.current, attachedRef.current.left);
      cleanupGroup(rightPanRef.current, attachedRef.current.right);
      attachedRef.current = { left: null, right: null };
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = clockRef.current.isPlaying ? Math.min(rawDelta, 0.05) : 0;

    if (lastReplayGenRef.current !== clockRef.current.replayGen) {
      lastReplayGenRef.current = clockRef.current.replayGen;
      if (beamRef.current) beamRef.current.rotation.z = tiltAngle;
    }

    const t = clockRef.current.slideTime;
    const sway = clockRef.current.isPlaying ? Math.sin(t * 1.35) * 0.025 : 0;
    const targetZ = tiltAngle + sway;

    if (beamRef.current) {
      if (dt > 0) {
        beamRef.current.rotation.z = THREE.MathUtils.lerp(
          beamRef.current.rotation.z,
          targetZ,
          dampFactor(7.5, dt)
        );
      } else {
        // Still allow responsive tilt feedback when hovered/tapped while paused
        beamRef.current.rotation.z = THREE.MathUtils.lerp(
          beamRef.current.rotation.z,
          tiltAngle,
          dampFactor(10, Math.min(rawDelta, 0.05))
        );
      }

      const z = beamRef.current.rotation.z;
      // Keep hanging chains & pans strictly plumb relative to gravity
      if (leftPanRef.current) leftPanRef.current.rotation.z = -z;
      if (rightPanRef.current) rightPanRef.current.rotation.z = -z;
    }
  });

  return (
    <group position={position} scale={scale}>
      <ModelAsset3D
        modelKey="balance_scale"
        onReady={handleReady}
        castShadow
        receiveShadow
      />
    </group>
  );
};
