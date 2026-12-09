import { Line } from './StableLine';
import { useSceneFrame as useFrame } from './SceneActivity';
import { DeploymentReticle3D } from './MasterScenes3D';
import React, { useEffect, useMemo, useRef } from 'react';

import { RoundedBox, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { GaussianDish3D } from './GaussianDish3D';
import { MobileWebARPhone3D, WorkstationGPU3D } from './HeroProps3D';
import { ModelAsset3D, NodeMap } from './ModelAsset3D';
import { dampFactor, usePresentationClock } from './PresentationTimeline';
import { randomSource } from './StudioMaterials';

export const EllipsoidProjectionCone3D: React.FC<{
  position?: [number, number, number];
}> = ({ position = [2.1, -0.05, 0] }) => {
  const clockRef = usePresentationClock();
  const ellipsoidRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const projectedRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const t = clockRef.current.slideTime;
    if (ellipsoidRef.current && wireRef.current) {
      const ry = t * 0.55;
      const rz = Math.sin(t * 0.8) * 0.32;
      ellipsoidRef.current.rotation.set(0.15, ry, rz);
      wireRef.current.rotation.set(0.15, ry, rz);
    }
    if (projectedRef.current) {
      projectedRef.current.rotation.z = Math.sin(t * 0.8) * 0.28;
      const s = 1 + Math.sin(t * 1.1) * 0.07;
      projectedRef.current.scale.set(1.28 * s, 0.72 / s, 1);
    }
  });

  return (
    <group position={position}>
      {/* Camera Focal Point Vertex */}
      <mesh position={[0, -1.65, 0]} castShadow>
        <sphereGeometry args={[0.085, 18, 18]} />
        <meshStandardMaterial color="#0F172A" emissive="#2563EB" emissiveIntensity={1.2} roughness={0.25} />
      </mesh>

      {/* Perspective Projection Frustum Cone */}
      <mesh position={[0, 0.05, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.55, 3.4, 36, 1, true]} />
        <meshBasicMaterial
          color="#0284C7"
          transparent
          opacity={0.11}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* 3D Anisotropic Covariance Ellipsoid (R S S^T R^T) */}
      <group position={[0, -0.32, 0]}>
        <mesh ref={ellipsoidRef} scale={[0.88, 0.44, 0.62]} castShadow>
          <sphereGeometry args={[0.72, 28, 22]} />
          <meshStandardMaterial
            color="#4F46E5"
            emissive="#312E81"
            emissiveIntensity={0.35}
            roughness={0.24}
            metalness={0.22}
            transparent
            opacity={0.86}
          />
        </mesh>
        <mesh ref={wireRef} scale={[0.9, 0.45, 0.635]}>
          <sphereGeometry args={[0.72, 16, 12]} />
          <meshBasicMaterial color="#A5B4FC" wireframe transparent opacity={0.42} />
        </mesh>
      </group>

      {/* Projected Screen Image Plane & 2D Footprint */}
      <group position={[0, 1.38, 0]} rotation={[Math.PI / 2 - 0.2, 0, 0]}>
        <mesh receiveShadow>
          <planeGeometry args={[3.2, 2.15]} />
          <meshStandardMaterial
            color="#FFFFFF"
            roughness={0.5}
            transparent
            opacity={0.82}
            side={THREE.DoubleSide}
          />
        </mesh>
        <Line
          points={[
            [-1.6, -1.075, 0.01],
            [1.6, -1.075, 0.01],
            [1.6, 1.075, 0.01],
            [-1.6, 1.075, 0.01],
            [-1.6, -1.075, 0.01],
          ]}
          color="#0F172A"
          lineWidth={2}
        />
        <mesh ref={projectedRef} position={[0, 0, 0.02]}>
          <circleGeometry args={[0.68, 42]} />
          <meshBasicMaterial color="#06B6D4" transparent opacity={0.62} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

export const AlphaCompositingRay3D: React.FC<{
  position?: [number, number, number];
  activeStep?: 1 | 2 | 3;
}> = ({ position = [2.1, -0.05, 0], activeStep = 2 }) => {
  const clockRef = usePresentationClock();
  const splatsRef = useRef<THREE.Group>(null);
  const rayDotRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const t = clockRef.current.slideTime;
    if (splatsRef.current) {
      splatsRef.current.rotation.y = Math.sin(t * 0.45) * 0.22;
    }
    if (rayDotRef.current) {
      rayDotRef.current.position.z = -1.6 + ((t * 1.1) % 3.2);
    }
  });

  const layers = [
    { z: -0.9, pos: [-0.24, 0.14] as [number, number], color: '#EA580C', scale: [0.82, 0.54] as [number, number] },
    { z: -0.35, pos: [0.22, -0.08] as [number, number], color: '#F59E0B', scale: [0.76, 0.6] as [number, number] },
    { z: 0.2, pos: [-0.08, -0.2] as [number, number], color: '#EF4444', scale: [0.88, 0.48] as [number, number] },
    { z: 0.75, pos: [0.26, 0.24] as [number, number], color: '#22C55E', scale: [0.64, 0.5] as [number, number] },
  ];

  return (
    <group position={position}>
      <Line
        points={[
          [0, 0, -1.7],
          [0, 0, 1.7],
        ]}
        color={activeStep === 1 ? '#2563EB' : '#0F172A'}
        lineWidth={2.5}
      />
      <mesh ref={rayDotRef} position={[0, 0, 0]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color="#2563EB" emissive="#3B82F6" emissiveIntensity={1.6} />
      </mesh>

      <group ref={splatsRef}>
        {layers.map((l, idx) => (
          <group key={idx} position={[l.pos[0], l.pos[1], l.z]}>
            <mesh scale={[l.scale[0], l.scale[1], 1]}>
              <circleGeometry args={[0.68, 36]} />
              <meshBasicMaterial
                color={l.color}
                transparent
                opacity={activeStep === 2 ? 0.64 : activeStep === 1 ? 0.52 : 0.36}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh scale={[l.scale[0], l.scale[1], 1]}>
              <ringGeometry args={[0.66, 0.7, 36]} />
              <meshBasicMaterial color="#0F172A" side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}

        {/* 16x16 Screen Tile Pixel Target */}
        <group position={[0, 0, 1.32]}>
          <gridHelper args={[2.3, 8, '#334155', '#94A3B8']} rotation={[Math.PI / 2, 0, 0]} />
          <mesh>
            <boxGeometry args={[0.3, 0.3, 0.04]} />
            <meshStandardMaterial
              color={activeStep === 3 ? '#EF4444' : '#F97316'}
              emissive={activeStep === 3 ? '#EF4444' : '#EA580C'}
              emissiveIntensity={0.5}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const PipelineTrack3D: React.FC<{
  activeStage: number;
}> = ({ activeStage }) => {
  const clockRef = usePresentationClock();
  const groupRef = useRef<THREE.Group>(null);
  const focusTarget = useMemo(() => new THREE.Object3D(), []);
  const stages = [
    { label: 'Capture', color: '#38BDF8', x: -4.7 },
    { label: 'Preprocess', color: '#60A5FA', x: -2.82 },
    { label: 'GLOMAP', color: '#818CF8', x: -0.94 },
    { label: '3DGS 8GB', color: '#34D399', x: 0.94 },
    { label: 'Compress', color: '#FBBF24', x: 2.82 },
    { label: 'WebAR', color: '#F472B6', x: 4.7 },
  ];

  useFrame((_, rawDelta) => {
    focusTarget.position.set(stages[activeStage].x, -.1, 0);
    if (groupRef.current) {
      const targetX = 0;
      const dt = clockRef.current.isPlaying ? Math.min(rawDelta, 0.05) : Math.min(rawDelta, 0.05);
      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x,
        targetX,
        dampFactor(7.0, dt)
      );
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.78, 0]}>
      <primitive object={focusTarget} />
      <spotLight position={[stages[activeStage].x, 3, 1]} target={focusTarget} intensity={5} distance={5} angle={.42} penumbra={1} color="#b8d5ff" />
      {/* Sleek Stainless Connecting Conveyor Rail */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 10.6, 16]} />
        <meshStandardMaterial color="#3B82F6" emissive="#2563EB" emissiveIntensity={0.5} metalness={0.6} roughness={0.3} />
      </mesh>

      {stages.map((st, idx) => {
        const isActive = idx === activeStage;
        return (
          <group
            key={st.label}
            position={[st.x, isActive ? 0.16 : 0, isActive ? 0.45 : 0]}
            scale={isActive ? 1.08 : 0.92}
          >
            <RoundedBox args={[1.25, 0.22, 1.25]} radius={0.07} position={[0, -0.45, 0]} castShadow receiveShadow>
              <meshStandardMaterial
                color={isActive ? '#3c4758' : '#252e3d'}
                metalness={0.32}
                roughness={0.48}
              />
            </RoundedBox>
            <RoundedBox args={[0.72, 0.013, 0.014]} radius={0.005} position={[0, -0.43, 0.632]}>
              <meshStandardMaterial color={st.color} emissive={st.color} emissiveIntensity={isActive ? 0.65 : 0.08} roughness={0.35} />
            </RoundedBox>

            {idx === 0 && (
              <ModelAsset3D
                modelKey="camera_mini"
                position={[0, -0.32, 0]}
                rotation={[0, -0.35, 0]}
                scale={1.6}
              />
            )}

            {idx === 1 && (
              <ModelAsset3D
                modelKey="turntable_studio_rig"
                position={[0, -0.33, 0]}
                rotation={[0, 0.4, 0]}
                scale={0.32}
              />
            )}

            {idx === 2 && (
              <GaussianDish3D
                variant="sandwich"
                mode="sparse"
                position={[0, -0.26, 0]}
                scale={0.42}
                maxSplats={1100}
              />
            )}

            {idx === 3 && (
              <WorkstationGPU3D
                position={[0, 0.02, 0]}
                rotation={[0.08, 0.25, 0]}
                scale={0.42}
              />
            )}

            {idx === 4 && (
              <GaussianDish3D
                variant="sandwich"
                mode="pruning"
                shDegree={2}
                opacityThreshold={0.012}
                position={[0, -0.26, 0]}
                scale={0.42}
                maxSplats={1100}
              />
            )}

            {idx === 5 && (
              <group><DeploymentReticle3D /><MobileWebARPhone3D
                position={[0, 0.15, 0]}
                rotation={[0.05, -0.35, 0]}
                scale={0.42}
                dishVariant="sandwich"
                maxSplats={1000}
                showBeam={false}
              /></group>
            )}
          </group>
        );
      })}
    </group>
  );
};

export const Turntable300Ring3D: React.FC<{
  position?: [number, number, number];
  scale?: number;
  continuous?:boolean;
  meshOpacityRef?:React.MutableRefObject<number>;
  orbitOpacityRef?:React.MutableRefObject<number>;
}> = ({ position = [-2.15, -0.62, 0], scale = 0.86, continuous=false,meshOpacityRef,orbitOpacityRef }) => {
  const clockRef = usePresentationClock();
  const platterRef = useRef<THREE.Object3D | null>(null);
  const camRingRef = useRef<THREE.Group>(null);
  const pointsRef=useRef<THREE.Points>(null);
  const orbitMaterials=useRef<Array<{material:THREE.Material;base:number}>>([]);
  const {active:assetsLoading}=useProgress();
  useEffect(()=>{
    if(!orbitOpacityRef)return;
    const timer=window.setTimeout(()=>{
      const materials=new Set<THREE.Material>();
      camRingRef.current?.traverse(object=>{const m=(object as THREE.Mesh).material;for(const material of !m?[]:Array.isArray(m)?m:[m])materials.add(material);});
      orbitMaterials.current=[...materials].map(material=>{
        if(material.userData.orbitBaseOpacity===undefined)material.userData.orbitBaseOpacity=material.userData.pipelineBaseOpacity??material.opacity;
        return {material,base:material.userData.orbitBaseOpacity as number};
      });
    },0);return()=>window.clearTimeout(timer);
  },[assetsLoading,orbitOpacityRef]);
  const lastReplayGenRef = useRef<number>(clockRef.current.replayGen);

  const sparseCapture = useMemo(() => {
    const random = randomSource(82), p = new Float32Array(360 * 3);
    for(let i=0;i<360;i++){const a=random()*Math.PI*2,r=Math.sqrt(random())*.7;p[i*3]=Math.cos(a)*r;p[i*3+1]=.35+random()*.65;p[i*3+2]=Math.sin(a)*r;}
    return p;
  },[]);

  // 8 illustrative pose cameras circling the turntable (document-accurate: illustrates orbital sampling, NOT claiming 8 == 300 frames)
  const sampleCameras = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const ang = (i / 8) * Math.PI * 2;
        const r = 1.95;
        const x = Math.cos(ang) * r;
        const z = Math.sin(ang) * r;
        const y = 0.92 + Math.sin(ang * 2) * 0.14;
        const yaw = Math.atan2(-x, -z);
        return { ang, x, y, z, yaw };
      }),
    []
  );

  const handleRigReady = useMemo(
    () => (nodes: NodeMap) => {
      platterRef.current = nodes.platter ?? null;
    },
    []
  );

  useFrame(() => {
    if (lastReplayGenRef.current !== clockRef.current.replayGen) {
      lastReplayGenRef.current = clockRef.current.replayGen;
      if (platterRef.current) platterRef.current.rotation.y = 0;
      if (camRingRef.current) camRingRef.current.rotation.y = 0;
    }

    const t = continuous?clockRef.current.totalTime:clockRef.current.slideTime;
    // Rotate turntable platter around Y per documented node contract
    if (platterRef.current) {
      platterRef.current.rotation.y = t * 0.45;
    }
    if (camRingRef.current) {
      camRingRef.current.rotation.y = -t * 0.12;
      if(orbitOpacityRef)camRingRef.current.visible=orbitOpacityRef.current>.001;
    }
    if(orbitOpacityRef){
      for(const {material,base} of orbitMaterials.current)material.opacity=base*orbitOpacityRef.current*(meshOpacityRef?.current??1);
      if(pointsRef.current){pointsRef.current.visible=orbitOpacityRef.current>.001;(pointsRef.current.material as THREE.PointsMaterial).opacity=.6*orbitOpacityRef.current*(meshOpacityRef?.current??1);}
    }
  });

  return (
    <group position={position} scale={scale}>
      <ModelAsset3D
        modelKey="turntable_studio_rig"
        cloneMaterials={!!meshOpacityRef}
        onReady={handleRigReady}
        castShadow
        receiveShadow
      />
      <mesh position={[0,.235,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[1.12,.009,8,128]} /><meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={.65} roughness={.3} /></mesh>
      <points ref={pointsRef}><bufferGeometry><bufferAttribute attach="attributes-position" array={sparseCapture} count={360} itemSize={3} /></bufferGeometry><pointsMaterial color="#739fc7" size={.009} sizeAttenuation transparent opacity={.6} depthWrite={false} /></points>

      {/* Dish seated accurately on brushed platter top (platter y=0.22 + 0.062 = 0.282) */}
      <GaussianDish3D
        variant="sandwich"
        mode="mesh"
        scale={0.78}
        rotationSpeed={continuous?0:0.45}
        meshOpacityRef={meshOpacityRef}
        position={[0, 0.282, 0]}
      />

      {/* Illustrative Orbital Camera Poses */}
      <group ref={camRingRef}>
        {sampleCameras.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} rotation={[0, c.yaw, 0]}>
            <group rotation={[0.28, 0, 0]}>
              <ModelAsset3D modelKey="camera_mini" cloneMaterials={!!meshOpacityRef} scale={0.75} castShadow />
            </group>
            <Line
              points={[
                [0, 0.06, 0.12],
                [0, 0.42 - c.y, 1.85],
              ]}
              color="#38BDF8"
              transparent
              opacity={0.28}
              lineWidth={1}
            />
            <Line points={[[0,0,0],[-.18,-.13,.36],[.18,-.13,.36],[0,0,0],[-.18,.13,.36],[.18,.13,.36],[0,0,0],[-.18,-.13,.36],[-.18,.13,.36],[.18,.13,.36],[.18,-.13,.36]]} color="#3b82f6" lineWidth={.55} transparent opacity={.35} />
          </group>
        ))}
      </group>
    </group>
  );
};

export const VramTank3D: React.FC<{
  position?: [number, number, number];
  optimized?: boolean;
}> = ({ position = [-2.25, -1.36, 0], optimized = true }) => {
  const clockRef = usePresentationClock();
  const modBarRef = useRef<THREE.Mesh>(null);
  const maxBarH = 2.45; // 12.1 GB overflow height (stays clearly below slide header)
  const safeBarH = 1.11; // 5.5 GB (~1.11m vs 8.0 GB ceiling at 1.62m)
  const ceilingY = 1.62;
  const heightRef = useRef<number>(optimized ? safeBarH : maxBarH);

  useFrame((_, rawDelta) => {
    const targetH = optimized ? safeBarH : maxBarH;
    const dt = Math.min(rawDelta, 0.05);
    const step = clockRef.current.isPlaying ? dampFactor(8.5, dt) : dampFactor(12, dt);
    heightRef.current = THREE.MathUtils.lerp(heightRef.current, targetH, step);

    if (modBarRef.current) {
      modBarRef.current.scale.y = heightRef.current / maxBarH;
      modBarRef.current.position.y = heightRef.current * 0.5;
    }
  });

  return (
    <group position={position}>
      {/* 8 GB GPU Ceiling Laser Plane */}
      <mesh position={[0, ceilingY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.9, 1.75]} />
        <meshBasicMaterial
          color="#EF4444"
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <Line
        points={[
          [-1.95, ceilingY, 0.88],
          [1.95, ceilingY, 0.88],
        ]}
        color="#EF4444"
        lineWidth={2.5}
      />

      {/* Base Plinth */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[3.7, 0.12, 1.35]} />
        <meshStandardMaterial color="#1E293B" metalness={0.65} roughness={0.35} />
      </mesh>

      {/* Standard 3DGS Column (12.1 GB -> OOM overflows above 8 GB ceiling!) */}
      <group position={[-0.9, 0, 0]}>
        <mesh position={[0, maxBarH * 0.5, 0]} castShadow>
          <boxGeometry args={[0.84, maxBarH, 0.84]} />
          <meshStandardMaterial
            color="#F97316"
            emissive="#DC2626"
            emissiveIntensity={0.45}
            roughness={0.28}
            metalness={0.2}
          />
        </mesh>
        <mesh position={[0, ceilingY * 0.5, 0]}>
          <boxGeometry args={[0.92, ceilingY, 0.92]} />
          <meshBasicMaterial color="#FB923C" wireframe transparent opacity={0.34} />
        </mesh>
      </group>

      {/* Modified 3DGS Column (5.5 GB safe when uint8 ON / 12.1 GB OOM when OFF) */}
      <group position={[0.9, 0, 0]}>
        <mesh ref={modBarRef} position={[0, safeBarH * 0.5, 0]} castShadow>
          <boxGeometry args={[0.84, maxBarH, 0.84]} />
          <meshStandardMaterial
            color={optimized ? '#10B981' : '#EF4444'}
            emissive={optimized ? '#059669' : '#B91C1C'}
            emissiveIntensity={0.42}
            roughness={0.28}
            metalness={0.2}
          />
        </mesh>
        <mesh position={[0, ceilingY * 0.5, 0]}>
          <boxGeometry args={[0.92, ceilingY, 0.92]} />
          <meshBasicMaterial color="#34D399" wireframe transparent opacity={0.38} />
        </mesh>
      </group>
    </group>
  );
};

export const SphericalHarmonicsLobes3D: React.FC<{
  degree: 0 | 1 | 2 | 3;
  position?: [number, number, number];
}> = ({ degree, position = [0, 1.24, -0.25] }) => {
  const clockRef = usePresentationClock();
  const lobeRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const t = clockRef.current.slideTime;
    if (lobeRef.current) {
      lobeRef.current.rotation.y = t * 0.65;
      lobeRef.current.rotation.x = Math.sin(t * 0.45) * 0.16;
    }
  });

  const lobeCount = degree === 0 ? 1 : degree === 1 ? 3 : degree === 2 ? 6 : 10;

  return (
    <group ref={lobeRef} position={position} scale={0.72}>
      {Array.from({ length: lobeCount }, (_, i) => {
        const phi = (i / lobeCount) * Math.PI * 2;
        const tilt = i % 2 === 0 ? 0.58 : -0.58;
        return (
          <mesh
            key={i}
            rotation={[tilt, phi, 0]}
            position={[
              degree === 0 ? 0 : Math.cos(phi) * 0.4,
              degree === 0 ? 0 : Math.sin(i * 1.4) * 0.18,
              degree === 0 ? 0 : Math.sin(phi) * 0.4,
            ]}
            scale={degree === 0 ? [0.62, 0.62, 0.62] : [0.22, 0.58, 0.22]}
            castShadow
          >
            <sphereGeometry args={[0.68, 20, 16]} />
            <meshStandardMaterial
              color={
                degree === 2
                  ? '#10B981'
                  : degree === 3
                  ? '#6366F1'
                  : degree === 1
                  ? '#38BDF8'
                  : '#94A3B8'
              }
              emissive={degree === 2 ? '#059669' : '#312E81'}
              emissiveIntensity={0.32}
              roughness={0.22}
              metalness={0.28}
            />
          </mesh>
        );
      })}
    </group>
  );
};

export const ThreeDishTrophies3D: React.FC<{
  activeDish: number;
}> = ({ activeDish }) => {
  const clockRef = usePresentationClock();
  const slotRefs = useRef<Array<THREE.Group | null>>([null, null, null]);

  const dishes: Array<{ variant: 'pasta' | 'pizza' | 'sandwich'; x: number }> = [
    { variant: 'pasta', x: -2.25 },
    { variant: 'pizza', x: 0 },
    { variant: 'sandwich', x: 2.25 },
  ];

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const step = clockRef.current.isPlaying ? dampFactor(8, dt) : dampFactor(10, dt);
    for (let i = 0; i < 3; i++) {
      const grp = slotRefs.current[i];
      if (!grp) continue;
      const selected = activeDish === i;
      const targetY = selected ? 0.18 : 0.0;
      const targetZ = selected ? 0.35 : 0.0;
      const targetScale = selected ? .96 : .83;
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, step);
      grp.position.z = THREE.MathUtils.lerp(grp.position.z, targetZ, step);
      const nextS = THREE.MathUtils.lerp(grp.scale.x, targetScale, step);
      grp.scale.setScalar(nextS);
    }
  });

  return (
    <group position={[0, -0.05, 0]} rotation={[0.38, 0, 0]}>
      {dishes.map((d, idx) => {
        const selected = activeDish === idx;
        return (
          <group
            key={d.variant}
            ref={(el) => {
              slotRefs.current[idx] = el;
            }}
            position={[d.x, 0, 0]}
            scale={0.9}
          >
            {/* Dark Studio Plinth under Dish Base (top at y = 0.0) */}
            <mesh position={[0, -0.07, 0]} receiveShadow>
              <cylinderGeometry args={[1.05, 1.12, 0.14, 48]} />
              <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.32} />
            </mesh>
            <mesh position={[0, -0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.04, 0.025, 12, 48]} />
              <meshStandardMaterial
                color={selected ? '#38BDF8' : '#334155'}
                emissive={selected ? '#0284C7' : '#000000'}
                emissiveIntensity={selected ? 1.3 : 0}
              />
            </mesh>
            <GaussianDish3D
              variant={d.variant}
              mode="normal"
              shDegree={2}
              scale={0.78}
              rotationSpeed={selected ? 0.12 : 0.06}
              maxSplats={1850}
              position={[0, 0, 0]}
            />
          </group>
        );
      })}
    </group>
  );
};
