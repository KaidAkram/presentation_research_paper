import { Line } from './StableLine';
import { SceneActivity } from './SceneActivity';
import { useSceneFrame as useFrame, SceneHtml as Html } from './SceneActivity';
import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox, useTexture } from '@react-three/drei';

import * as THREE from 'three';
import { MathTex } from '../MathTex';
import { publicAsset } from '../../publicAsset';
import { usePresentationClock } from './PresentationTimeline';

export function BoldProjection3D(){
  const ellipsoid=useRef<THREE.Group>(null),footprint=useRef<THREE.Mesh>(null);
  const projected=useMemo(()=>new THREE.ShaderMaterial({
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;void main(){vec2 q=(vUv-.5)*5.;float r=length(q);if(r>2.3)discard;float core=exp(-.5*r*r);float contour=exp(-pow((r-1.65)*35.,2.));gl_FragColor=vec4(.025,.38,.43,max(core*.88,contour*.5));}',
    transparent:true,depthWrite:false,side:THREE.DoubleSide
  }),[]);
  useEffect(()=>()=>projected.dispose(),[projected]);
  useFrame(({pointer},dt)=>{
    if(!ellipsoid.current||!footprint.current)return;
    ellipsoid.current.rotation.x=THREE.MathUtils.damp(ellipsoid.current.rotation.x,.2+pointer.y*.5,9,dt);
    ellipsoid.current.rotation.y=THREE.MathUtils.damp(ellipsoid.current.rotation.y,pointer.x*.5,9,dt);
    footprint.current.scale.set(.7+pointer.x*.15,.42+pointer.y*.1,1);
    footprint.current.rotation.z=pointer.x*.3;
    (window as unknown as Record<string,unknown>).__PROJECTION_DEBUG__={covariance:[footprint.current.scale.x,footprint.current.scale.y,footprint.current.rotation.z]};
  });
  return <group position={[2.05,0,0]} rotation={[.08,.6,0]} scale={1.12}>
    <group position={[0,0,-1.45]}>
      <RoundedBox args={[.24,.19,.17]} radius={.035}><meshStandardMaterial color="#273c38" metalness={.7} roughness={.25} /></RoundedBox>
      <mesh position={[0,0,.12]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.07,.09,.12,32]} /><meshPhysicalMaterial color="#126b70" metalness={.5} clearcoat={1} roughness={.12} /></mesh>
    </group>
    <group ref={ellipsoid} position={[0,0,-.25]}>
      <mesh scale={[.7,.36,.4]}><sphereGeometry args={[1,56,36]} /><meshPhysicalMaterial color="#258b82" metalness={.3} roughness={.16} clearcoat={1} transparent opacity={.8} /></mesh>
      <Line points={[[-.95,0,0],[.95,0,0]]} color="#b65d3a" lineWidth={2.5} />
      <Line points={[[0,-.6,0],[0,.6,0]]} color="#174b45" lineWidth={2.5} />
      <Line points={[[0,0,-.63],[0,0,.63]]} color="#285fa5" lineWidth={2.5} />
    </group>
    {[[-1,-.8,1.1],[1,-.8,1.1],[1,.8,1.1],[-1,.8,1.1]].map((p,i)=><Line key={i} points={[[0,0,-1.32],p as [number,number,number]]} color="#6b8a7c" lineWidth={1} transparent opacity={.65} />)}
    <group position={[0,0,1.1]}>
      <mesh><planeGeometry args={[2,1.6]} /><meshBasicMaterial color="#9bb9ab" transparent opacity={.18} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <Line points={[[-1,-.8,0],[1,-.8,0],[1,.8,0],[-1,.8,0],[-1,-.8,0]]} color="#174b45" lineWidth={2.5} />
      <mesh ref={footprint} material={projected} position={[0,0,.015]}><planeGeometry args={[2,2]} /></mesh>
    </group>
    <Html center position={[0,.97,-.3]}><MathTex tex="R_i,\;S_i" className="rounded bg-[#eee7dc]/95 px-2 py-1 text-xl text-[#174b45]" /></Html>
    <Html center position={[0,.99,1.1]}><MathTex tex="\Sigma'_i" className="rounded bg-[#eee7dc]/95 px-2 py-1 text-xl text-[#174b45]" /></Html>
    <Html center position={[0,-.55,-1.3]}><MathTex tex="W,\;J" className="rounded bg-[#eee7dc]/95 px-2 py-1 text-lg text-[#174b45]" /></Html>
  </group>;
}

const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const gaussian=`varying vec2 vUv;uniform vec3 tint;void main(){vec2 q=(vUv-.5)*5.;float r=length(q);if(r>2.3)discard;float density=exp(-.5*dot(q,q));float contour=exp(-pow((r-1.7)*30.,2.));gl_FragColor=vec4(tint,max(density*.88,contour*.35));}`;
const imageFragment=`
  varying vec2 vUv;uniform sampler2D image;uniform float error;uniform bool heat;
  void main(){
    vec3 truth=texture2D(image,vUv).rgb;
    vec2 d=vec2(error*.032);
    vec3 blurred=(truth+texture2D(image,vUv+d).rgb+texture2D(image,vUv-d).rgb+
      texture2D(image,vUv+vec2(d.x,-d.y)).rgb+texture2D(image,vUv+vec2(-d.x,d.y)).rgb)/5.;
    vec3 rendered=mix(truth,blurred,error);
    float residual=length(truth-rendered)*3.;
    gl_FragColor=vec4(heat?mix(vec3(.08,.25,.2),vec3(.9,.23,.08),clamp(residual,0.,1.)):rendered,1.);
    #include <colorspace_fragment>
  }`;

export function BoldRendering3D({step}:{step:1|2|3}){
  const clock=usePresentationClock();
  const marker=useRef<THREE.Group>(null),arrow=useRef<THREE.Group>(null),light=useRef<THREE.PointLight>(null);
  const transmittance=useRef<THREE.Mesh>(null),accumulator=useRef<THREE.Mesh>(null);
  const curve=useRef<SVGPathElement>(null),loss=useRef<HTMLSpanElement>(null);
  const reference=useTexture(publicAsset('/assets/textures/dish-reference-pasta.webp'));
  useEffect(()=>{reference.colorSpace=THREE.SRGBColorSpace;reference.anisotropy=8;reference.needsUpdate=true;},[reference]);
  const direction=useMemo(()=>new THREE.Vector3(),[]);
  const splatMaterials=useMemo(()=>['#b65d3a','#d19b38','#148a7b','#2868a3'].map(c=>new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:gaussian,uniforms:{tint:{value:new THREE.Color(c)}},transparent:true,depthWrite:false,side:THREE.DoubleSide})),[]);
  const imageMaterials=useMemo(()=>[false,true].map(heat=>new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:imageFragment,uniforms:{image:{value:reference},error:{value:1},heat:{value:heat}}})),[reference]);
  const colors=useMemo(()=>['#b65d3a','#d19b38','#148a7b','#2868a3'].map(c=>new THREE.Color(c)),[]);
  const blend=useMemo(()=>new THREE.Color(),[]);
  useEffect(()=>()=>{splatMaterials.forEach(m=>m.dispose());},[splatMaterials]);
  useEffect(()=>()=>{imageMaterials.forEach(m=>m.dispose());},[imageMaterials]);
  useFrame(()=>{
    const t=clock.current.slideTime;
    direction.set(Math.cos(t*.6)*1.2,.42,Math.sin(t*.6)*.85);
    if(marker.current)marker.current.position.copy(direction);
    if(light.current)light.current.position.copy(direction).multiplyScalar(1.6);
    if(arrow.current){arrow.current.position.copy(direction).multiplyScalar(.5);arrow.current.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP,direction.clone().normalize());arrow.current.scale.y=direction.length();}
    const included=Math.min(4,Math.floor((t%6)/1.2)+1);
    let T=1;blend.setRGB(0,0,0);
    for(let i=0;i<included;i++){blend.r+=colors[i].r*T*.45;blend.g+=colors[i].g*T*.45;blend.b+=colors[i].b*T*.45;T*=.55;}
    if(transmittance.current)transmittance.current.scale.x=T;
    if(accumulator.current){(accumulator.current.material as THREE.MeshBasicMaterial).color.copy(blend);accumulator.current.scale.x=1-T;}
    const error=Math.exp(-(t%10)*.38);
    imageMaterials.forEach(m=>{m.uniforms.error.value=error;});
    if(curve.current)curve.current.style.strokeDashoffset=String(160*(1-Math.min(1,(t%10)/7)));
    if(loss.current)loss.current.textContent=(.25*error+.025).toFixed(3);
  });
  return <group position={[2.05,0,0]} scale={1.12}>
    {step===1?<group>
      <mesh><sphereGeometry args={[.73,64,48]} /><meshPhysicalMaterial color="#246d67" metalness={.28} roughness={.17} clearcoat={1} /></mesh>
      <pointLight ref={light} color="#ffd08c" intensity={14} distance={6} />
      <group ref={marker}><RoundedBox args={[.18,.13,.12]} radius={.02}><meshStandardMaterial color="#273c38" metalness={.6} /></RoundedBox></group>
      <group ref={arrow}><mesh><cylinderGeometry args={[.01,.01,1,12]} /><meshBasicMaterial color="#c67d32" /></mesh><mesh position={[0,.5,0]}><coneGeometry args={[.045,.12,20]} /><meshBasicMaterial color="#c67d32" /></mesh></group>
      <Html center position={[0,1.1,0]}><MathTex tex="c_i(d)" className="text-2xl text-[#174b45]" /></Html>
      <Html center position={[1.1,.68,0]}><MathTex tex="d" className="text-xl text-[#b65d3a]" /></Html>
      <group position={[.96,-.72,0]} scale={.28}>{[0,1,2].map(i=><mesh key={i} rotation={[0,0,i*Math.PI/3]} scale={[.3,1,.3]}><sphereGeometry args={[.5,24,16]} /><meshStandardMaterial color="#d19b38" metalness={.2} roughness={.25} /></mesh>)}</group>
    </group>:step===2?<group rotation={[.08,.67,0]}>
      <mesh name="alpha-bloom-emitter" rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.012,.012,3.4,16]} /><meshBasicMaterial color="#d68f26" /></mesh>
      {[-1.05,-.35,.35,1.05].map((z,i)=><group key={i} position={[0,0,z]}>
        <mesh material={splatMaterials[i]} scale={[.78,.63,1]} renderOrder={4-i}><planeGeometry args={[2,2]} /></mesh>
        <Html center position={[0,.82,0]}><MathTex tex={`i=${i+1}`} className="text-base text-[#174b45]" /></Html>
      </group>)}
      <group position={[0,-1.12,0]} rotation={[0,-.67,0]}>
        <mesh ref={transmittance} position={[0,.12,0]}><boxGeometry args={[1.7,.1,.05]} /><meshBasicMaterial color="#174b45" /></mesh>
        <mesh ref={accumulator} position={[0,-.08,0]}><boxGeometry args={[1.7,.1,.05]} /><meshBasicMaterial /></mesh>
        <Html center position={[-1.15,.12,0]}><MathTex tex="T_i" className="text-base" /></Html>
        <Html center position={[-1.15,-.08,0]}><MathTex tex="C(p)" className="text-base" /></Html>
      </group>
    </group>:<group>
      {[-1.05,1.05].map((x,j)=><group key={j} position={[x,.2,0]}>
        <RoundedBox args={[1.23,1.23,.08]} radius={.035}><meshStandardMaterial color="#174b45" /></RoundedBox>
        <mesh position={[0,0,.05]} material={j===1?imageMaterials[0]:undefined}><planeGeometry args={[1.12,1.12]} />{j===0&&<meshBasicMaterial map={reference} />}</mesh>
        <Html center position={[0,.92,0]}><div className="whitespace-nowrap text-base text-[#174b45]">{j===0?'Ground Truth':'Rendered'} <MathTex tex={j===0?'I':String.raw`\hat I`} /></div></Html>
      </group>)}
      <mesh position={[0,.2,.02]} material={imageMaterials[1]}><planeGeometry args={[.59,1.12]} /></mesh>
      <Html center position={[0,.92,0]}><span className="text-sm text-[#b65d3a]">Error</span></Html>
      <Html center position={[0,-.95,0]}><div className="flex items-center gap-5 rounded-xl border border-[#bdb5a8] bg-[#eee7dc] px-5 py-3">
        <svg width="150" height="55"><path ref={curve} d="M2 2 C20 42 55 48 148 51" fill="none" stroke="#174b45" strokeWidth="3" strokeDasharray="160" /></svg>
        <div className="whitespace-nowrap text-base text-[#174b45]"><MathTex tex="\mathcal L_1+\mathrm{SSIM}" /><span ref={loss} className="ml-3 font-mono" /></div>
      </div></Html>
    </group>}
  </group>;
}

export function PersistentMathMechanics({step}:{step:1|2|3}){
  return <>{([1,2,3] as const).map(value=><SceneActivity key={value} active={step===value}>
    <group visible={step===value} userData={{warmVariant:true}}><BoldRendering3D step={value} /></group>
  </SceneActivity>)}</>;
}
