import { Line } from './StableLine';
import { useSceneFrame as useFrame, SceneHtml as Html } from './SceneActivity';
import React, { useEffect, useMemo, useRef } from 'react';


import * as THREE from 'three';
import { usePresentationClock } from './PresentationTimeline';
import type { BakedSplatDataset } from './GaussianSplatMaterial';
import { MathTex } from '../MathTex';
export type PrimitiveParam = 'all' | 'mu' | 'sigma' | 'alpha' | 'sh';

const vertex = `varying vec3 vLocal; void main(){vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment = `
  uniform vec3 uEye; uniform vec3 uColor; uniform float uAlpha; uniform float uSh; varying vec3 vLocal;
  void main(){
    vec3 ro=uEye,rd=normalize(vLocal-ro);float b=dot(ro,rd),c=dot(ro,ro)-1.,d=b*b-c;
    if(d<0.)discard;float a=max(0.,-b-sqrt(d)),z=-b+sqrt(d);float stepSize=(z-a)/24.;vec3 rgb=vec3(0.);float alpha=0.;
    for(int i=0;i<24;i++){vec3 p=ro+rd*(a+(float(i)+.5)*stepSize);float density=exp(-.5*dot(p*2.7,p*2.7));
      float da=1.-exp(-density*stepSize*uAlpha*3.2);float directional=.82+.18*dot(normalize(p+vec3(.001)),normalize(vec3(.6,.8,1.)));
      vec3 color=uColor*mix(1.,directional,uSh)+vec3(.25,.34,.45)*pow(max(0.,dot(-rd,normalize(vec3(.5,.7,1.)))),10.)*uSh;
      rgb+=(1.-alpha)*da*color;alpha+=(1.-alpha)*da;
    }
    float rim=pow(1.-abs(dot(normalize(vLocal),-rd)),3.);rgb+=uColor*rim*.12;alpha=clamp(alpha+rim*.1,0.,.88);
    gl_FragColor=vec4(rgb/max(alpha,.001),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function VolumetricGaussian({ parameter='all', axes=true, spin=true, color='#3b82f6' }: { parameter?: PrimitiveParam; axes?: boolean; spin?: boolean; color?: string }) {
  const mesh=useRef<THREE.Mesh>(null),root=useRef<THREE.Group>(null),clock=usePresentationClock();
  const inverse=useMemo(()=>new THREE.Matrix4(),[]);
  const material=useMemo(()=>new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{uEye:{value:new THREE.Vector3()},uColor:{value:new THREE.Color('#3b82f6')},uAlpha:{value:.85},uSh:{value:1}},transparent:true,depthWrite:false}),[]);
  useEffect(()=>()=>material.dispose(),[material]);
  useEffect(()=>{material.uniforms.uColor.value.set(color);},[material,color]);
  useFrame(({camera},dt)=>{
    if(!mesh.current||!root.current)return;const t=clock.current.slideTime;
    const sigma=parameter==='sigma'?1+.16*Math.sin(t*2):1;
    mesh.current.scale.set(.62*sigma,.33/sigma,.43);mesh.current.rotation.set(spin?.25:0,spin?t*.08:0,spin?.28:0);
    root.current.position.x=THREE.MathUtils.damp(root.current.position.x,parameter==='mu'?.13*Math.sin(t*2.4):0,9,Math.min(dt,.05));
    material.uniforms.uAlpha.value=parameter==='alpha'?.3+.5*(.5+.5*Math.sin(t*2.5)):.85;
    material.uniforms.uSh.value=parameter==='sh'?2:1;
    mesh.current.updateWorldMatrix(true,false);inverse.copy(mesh.current.matrixWorld).invert();material.uniforms.uEye.value.copy(camera.position).applyMatrix4(inverse);
  });
  return <group ref={root} name="exploded-volumetric-gaussian">
    <mesh ref={mesh} material={material}><sphereGeometry args={[1,40,28]} /></mesh>
    {axes&&<group rotation={spin?[.25,0,.28]:[0,0,0]}>
      {[[[.85,0,0],[-.85,0,0],'#2563eb'],[[0,.55,0],[0,-.55,0],'#059669'],[[0,0,.62],[0,0,-.62],'#64748b']].map((a,i)=><group key={i}><Line points={[a[0] as [number,number,number],a[1] as [number,number,number]]} color={a[2] as string} lineWidth={1} transparent opacity={.75} /><Html position={a[0] as [number,number,number]} center style={{pointerEvents:'none'}}><MathTex tex={String.raw`\mathbf e_{${i+1}}`} className="rounded bg-white/95 px-1 text-sm text-slate-800" /></Html></group>)}
    </group>}
  </group>;
}

export function CovarianceCloud({ dataset, parameter }: { dataset: BakedSplatDataset; parameter: PrimitiveParam }) {
  const ref=useRef<THREE.InstancedMesh>(null),clock=usePresentationClock();const count=260;
  const scratch=useMemo(()=>({o:new THREE.Object3D(),c:new THREE.Color()}),[]);
  useFrame(()=>{
    if(!ref.current)return;const t=clock.current.slideTime;
    for(let i=0;i<count;i++){
      const n=Math.floor(i*dataset.surfaceCount/count)*16,d=dataset.data,o=scratch.o;
      o.position.set(d[n],d[n+1],d[n+2]);if(parameter==='mu')o.position.y+=.025*Math.sin(t*2+i*.2);
      o.quaternion.set(d[n+3],d[n+4],d[n+5],d[n+6]);
      const wave=parameter==='sigma'?1+.25*Math.sin(t*2+i*.1):1;
      o.scale.set(Math.max(.022,d[n+7]*2.2)*wave,Math.max(.014,d[n+8]*1.6)/wave,Math.max(.012,d[n+9]*1.8));o.updateMatrix();ref.current.setMatrixAt(i,o.matrix);
      scratch.c.setRGB(.12+d[n+10]*.35,.28+d[n+11]*.5,.55+d[n+12]*.4);ref.current.setColorAt(i,scratch.c);
    }
    ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;
    const mat=ref.current.material as THREE.MeshStandardMaterial;mat.opacity=parameter==='alpha'?.2+.3*(.5+.5*Math.sin(t*2)):.48;
  });
  return <instancedMesh ref={ref} args={[undefined,undefined,count]} name="anisotropic-covariance-volumes"><sphereGeometry args={[1,12,8]} /><meshPhysicalMaterial color="#80bcff" transparent opacity={.48} depthWrite={false} roughness={.25} metalness={.1} /></instancedMesh>;
}
