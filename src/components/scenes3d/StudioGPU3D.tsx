import { useSceneFrame as useFrame } from './SceneActivity';
import React, { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surfaceMap, surfaceRelief } from './StudioMaterials';
import { usePresentationClock } from './PresentationTimeline';

function roundedShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

function makeBlade() {
  const shape = new THREE.Shape();
  shape.moveTo(0.11, -0.055);
  shape.bezierCurveTo(0.24, -0.17, 0.35, -0.15, 0.442, -0.005);
  shape.quadraticCurveTo(0.44, 0.045, 0.405, 0.075);
  shape.bezierCurveTo(0.30, -0.012, 0.21, 0.045, 0.12, 0.055);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 10 });
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getY(i) * 0.32);
  g.computeVertexNormals();
  return g;
}

function makeRotor() {
  const blade = makeBlade(), parts = Array.from({length:11},(_,i)=>blade.clone().rotateZ(i*Math.PI*2/11));
  const rotor = mergeGeometries(parts)!; blade.dispose(); parts.forEach(p=>p.dispose()); return rotor;
}

function GoldContacts() {
  const ref=useRef<THREE.InstancedMesh>(null);
  useEffect(()=>{const m=new THREE.Matrix4();for(let i=0;i<32;i++){m.makeTranslation(-1.02+i*.044,-.646,-.161);ref.current!.setMatrixAt(i,m);}ref.current!.instanceMatrix.needsUpdate=true;ref.current!.computeBoundingSphere();},[]);
  return <instancedMesh ref={ref} args={[undefined,undefined,32]}><boxGeometry args={[.028,.085,.008]} /><meshStandardMaterial color="#b79a56" metalness={.86} roughness={.34} /></instancedMesh>;
}

function FinStack() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < 72; i++) {
      m.makeTranslation(-1.3 + i * 2.6 / 71, 0, -0.075);
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, 72]} castShadow receiveShadow>
    <boxGeometry args={[0.009, 0.96, 0.22]} />
    <meshStandardMaterial color="#858b94" metalness={0.88} roughness={0.36} />
  </instancedMesh>;
}

function AxialFan({ x, blade, warning }: { x: number; blade: THREE.BufferGeometry; warning: boolean }) {
  const rotor = useRef<THREE.Group>(null);
  const clock = usePresentationClock();
  useFrame(() => {
    if (rotor.current) rotor.current.rotation.z = -clock.current.slideTime * (warning ? 3.1 : 1.2) - .07 * Math.sin(clock.current.slideTime*1.8);
  });
  return <group position={[x, 0, 0.13]}>
    <mesh><torusGeometry args={[0.469, 0.017, 10, 80]} /><meshStandardMaterial color="#8c939d" metalness={0.9} roughness={0.28} /></mesh>
    <mesh position={[0, 0, -0.015]}><torusGeometry args={[0.449, 0.014, 8, 80]} /><meshStandardMaterial color="#171c22" roughness={0.4} metalness={0.35} /></mesh>
    <group ref={rotor}>
      <mesh geometry={blade} castShadow><meshStandardMaterial color="#30353c" metalness={0.25} roughness={0.42} /></mesh>
      <mesh position={[0, 0, 0.032]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.137, 0.148, 0.058, 64]} /><meshStandardMaterial color="#626975" metalness={0.88} roughness={0.3} /></mesh>
      <mesh position={[0, 0, 0.064]}><circleGeometry args={[0.112, 64]} /><meshStandardMaterial color="#1c232b" metalness={0.5} roughness={0.33} /></mesh>
      <mesh position={[0, 0, 0.066]} rotation={[0, 0, Math.PI / 4]}><planeGeometry args={[0.046, 0.046]} /><meshStandardMaterial color="#b2bac6" metalness={0.65} roughness={0.3} /></mesh>
    </group>
  </group>;
}

function buildGpuResources(){
    const s = roundedShape(2.86, 1.22, 0.085);
    for (const x of [-0.68, 0.68]) {
      const hole = new THREE.Path(); hole.absarc(x, 0, 0.463, 0, Math.PI * 2, true); s.holes.push(hole);
    }
    const fascia = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 48 });
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1d222b'; ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = '#b8c0cb'; ctx.font = '500 42px Inter, sans-serif'; ctx.fillText('GEFORCE RTX', 42, 76);
    ctx.fillStyle = '#697584'; ctx.font = '24px Inter, sans-serif'; ctx.fillText('CUDA  /  RESEARCH', 635, 75);
    const label = new THREE.CanvasTexture(canvas); label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = 8;
    return { fascia, blade: makeRotor(), label };

}
let sharedGpuResources:ReturnType<typeof buildGpuResources>|undefined;
function getSharedGpuResources(){return sharedGpuResources ??= buildGpuResources();}

/** A closed, beveled shroud with real fan apertures, rather than a wire-like frame. */
export function StudioGPU3D({ warning = false }: { warning?: boolean }) {
  const { fascia, blade, label } = useMemo(getSharedGpuResources, []);
  return <group>
    <mesh name="gpu-status-led" position={[1.29,.54,.17]}><sphereGeometry args={[.015,12,8]} /><meshStandardMaterial color={warning?'#ef4444':'#10b981'} emissive={warning?'#ef4444':'#10b981'} emissiveIntensity={3} roughness={.3} /></mesh>
    <RoundedBox args={[2.77, 1.1, 0.04]} radius={0.035} position={[0, 0, -0.225]} castShadow><meshStandardMaterial color="#626b77" metalness={0.86} roughness={0.34} /></RoundedBox>
    <FinStack />
    {[-0.31, -0.1, 0.1, 0.31].map((y) => <mesh key={y} position={[0, y, -0.025]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.024, 0.024, 2.6, 12]} /><meshStandardMaterial color="#B87333" metalness={0.9} roughness={0.2} /></mesh>)}
    <mesh geometry={fascia} position={[0, 0, 0]} castShadow receiveShadow><meshStandardMaterial color="#58616d" metalness={0.85} roughness={0.28} normalMap={surfaceRelief('metal').normalMap} normalScale={new THREE.Vector2(.1,.1)} /></mesh>
    <AxialFan x={-0.68} blade={blade} warning={warning} /><AxialFan x={0.68} blade={blade} warning={warning} />
    {/* Inset diagonal milled details and fastener heads. */}
    {[-1, 1].map((side) => <group key={side}>
      <RoundedBox args={[0.17, 0.81, 0.018]} radius={0.014} rotation={[0, 0, side * -0.27]} position={[side * 1.275, 0, 0.156]}><meshStandardMaterial color="#242b35" metalness={0.64} roughness={0.4} /></RoundedBox>
      {[-0.51, 0.51].map((y) => <group key={y} position={[side * 1.32, y, 0.157]}><mesh><circleGeometry args={[0.024, 16]} /><meshStandardMaterial color="#141a21" metalness={0.7} roughness={0.38} /></mesh><mesh position={[0, 0, 0.001]}><planeGeometry args={[0.028, 0.004]} /><meshStandardMaterial color="#767e89" /></mesh></group>)}
    </group>)}
    <RoundedBox args={[0.13, 1.05, 0.02]} radius={0.02} position={[0, 0, 0.156]}><meshStandardMaterial color="#8c939c" metalness={0.92} roughness={0.25} /></RoundedBox>
    <mesh position={[0, 0.626, -0.02]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.2, 0.19]} /><meshStandardMaterial map={label} metalness={0.4} roughness={0.44} /></mesh>
    <RoundedBox args={[1.74, 0.018, 0.023]} radius={0.007} position={[0.04, 0.583, 0.145]}><meshStandardMaterial color={warning ? '#d75036' : '#abc5ce'} emissive={warning ? '#f44724' : '#7baab7'} emissiveIntensity={warning ? 0.8 : 0.3} metalness={0.3} roughness={0.34} /></RoundedBox>
    <mesh position={[-0.32, -0.64, -0.18]}><boxGeometry args={[1.48, 0.12, 0.025]} /><meshStandardMaterial color="#262f26" roughness={0.65} /></mesh>
    <GoldContacts />
    <mesh position={[-1.46, 0.015, -0.06]} castShadow><boxGeometry args={[0.035, 1.38, 0.39]} /><meshStandardMaterial color="#949aa3" metalness={0.85} roughness={0.38} /></mesh>
    <mesh position={[-1.52, 0.69, -0.06]}><boxGeometry args={[0.17, 0.035, 0.39]} /><meshStandardMaterial color="#949aa3" metalness={0.85} roughness={0.38} /></mesh>
    <mesh position={[0.7, 0.61, -0.11]}><boxGeometry args={[0.25, 0.14, 0.14]} /><meshStandardMaterial color="#181c23" roughness={0.52} /></mesh>
  </group>;
}
