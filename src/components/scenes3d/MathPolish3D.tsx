import { useMemo, useRef } from 'react';
import { Html, Line, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProjectionStage3D } from './ScientificStage3D';
import { usePresentationClock } from './PresentationTimeline';

export function BoldProjection3D() {
  const ellipsoid=useRef<THREE.Group>(null);
  useFrame(({pointer},dt)=>{
    if(!ellipsoid.current)return;
    ellipsoid.current.rotation.x=THREE.MathUtils.damp(ellipsoid.current.rotation.x,.25+pointer.y*.5,10,dt);
    ellipsoid.current.rotation.y=THREE.MathUtils.damp(ellipsoid.current.rotation.y,.4+pointer.x*.7,10,dt);
  });
  return <group>
    <ProjectionStage3D />
    <group ref={ellipsoid} position={[1.65,0,0]} rotation={[.25,.4,.2]} scale={[.62,.35,.4]}>
      <mesh><sphereGeometry args={[1,48,32]} /><meshPhysicalMaterial color="#147d80" roughness={.2} metalness={.3} transparent opacity={.68} clearcoat={1} /></mesh>
      <mesh scale={1.015}><sphereGeometry args={[1,20,12]} /><meshBasicMaterial color="#174b45" wireframe transparent opacity={.18} /></mesh>
      <Line points={[[-1.5,0,0],[1.5,0,0]]} color="#b65d3a" lineWidth={3} />
      <Line points={[[0,-1.5,0],[0,1.5,0]]} color="#174b45" lineWidth={3} />
      <Line points={[[0,0,-1.5],[0,0,1.5]]} color="#285fa5" lineWidth={3} />
    </group>
    <Html center position={[1.6,.85,0]}><span className="rounded bg-[#eee7dc] px-2 py-1 font-mono text-xs text-[#174b45]">Rᵢ · Sᵢ → W, J → Σ′ᵢ</span></Html>
  </group>;
}

export function BoldRendering3D({step}:{step:1|2|3}) {
  const clock=usePresentationClock();
  const orb=useRef<THREE.Group>(null);
  const cameraMarker=useRef<THREE.Mesh>(null);
  const bar=useRef<THREE.Mesh>(null);
  const residual=useRef<THREE.InstancedMesh>(null);
  const cursor=useRef<HTMLSpanElement>(null);
  const curve=useRef<SVGPathElement>(null);
  const renderedTiles=useRef<THREE.Group>(null);
  const scratch=useMemo(()=>new THREE.Object3D(),[]);
  const tint=useMemo(()=>new THREE.Color(),[]);
  useFrame(()=>{
    const t=clock.current.slideTime;
    if(orb.current)orb.current.rotation.y=t*.3;
    if(cameraMarker.current)cameraMarker.current.position.set(Math.cos(t*.6)*1.15,.55,Math.sin(t*.6)*.8);
    if(bar.current){bar.current.scale.x=.12+.88*(.5+.5*Math.sin(t));bar.current.position.x=-.8+bar.current.scale.x*.8;}
    if(residual.current)for(let i=0;i<64;i++){
      const heat=(.5+.5*Math.sin(i*7.1))*Math.exp(-(t%9)*.35);
      scratch.position.set((i%8-3.5)*.095,Math.floor(i/8)*.095-.34,.03);
      scratch.updateMatrix();residual.current.setMatrixAt(i,scratch.matrix);
      tint.setHSL(.1*(1-heat),.8,.25+heat*.3);residual.current.setColorAt(i,tint);
      residual.current.instanceMatrix.needsUpdate=true;
      if(residual.current.instanceColor)residual.current.instanceColor.needsUpdate=true;
    }
    if(cursor.current)cursor.current.textContent=(.19*Math.exp(-(t%9)*.35)+.024).toFixed(3);
    if(curve.current)curve.current.style.strokeDashoffset=String(140*(1-Math.min(1,(t%9)/5)));
    renderedTiles.current?.children.forEach((child,i)=>{
      const mesh=child as THREE.Mesh;
      if(mesh.material instanceof THREE.MeshBasicMaterial)mesh.material.color.copy(pixels[i]).multiplyScalar(1-.45*Math.exp(-(t%9)*.35));
    });
  });
  const pixels=useMemo(()=>Array.from({length:64},(_,i)=>new THREE.Color().setHSL(.06+(i%5)*.016,.65,.22+(i%7)*.055)),[]);
  return <group position={[2.05,0,0]} scale={1.15}>
    {step===1?<group>
      <group ref={orb}>
        <mesh scale={[.87,.68,.72]}><sphereGeometry args={[1,56,40]} /><meshPhysicalMaterial color="#147d80" metalness={.55} roughness={.15} clearcoat={1} /></mesh>
        {[0,1,2].map(i=><mesh key={i} position={[Math.cos(i*2.1)*.47,Math.sin(i*2.1)*.42,.3]} scale={[.55,.44,.55]}><sphereGeometry args={[1,36,24]} /><meshPhysicalMaterial color={['#b65d3a','#174b45','#ce983e'][i]} roughness={.18} metalness={.3} clearcoat={1} /></mesh>)}
      </group>
      <mesh ref={cameraMarker}><boxGeometry args={[.16,.12,.12]} /><meshStandardMaterial color="#202b2c" /></mesh>
      <Line points={[[-1.3,-.9,.1],[0,0,0],[1.3,.9,.1]]} color="#174b45" lineWidth={3} />
      <Html center position={[0,1.1,0]}><span className="font-mono text-sm text-[#174b45]">cᵢ(d) · View-dependent radiance</span></Html>
    </group>:step===2?<group rotation={[.12,.72,0]}>
      <Line points={[[0,0,-1.65],[0,0,1.75]]} color="#b65d3a" lineWidth={5} />
      {[-1,-.35,.35,1].map((z,i)=><mesh key={i} position={[0,0,z]} scale={[.68-i*.05,.53+i*.03,.045]}><sphereGeometry args={[1,40,24]} /><meshPhysicalMaterial color={['#b65d3a','#ce983e','#178479','#285fa5'][i]} transparent opacity={.68} roughness={.2} clearcoat={1} /></mesh>)}
      <group position={[0,-1,0]} rotation={[0,-.72,0]}>
        <RoundedBox args={[1.8,.16,.08]} radius={.03}><meshStandardMaterial color="#c5bba9" /></RoundedBox>
        <mesh ref={bar} position={[0,0,.06]}><boxGeometry args={[1.6,.12,.06]} /><meshBasicMaterial color="#178479" /></mesh>
      </group>
      <Html center position={[0,1.12,0]}><span className="whitespace-nowrap font-mono text-sm text-[#174b45]">Front → back · Σ Tᵢ αᵢ cᵢ</span></Html>
    </group>:<group>
      {[-.7,.7].map((x,j)=><group key={j} position={[x,.3,0]}>
        <RoundedBox args={[1.1,1.1,.06]} radius={.04}><meshStandardMaterial color="#174b45" /></RoundedBox>
        <group ref={j===1?renderedTiles:undefined}>
          {pixels.map((color,i)=><mesh key={i} position={[(i%8-3.5)*.12,(Math.floor(i/8)-3.5)*.12,.05]}><planeGeometry args={[.113,.113]} /><meshBasicMaterial color={color} /></mesh>)}
        </group>
        <Html center position={[0,.75,0]}><span className="whitespace-nowrap font-mono text-xs text-[#174b45]">{j===0?'Ground truth I':'Rendered Î'}</span></Html>
      </group>)}
      <instancedMesh ref={residual} args={[undefined,undefined,64]} position={[-.7,-.9,0]}><planeGeometry args={[.09,.09]} /><meshBasicMaterial /></instancedMesh>
      <Html center position={[.68,-.92,0]}><div className="rounded-lg border border-[#bdb5a8] bg-[#eee7dc] p-3 text-[#174b45]">
        <svg width="120" height="54" viewBox="0 0 120 54"><path ref={curve} d="M2 2 C15 35 30 44 55 45 S90 49 118 50" fill="none" stroke="#174b45" strokeWidth="3" strokeDasharray="140" /></svg>
        <div className="font-mono text-xs">L₁ + SSIM <span ref={cursor} /></div>
      </div></Html>
    </group>}
  </group>;
}
