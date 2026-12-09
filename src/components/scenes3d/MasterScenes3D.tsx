import { useSceneFrame as useFrame, SceneHtml as Html } from './SceneActivity';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGLTF } from '@react-three/drei';

import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { publicAsset } from '../../publicAsset';
import { GaussianDish3D } from './GaussianDish3D';
import { ModelAsset3D, NodeMap } from './ModelAsset3D';
import { loadBakedSplatDataset, BakedSplatDataset } from './GaussianSplatMaterial';
import { usePresentationClock } from './PresentationTimeline';
import { VolumetricGaussian, PrimitiveParam } from './VolumetricGaussian';

export function ImportedProp3D({file, ...props}:{file:string;position?:[number,number,number];rotation?:[number,number,number];scale?:number}) {
  const gltf=useGLTF(publicAsset('/models/'+file));
  const instance=useMemo(()=>clone(gltf.scene),[gltf.scene]);
  return <group {...props}><primitive object={instance} /></group>;
}

export function ReconstructionLoop3D({stage,parameter}:{stage:number;parameter:PrimitiveParam}) {
  const clock=usePresentationClock();
  const [dataset,setDataset]=useState<BakedSplatDataset|null>(null);
  const particles=useRef<THREE.InstancedMesh>(null);
  const materials=useRef<THREE.MeshStandardMaterial[]>([]);
  const offset=useRef(0);
  const previousStage=useRef(stage);
  const scratch=useMemo(()=>new THREE.Object3D(),[]);
  const color=useMemo(()=>new THREE.Color(),[]);
  const caption=useRef<HTMLSpanElement>(null);
  useEffect(()=>{let active=true;loadBakedSplatDataset(publicAsset('/assets/splats/dish_pizza.splatbin')).then(d=>{if(active)setDataset(d);});return()=>{active=false;};},[]);
  useEffect(()=>{
    if(previousStage.current===stage)return;
    previousStage.current=stage;offset.current=stage*3-clock.current.slideTime;
  },[stage,clock]);
  const ready=useCallback((_nodes:NodeMap,root:THREE.Object3D)=>{
    materials.current=[];
    root.traverse(object=>{const material=(object as THREE.Mesh).material;if(!material)return;
      for(const m of Array.isArray(material)?material:[material])if(m instanceof THREE.MeshStandardMaterial){m.transparent=true;m.opacity=0;materials.current.push(m);}
    });
  },[]);
  useFrame(()=>{
    const t=((clock.current.slideTime+offset.current)%14+14)%14;
    const finalOpacity=t<6?0:t<7.2?(t-6)/1.2:t<10?1:Math.max(0,1-(t-10)/1.25);
    for(const material of materials.current){material.transparent=finalOpacity<.999;material.opacity=finalOpacity;material.depthWrite=finalOpacity>.85;}
    const destruction=THREE.MathUtils.smoothstep(t,10,13.8);
    if(particles.current&&dataset){
      const material=particles.current.material as THREE.MeshStandardMaterial;
      material.opacity=t<1?t:t<6?1:t<7.2?1-finalOpacity:t<10?0:Math.max(0,1-(t-11.8)/2);
      particles.current.visible=material.opacity>.005;
      for(let i=0;i<520;i++){
        const n=Math.floor(i*dataset.surfaceCount/520)*16,d=dataset.data;
        const appear=1-THREE.MathUtils.smoothstep(t,0,2);
        const drift=appear*.8+destruction*2.8;
        scratch.position.set(d[n]+Math.sin(i*17.2)*drift,d[n+1]+Math.cos(i*5.3)*drift*.6,d[n+2]+Math.sin(i*3.7)*drift);
        if(parameter==='mu')scratch.position.y+=.045*Math.sin(t*3+i);
        scratch.quaternion.set(d[n+3],d[n+4],d[n+5],d[n+6]);
        const expand=THREE.MathUtils.smoothstep(t,3,5.4);
        scratch.scale.set(.008+expand*.032,.008+expand*.012,.008+expand*.022).multiplyScalar(1+destruction*.6);
        scratch.updateMatrix();particles.current.setMatrixAt(i,scratch.matrix);
        color.setRGB(d[n+10],d[n+11],d[n+12]);particles.current.setColorAt(i,color);
      }
      particles.current.instanceMatrix.needsUpdate=true;
      if(particles.current.instanceColor)particles.current.instanceColor.needsUpdate=true;
    }
    const phase=t<3?'Sparse SfM points':t<6?'Anisotropic Gaussians':t<10?'Reconstructed dish':t<13.8?'Disintegration':'Rebuild from zero';
    if(caption.current)caption.current.textContent=phase;
    (window as unknown as Record<string,unknown>).__RECONSTRUCTION_DEBUG__={phase,time:t,finalOpacity};
  });
  return <group position={[-2.0,-.23,0]} rotation={[.42,0,0]} scale={1.15}>
    <ModelAsset3D modelKey="dish_pizza" cloneMaterials onReady={ready} />
    <instancedMesh ref={particles} args={[undefined,undefined,520]} frustumCulled={false}>
      <sphereGeometry args={[1,12,8]} /><meshStandardMaterial transparent roughness={.4} depthWrite={false} />
    </instancedMesh>
    <group position={[1.2,1.0,0]} scale={.65}><VolumetricGaussian parameter={parameter} /></group>
    <Html center position={[0,-.36,0]} style={{width:300,textAlign:'center',pointerEvents:'none'}}><span ref={caption} className="whitespace-nowrap rounded-lg bg-[#eee7dc]/95 px-3 py-2 font-mono text-sm text-[#174b45]" /></Html>
  </group>;
}

export function StampSlam3D() {
  const clock=usePresentationClock();
  const stamp=useRef<THREE.Group>(null);
  const ring=useRef<THREE.Mesh>(null);
  useFrame(()=>{
    const t=clock.current.slideTime;
    if(stamp.current){
      stamp.current.visible=t>5.35&&t<7.15;
      const drop=THREE.MathUtils.smoothstep(t,5.35,6);
      const lift=THREE.MathUtils.smoothstep(t,6.18,7.15);
      stamp.current.position.y=2.7*(1-drop)+lift*2.7;
      stamp.current.rotation.z=(1-drop)*-.2;
    }
    if(ring.current){const impact=THREE.MathUtils.clamp((t-6)/.65,0,1);ring.current.visible=t>=6&&t<6.65;ring.current.scale.setScalar(.25+impact*1.4);(ring.current.material as THREE.MeshBasicMaterial).opacity=(1-impact)*.6;}
    (window as unknown as Record<string,unknown>).__STAMP_DEBUG__={iterations:t>=6?300000:Math.round(5000+295000*Math.min(1,t/6)),impact:t>=6};
  });
  return <group position={[-1.2,.18,1.5]}>
    <group ref={stamp}><ImportedProp3D file="stamp_of_the_jewish_religious_congregation.glb" scale={.6} rotation={[0,0,.15]} /></group>
    <mesh ref={ring} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.65,.69,64]} /><meshBasicMaterial color="#b91c1c" transparent depthWrite={false} /></mesh>
  </group>;
}

export function ClosingTurntable3D() {
  const group=useRef<THREE.Group>(null),clock=usePresentationClock();
  useFrame(()=>{if(group.current)group.current.rotation.y=clock.current.slideTime*.11;});
  return <group position={[2.25,-.45,0]} rotation={[.32,0,0]} scale={1.15}>
    <mesh position={[0,-.09,0]}><cylinderGeometry args={[1.5,1.5,.14,96]} /><meshStandardMaterial color="#263d38" metalness={.6} roughness={.25} /></mesh>
    <group ref={group}>
      {(['pasta','pizza','sandwich'] as const).map((variant,i)=><GaussianDish3D key={variant} variant={variant} mode="mesh" position={[Math.cos(i*2.094)*.84,.035,Math.sin(i*2.094)*.84]} scale={.58} rotationSpeed={0} />)}
    </group>
    <Html center position={[0,-.48,1]} style={{width:280,textAlign:'center'}}><span className="whitespace-nowrap font-mono text-sm text-[#174b45]">Pasta · Pizza · Sandwich</span></Html>
  </group>;
}

export function DeploymentReticle3D(){
  const clock=usePresentationClock(),dish=useRef<THREE.Group>(null);
  useFrame(()=>{if(dish.current)dish.current.position.y=.45+Math.sin(clock.current.slideTime*1.2)*.035;});
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.12,0]}><ringGeometry args={[.42,.44,64]} /><meshBasicMaterial color="#10b981" /></mesh>
    <group ref={dish}><GaussianDish3D variant="sandwich" mode="mesh" scale={.3} rotationSpeed={.08} /></group>
  </group>;
}
