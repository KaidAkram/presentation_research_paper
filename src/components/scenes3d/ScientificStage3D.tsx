import { Line } from './StableLine';
import { useSceneFrame as useFrame, SceneHtml as Html } from './SceneActivity';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RoundedBox, useTexture } from '@react-three/drei';

import * as THREE from 'three';
import { GaussianDish3D } from './GaussianDish3D';
import { VolumetricGaussian, PrimitiveParam } from './VolumetricGaussian';
import { ModelAsset3D } from './ModelAsset3D';
import { usePresentationClock } from './PresentationTimeline';
import { surfaceMap } from './StudioMaterials';
import { publicAsset } from '../../publicAsset';
import { PAPER_META } from '../../data/slides';

export function OpticalTestbench3D() {
  return <group position={[0,-1,0]} name="split-stage-optical-testbench">
    <RoundedBox args={[7.3,.18,2.1]} radius={.055} receiveShadow castShadow><meshStandardMaterial color="#c5cdd7" metalness={.8} roughness={.3} bumpMap={surfaceMap('metal')} bumpScale={.001} /></RoundedBox>
    {[-1,1].map(side=><group key={side} position={[side*1.85,.11,0]}><RoundedBox args={[3.4,.025,1.83]} radius={.02}><meshStandardMaterial color="#e4e8ed" metalness={.75} roughness={.38} /></RoundedBox><Line points={[[-1.5,.02,.8],[1.5,.02,.8]]} color={side<0?'#64748b':'#3b82f6'} lineWidth={1.3} /></group>)}


  </group>;
}

export function DeconstructionStage3D({ stage, parameter }: { stage:0|1|2; parameter:PrimitiveParam }) {
  return <group position={[-2.1,-.15,0]}>
    <GaussianDish3D variant="pizza" mode={stage===0?'sparse':stage===1?'ellipsoids':'normal'} highlightPart={parameter} meshMixOverride={0} showPlate={false} scale={1.12} rotation={[.5,0,0]} rotationSpeed={.08} maxSplats={stage===0?650:5500} inspectable={false} />
    <Line points={[[.16,.25,.2],[.83,.75,.28],[1.15,.75,.28]]} color="#64748b" lineWidth={.7} />
    <group position={[1.28,.85,.3]} scale={.67}><VolumetricGaussian parameter={parameter} /></group>
    <mesh position={[1.28,.85,.18]}><ringGeometry args={[.57,.575,80]} /><meshStandardMaterial color="#7a8b9e" metalness={.9} roughness={.3} transparent opacity={.5} /></mesh>
    <Html position={[-.8,-.45,0]} center style={{pointerEvents:'none',whiteSpace:'nowrap'}}><span className="font-mono text-[12.5px] text-slate-500">{['01 / Sparse GLOMAP points','02 / 3D covariance volumes','03 / Gaussian rasterization'][stage]}</span></Html>
  </group>;
}

export function ProjectionStage3D() {
  const object=useRef<THREE.Group>(null),footprint=useRef<THREE.Mesh>(null),clock=usePresentationClock();
  const r=useMemo(()=>new THREE.Matrix4(),[]);
  const footprintMaterial=useMemo(()=>new THREE.ShaderMaterial({
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv; void main(){float r2=dot((vUv-.5)*6.,(vUv-.5)*6.);float a=exp(-.5*r2)*.55;gl_FragColor=vec4(.12,.36,.82,a);}',
    transparent:true,depthWrite:false,
  }),[]);
  useEffect(()=>()=>footprintMaterial.dispose(),[footprintMaterial]);
  useFrame(({pointer},dt)=>{
    if(!object.current||!footprint.current)return;
    object.current.rotation.x=THREE.MathUtils.damp(object.current.rotation.x,pointer.y*.8+.25,8,Math.min(dt,.05));
    object.current.rotation.y=THREE.MathUtils.damp(object.current.rotation.y,pointer.x*.9+clock.current.slideTime*.06,8,Math.min(dt,.05));
    r.makeRotationFromEuler(object.current.rotation).scale(new THREE.Vector3(.62,.33,.43));const e=r.elements;
    const f=2.62/1.5,a=f*f*(e[0]*e[0]+e[4]*e[4]+e[8]*e[8]),b=f*f*(e[0]*e[1]+e[4]*e[5]+e[8]*e[9]),c=f*f*(e[1]*e[1]+e[5]*e[5]+e[9]*e[9]);
    const m=(a+c)*.5,d=Math.sqrt((a-c)*(a-c)*.25+b*b);
    footprint.current.scale.set(Math.sqrt(m+d),Math.sqrt(Math.max(.01,m-d)),1);footprint.current.rotation.z=.5*Math.atan2(2*b,a-c);
    (window as unknown as Record<string,unknown>).__PROJECTION_DEBUG__={covariance:[a,b,c],angle:footprint.current.rotation.z};
  });
  return <group position={[1.95,-.05,0]} rotation={[-.10,.94,.04]} scale={1.15}>
    <group ref={object}><VolumetricGaussian axes spin={false} /></group>
    <mesh position={[0,0,-1.5]}><sphereGeometry args={[.046,16,12]} /><meshBasicMaterial color="#1d4ed8" /></mesh>
    <Html position={[0,-.18,-1.5]} center style={{pointerEvents:'none'}}><span className="whitespace-nowrap font-mono text-[12.5px] text-slate-700">Camera</span></Html>
    <group position={[0,0,1.12]}>
      <mesh><planeGeometry args={[2.4,1.8]} /><meshPhysicalMaterial color="#174b45" transparent opacity={.15} roughness={.2} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <gridHelper args={[2.4,12,'#a3b5c9','#bfcede']} scale={[1,1,.75]} rotation={[Math.PI/2,0,0]} />
      <mesh ref={footprint} position={[0,0,.015]} material={footprintMaterial}><planeGeometry args={[2,2]} /></mesh>
      <Line points={[[-1.2,-.9,.02],[1.2,-.9,.02],[1.2,.9,.02],[-1.2,.9,.02],[-1.2,-.9,.02]]} color="#64748b" lineWidth={.7} />
    </group>
    {[[-1.2,-.9,1.12],[1.2,-.9,1.12],[1.2,.9,1.12],[-1.2,.9,1.12]].map((p,i)=><Line key={i} points={[[0,0,-1.5],p as [number,number,number]]} color="#2563eb" lineWidth={1.1} transparent opacity={.65} />)}
    <Html position={[0,1.06,1.12]} center style={{pointerEvents:'none'}}><span className="whitespace-nowrap font-mono text-[12.5px] text-blue-700">Image plane</span></Html>
    <Html position={[0,-1.28,0]} center style={{pointerEvents:'none',whiteSpace:'nowrap'}}><span className="font-mono text-[12.5px] text-slate-500">Move or drag · Σ′ = J W Σ Wᵀ Jᵀ</span></Html>
  </group>;
}

export function RenderingMechanics3D({ step }: { step:1|2|3 }) {
  const clock=usePresentationClock();
  const root=useRef<THREE.Group>(null);
  useEffect(()=>{root.current?.scale.setScalar(1.1);},[step]);
  useFrame((_,dt)=>{if(root.current)root.current.scale.setScalar(THREE.MathUtils.damp(root.current.scale.x,1.15,10,Math.min(dt,.05)));});
  return <group ref={root} position={[2.05,0,0]} rotation={step===2?[-.13,.98,.03]:[0,0,0]} scale={1.15}>
    {step===1?<><VolumetricGaussian parameter="sh" /><Line points={[[-1.3,-.8,.8],[0,0,0],[1.1,.9,.8]]} color="#3b82f6" lineWidth={1} /><Html position={[0,-1.2,0]} center><span className="whitespace-nowrap font-mono text-[12.5px] text-slate-500">View-dependent radiance · cᵢ(d)</span></Html></>:step===2?<>
      <Line points={[[0,0,-1.7],[0,0,1.5]]} color="#334155" lineWidth={1.4} />
      <mesh position={[0,0,-1.7]}><sphereGeometry args={[.04,12,8]} /><meshBasicMaterial color="#334155" /></mesh>
      <Html center position={[0,-.2,-1.7]}><span className="whitespace-nowrap font-mono text-[12.5px] text-slate-700">View ray</span></Html>
      {[-.9,-.35,.2,.75].map((z,i)=><group key={i} position={[(i-1.5)*.19,Math.cos(i)*.12,z]} scale={[.85-i*.09,.62+i*.03,.14]}><VolumetricGaussian axes={false} parameter="alpha" color={['#b78446','#a94c53','#319c83','#3b82f6'][i]} /></group>)}
      <gridHelper args={[1.85,16,'#7391ac','#b6c6d6']} position={[0,0,1.35]} rotation={[Math.PI/2,0,0]} />
      <Html position={[0,-1.2,0]} center><span className="whitespace-nowrap font-mono text-[12.5px] text-slate-500">Front-to-back transmittance · 16 × 16 tiles</span></Html>
    </>:<>
      {[-.7,.7].map((x,j)=><group key={j} position={[x,0,0]} rotation={[0,j===0?.12:-.12,0]}>{Array.from({length:64},(_,i)=><mesh key={i} position={[(i%8-3.5)*.115,(Math.floor(i/8)-3.5)*.115,0]}><planeGeometry args={[.105,.105]} /><meshStandardMaterial color={new THREE.Color().setHSL(.57+(i%5)*.017,.35,j===0?.3+(i%7)*.035:.31+(i%7)*.033)} emissive="#0d1e38" emissiveIntensity={.15} /></mesh>)}</group>)}
      <Line points={[[-1.25,-.9,0],[-.9,-.77,0],[-.4,-.67,0],[.1,-.57,0],[.6,-.52,0],[1.25,-.5,0]]} color="#10b981" lineWidth={1} />
      <Html position={[0,-1.25,0]} center><span className="whitespace-nowrap font-mono text-[12.5px] text-slate-500">Reference ↔ rendered image · photometric objective</span></Html>
    </>}
  </group>;
}

export function VramTelemetry3D({optimized}:{optimized:boolean}){
  const fill=useRef<THREE.Mesh>(null),height=useRef(5.5),clock=usePresentationClock();
  const ceiling=8/13*2.45;
  useFrame((_,dt)=>{
    height.current=THREE.MathUtils.damp(height.current,optimized?5.5:12.1,9,Math.min(dt,.05));
    if(fill.current){
      const h=height.current/13*2.45;fill.current.scale.y=h;fill.current.position.y=.12+h/2;
      const m=fill.current.material as THREE.MeshStandardMaterial;m.color.set(optimized?'#087965':'#b63131');m.emissive.set(optimized?'#10b981':'#ef4444');m.emissiveIntensity=optimized?.25:.4+.1*Math.sin(clock.current.slideTime*6);
    }
  });
  return <group position={[-1.85,-1.2,0]} scale={.84} name="vram-telemetry-columns">
    <RoundedBox args={[2.2,.12,1.1]} radius={.06} position={[0,0,0]} receiveShadow><meshStandardMaterial color="#263c38" metalness={.7} roughness={.27} /></RoundedBox>
    {[-.52,.52].map((x,i)=><group key={i} position={[x,0,0]}>
      <mesh position={[0,1.36,0]}><cylinderGeometry args={[.3,.3,2.5,64]} /><meshPhysicalMaterial color="#adcec2" transparent opacity={.16} roughness={.12} metalness={.15} depthWrite={false} /></mesh>
      {[.11,2.61].map(y=><mesh key={y} position={[0,y,0]}><cylinderGeometry args={[.32,.32,.065,64]} /><meshStandardMaterial color="#567369" metalness={.85} roughness={.24} /></mesh>)}
      {i===0?<mesh position={[0,.12+12.1/13*2.45/2,0]}><cylinderGeometry args={[.247,.247,12.1/13*2.45,64]} /><meshStandardMaterial color="#a72d31" emissive="#cf3838" emissiveIntensity={.25} transparent opacity={.9} /></mesh>:<mesh ref={fill}><cylinderGeometry args={[.247,.247,1,64]} /><meshStandardMaterial color="#087965" emissive="#10b981" emissiveIntensity={.25} transparent opacity={.9} /></mesh>}
      <Html center position={[0,-.32,.12]}><div className="whitespace-nowrap rounded-lg bg-[#eee7dc] px-3 py-2 text-center font-mono text-[12px] text-[#174b45]"><div>{i===0?<>Standard<br />3DGS</>:<>uint8<br />cache</>}</div><strong className={i===0||!optimized?'text-red-700':'text-emerald-700'}>{i===0?'12.1 GB':optimized?'5.5 GB':'12.1 GB / OOM'}</strong></div></Html>
    </group>)}
    <mesh name="vram-bloom-emitter" position={[0,ceiling+.12,0]}><boxGeometry args={[2.3,.012,1.05]} /><meshBasicMaterial color="#e83636" transparent opacity={.5} toneMapped={false} /></mesh>
    <Line points={[[-1.15,ceiling+.12,.55],[1.15,ceiling+.12,.55]]} color="#b91c1c" lineWidth={2.5} />
    <Html center position={[0,ceiling+.33,.6]}><span className="whitespace-nowrap rounded bg-[#eee7dc] px-3 py-2 font-mono text-xs font-semibold text-red-700">8.0 GB VRAM CEILING</span></Html>
  </group>;
}

export function ResearchPaperBackdrop3D() {
  const ref=useRef<THREE.Group>(null),clock=usePresentationClock();
  const paper=useRef<THREE.Group>(null),detail=useRef<THREE.Mesh>(null);
  const progress=useRef(0);
  const [zoomed,setZoomed]=useState(false);
  const title=useTexture(publicAsset('/assets/paper/title-authors.png'));
  useEffect(()=>{title.colorSpace=THREE.SRGBColorSpace;title.anisotropy=8;title.needsUpdate=true;},[title]);
  useEffect(()=>{const exit=(event:KeyboardEvent)=>{if(event.key==='Escape')setZoomed(false);};window.addEventListener('keydown',exit);return()=>{window.removeEventListener('keydown',exit);document.body.style.cursor='';};},[]);
  useFrame(({pointer},dt)=>{
    progress.current=THREE.MathUtils.damp(progress.current,zoomed?1:0,12,Math.min(dt,.05));
    if(ref.current){ref.current.position.y=.05;ref.current.rotation.y=THREE.MathUtils.lerp(.26,0,progress.current)+pointer.x*.018;}
    if(paper.current){paper.current.visible=progress.current<.55;paper.current.scale.setScalar(1+progress.current*.1);}
    if(detail.current){detail.current.visible=progress.current>.45;detail.current.scale.setScalar(.9+progress.current*.18);(detail.current.material as THREE.MeshStandardMaterial).opacity=progress.current;}
    (window as unknown as Record<string,unknown>).__PAPER_INSPECT_DEBUG__={zoomed,progress:progress.current};
  });
  return <group ref={ref} position={[-2.85,.05,-.15]} rotation={[-.06,.26,-.065]} scale={.98} name="research-paper-page-one"
    onClick={event=>{event.stopPropagation();setZoomed(value=>!value);}}
    onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='zoom-in';}}
    onPointerOut={()=>{document.body.style.cursor='';}}>
    <group ref={paper}><ModelAsset3D modelKey="paper_page_1" castShadow receiveShadow /></group>
    <mesh ref={detail} position={[0,.1,.15]}><planeGeometry args={[3.0,.9]} /><meshBasicMaterial map={title} toneMapped={false} transparent /></mesh>
    {zoomed&&<Html center position={[0,-.65,.2]} style={{width:380,maxWidth:'38vw',textAlign:'center'}}>
      <div className="rounded-xl border border-[#bdb5a8] bg-[#eee7dc]/95 px-4 py-3 text-sm font-medium leading-relaxed text-[#174b45]">{PAPER_META.authors}</div>
    </Html>}
    <Html center position={[0,-1.9,0]} style={{width:360,textAlign:'center'}}><button className="studio-button whitespace-nowrap text-sm" onClick={event=>{event.stopPropagation();setZoomed(value=>!value);}}>{zoomed?'Return to full paper · Esc':'Click paper to inspect title & authors'}</button></Html>
  </group>;
}
