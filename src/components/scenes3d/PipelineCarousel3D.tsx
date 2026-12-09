import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import { RoundedBox, Shadow, useProgress, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { publicAsset } from '../../publicAsset';
import { clamp01, cubicOut, wrappedOffset } from '../../data/pipeline';
import { usePipelineStory } from './PipelineStory';
import { SceneActivity, useSceneFrame as useFrame } from './SceneActivity';
import { ModelAsset3D } from './ModelAsset3D';
import { MobileWebARPhone3D, WorkstationGPU3D } from './HeroProps3D';
import { Turntable300Ring3D } from './StageProps3D';
import { Inspectable3D } from './ModelInspection';
import { usePresentationClock } from './PresentationTimeline';
import { loadBakedSplatDataset, type BakedSplatDataset } from './GaussianSplatMaterial';

function usePipelineSamples(){
  const [data,setData]=useState<BakedSplatDataset|null>(null);
  useEffect(()=>{let live=true;loadBakedSplatDataset(publicAsset('/assets/splats/dish_pizza.splatbin')).then(data=>{if(live)setData(data);});return()=>{live=false;};},[]);
  return data;
}

function CuratedFrames(){
  const photo=useTexture(publicAsset('/assets/textures/menu-pizza.webp'));
  useEffect(()=>{photo.colorSpace=THREE.SRGBColorSpace;photo.needsUpdate=true;},[photo]);
  const mask=useMemo(()=>new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{uFade:{value:1}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float uFade;void main(){vec2 q=(vUv-.5)*vec2(2.,2.7);float mask=1.-smoothstep(.68,.72,length(q));gl_FragColor=vec4(mix(vec3(.05,.17,.15),vec3(.72,.94,.81),mask),uFade);}'
  }),[]);
  useEffect(()=>()=>mask.dispose(),[mask]);
  return <group rotation={[.06,-.16,0]}>
    {[-1,0,1].map((n)=><group key={n} position={[n*.5,n*.08,-Math.abs(n)*.3]} rotation={[0,n*.2,n*-.08]}>
      <RoundedBox args={[1.6,1.14,.045]} radius={.045}><meshStandardMaterial color="#233f3a" metalness={.35} roughness={.3} /></RoundedBox>
      <mesh position={[0,.025,.026]}><planeGeometry args={[1.47,.94]} /><meshBasicMaterial map={photo} toneMapped={false} /></mesh>
      <mesh position={[0,-.5,.03]}><planeGeometry args={[1.46,.025]} /><meshBasicMaterial color="#c99a5a" /></mesh>
    </group>)}
    <group position={[.55,-.48,.43]} rotation={[.03,.15,-.08]}>
      <RoundedBox args={[1.05,.85,.04]} radius={.035}><meshStandardMaterial color="#e9dfcd" roughness={.8} /></RoundedBox>
      <mesh position={[0,0,.023]} material={mask}><planeGeometry args={[.96,.75]} /></mesh>
      {[[-.39,-.29],[.39,.29]].map(([x,y],i)=><mesh key={i} position={[x,y,.027]}><boxGeometry args={[.07,.015,.005]} /><meshBasicMaterial color="#42bd91" /></mesh>)}
    </group>
  </group>;
}

function SparseInitialization(){
  const data=usePipelineSamples();
  const geometry=useMemo(()=>{
    const positions=new Float32Array(1800*3),colors=new Float32Array(1800*3);
    if(data)for(let i=0;i<1800;i++){
      const n=Math.floor(i*data.surfaceCount/1800)*16;
      for(let k=0;k<3;k++){positions[i*3+k]=data.data[n+k];colors[i*3+k]=.18+data.data[n+10+k]*.65;}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('color',new THREE.BufferAttribute(colors,3));return g;
  },[data]);
  const frustums=useMemo(()=>{
    const points:number[]=[];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,o=new THREE.Vector3(Math.cos(a)*1.45,.48,Math.sin(a)*1.45);
      const aim=new THREE.Vector3().sub(o).normalize(),side=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>o.clone().addScaledVector(aim,.4).addScaledVector(side,x*.15).add(new THREE.Vector3(0,y*.1,0)));
      for(let j=0;j<4;j++){points.push(...o.toArray(),...corners[j].toArray(),...corners[j].toArray(),...corners[(j+1)%4].toArray());}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));return g;
  },[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>frustums.dispose(),[frustums]);
  return <group rotation={[.32,.1,0]} scale={1.13}>
    <points geometry={geometry}><pointsMaterial color="#174b45" vertexColors size={.026} transparent opacity={.95} sizeAttenuation depthWrite={false} /></points>
    <lineSegments geometry={frustums}><lineBasicMaterial color="#1b7771" transparent opacity={.8} /></lineSegments>
  </group>;
}

function CompressionDish({fade}:{fade:MutableRefObject<number>}){
  const data=usePipelineSamples(),cloud=useRef<THREE.InstancedMesh>(null),solid=useRef<THREE.Group>(null);
  const materials=useRef<THREE.Material[]>([]),started=useRef(performance.now());
  const {stage}=usePipelineStory();
  const clock=usePresentationClock();
  const emptyOpacity=useMemo(()=>new Float32Array(1100),[]);
  const material=useMemo(()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{uFade:{value:1},uSolid:{value:0},uThreshold:{value:0}},
    vertexShader:`varying vec2 vUv;varying vec3 vTint;varying float vAlpha;attribute float aOpacity;uniform float uThreshold;
      void main(){vUv=uv;vTint=instanceColor;vAlpha=aOpacity<uThreshold?0.:.75;
      vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 vUv;varying vec3 vTint;varying float vAlpha;uniform float uFade;uniform float uSolid;
      void main(){vec2 r=(vUv-.5)*6.;float a=exp(-.5*dot(r,r))*vAlpha*uFade*(1.-uSolid);if(a<.002)discard;gl_FragColor=vec4(vTint,a);}`,
  }),[]);
  useEffect(()=>()=>material.dispose(),[material]);
  useEffect(()=>{if(stage===4)started.current=clock.current.slideTime;},[stage,clock]);
  useLayoutEffect(()=>{
    if(!data||!cloud.current)return;
    const dummy=new THREE.Object3D(),color=new THREE.Color(),opacity=new Float32Array(1100);
    for(let i=0;i<1100;i++){
      const n=Math.floor(i*data.totalCount/1100)*16,d=data.data;
      dummy.position.set(d[n],d[n+1],d[n+2]);dummy.scale.set(Math.max(.04,d[n+7]*4),Math.max(.03,d[n+8]*4),.02);dummy.updateMatrix();cloud.current.setMatrixAt(i,dummy.matrix);
      color.setRGB(d[n+10],d[n+11],d[n+12]);cloud.current.setColorAt(i,color);opacity[i]=d[n+13];
    }
    cloud.current.geometry.setAttribute('aOpacity',new THREE.InstancedBufferAttribute(opacity,1));
    cloud.current.instanceMatrix.needsUpdate=true;cloud.current.instanceColor!.needsUpdate=true;
  },[data]);
  useFrame(()=>{
    const t=(clock.current.slideTime-started.current+6)%6,blend=cubicOut((t-.65)/3.1);
    material.uniforms.uSolid.value=blend;material.uniforms.uThreshold.value=.005*blend;
    for(const m of materials.current)m.opacity=blend*fade.current;
  });
  return <Inspectable3D asset="pizza"><group rotation={[.38,0,0]} scale={1.25}>
    <group ref={solid}><ModelAsset3D modelKey="dish_pizza" cloneMaterials onReady={(_nodes,root)=>{
      const list:THREE.Material[]=[];root.traverse(object=>{const m=(object as THREE.Mesh).material;if(m)list.push(...(Array.isArray(m)?m:[m]));});materials.current=list;
      list.forEach(m=>{m.transparent=true;});
    }} /></group>
    <instancedMesh ref={cloud} args={[undefined,material,1100]} frustumCulled={false}><planeGeometry args={[1,1]}><instancedBufferAttribute attach="attributes-aOpacity" args={[emptyOpacity,1]} /></planeGeometry></instancedMesh>
  </group></Inspectable3D>;
}

interface FadeMaterial {material:THREE.Material;base:number;}
function CarouselObject({index,focus,children,fade}:{index:number;focus:MutableRefObject<number>;children:ReactNode;fade:MutableRefObject<number>}){
  const story=usePipelineStory(),root=useRef<THREE.Group>(null),tracked=useRef<FadeMaterial[]>([]),initialized=useRef(false);
  const storyRef=useRef(story);storyRef.current=story;
  const clock=usePresentationClock();
  const {active:loading}=useProgress();
  const shadow=useRef<THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>>(null);
  useLayoutEffect(()=>{
    if(story.view!==7||story.motion.phase!=='enter')return;
    initialized.current=false;fade.current=0;
    if(root.current)root.current.visible=false;
    for(const {material} of tracked.current){material.opacity=0;if(material instanceof THREE.ShaderMaterial&&material.uniforms.uFade)material.uniforms.uFade.value=0;}
  },[story.view,story.motion.phase,story.motion.startedAt,fade]);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      const unique=new Set<THREE.Material>();
      root.current?.traverse(object=>{
        const m=(object as THREE.Mesh).material;
        for(const material of !m?[]:Array.isArray(m)?m:[m])unique.add(material);
      });
      tracked.current=[...unique].map(material=>{
        if(material.userData.pipelineBaseOpacity===undefined)material.userData.pipelineBaseOpacity=material.opacity;
        material.transparent=true;material.forceSinglePass=true;
        return {material,base:material.userData.pipelineBaseOpacity as number};
      });
    },0);
    return()=>window.clearTimeout(timer);
  },[loading]);
  useFrame((_,rawDelta)=>{
    const object=root.current;if(!object)return;
    const dt=Math.min(rawDelta,.05),elapsed=(performance.now()-story.motion.startedAt)/1000;
    const offset=wrappedOffset(index,focus.current),distance=Math.abs(offset),sign=Math.sign(offset);
    let x=sign*(distance<1?3.0*distance:distance<2?3+(distance-1)*2.05:5.05+(distance-2)*1.1)-.25;
    let y=-.28+distance*.15,z=.5-distance*1.42,scale=distance<1?THREE.MathUtils.lerp(1,.52,distance):distance<2?THREE.MathUtils.lerp(.52,.32,distance-1):.32-(distance-2)*.12;
    let alpha=distance<1?THREE.MathUtils.lerp(1,.45,distance):distance<2?THREE.MathUtils.lerp(.45,.18,distance-1):.18*(1-clamp01((distance-2)/.7));
    let rotation=-offset*.18;
    if(story.view===7&&story.motion.phase==='enter'){
      const fan=cubicOut((elapsed-.4)/.7),settle=cubicOut((elapsed-1.1)/.45);
      const fx=(index-2.5)*1.65,fy=(index-2.5)*.18;
      x=THREE.MathUtils.lerp(fx*fan,x,settle);y=THREE.MathUtils.lerp(.05+fy*fan,y,settle);z=THREE.MathUtils.lerp(-.4+(index-2.5)*-.18,z,settle);
      scale=THREE.MathUtils.lerp(.001+.43*fan,scale,settle);
      alpha=THREE.MathUtils.lerp(fan,alpha,settle);rotation=THREE.MathUtils.lerp((index-2.5)*-.08,rotation,settle);
    }
    const land=story.view===8?1:story.motion.phase==='exit'?cubicOut((elapsed-.75)/.35):0;
    if(land>0){
      if(index===0){x=THREE.MathUtils.lerp(x,-2.15,land);y=THREE.MathUtils.lerp(y,-.58,land);z=THREE.MathUtils.lerp(z,0,land);scale=THREE.MathUtils.lerp(scale,.84/.78,land);rotation=THREE.MathUtils.lerp(rotation,0,land);alpha=THREE.MathUtils.lerp(alpha,1,land);}
      else alpha*=1-land;
    }
    const idle=(1-land)*(story.motion.phase==='rest'?1:0)*(1-clamp01(distance));
    y+=Math.sin(clock.current.totalTime*.8+index)*.035*idle;
    rotation+=Math.sin(clock.current.totalTime*.36)*.035*idle;
    const speed=story.motion.phase==='rest'?16:36;
    if(!initialized.current){object.position.set(x,y,z);object.scale.setScalar(scale);object.rotation.y=rotation;initialized.current=true;}
    object.position.x=THREE.MathUtils.damp(object.position.x,x,speed,dt);object.position.y=THREE.MathUtils.damp(object.position.y,y,speed,dt);object.position.z=THREE.MathUtils.damp(object.position.z,z,speed,dt);
    object.scale.setScalar(THREE.MathUtils.damp(object.scale.x,scale,speed,dt));object.rotation.y=THREE.MathUtils.damp(object.rotation.y,rotation,speed,dt);
    fade.current=THREE.MathUtils.damp(fade.current,alpha,24,dt);
    object.visible=fade.current>.002;object.userData.carouselOpacity=fade.current;object.userData.carouselOffset=offset;
    for(const {material,base} of tracked.current){
      material.opacity=base*fade.current;
      if(material instanceof THREE.ShaderMaterial&&material.uniforms.uFade)material.uniforms.uFade.value=fade.current;
    }
    if(shadow.current){shadow.current.position.y=(-1.4-object.position.y)/Math.max(.01,object.scale.y);shadow.current.material.opacity=.13*fade.current;}
  });
  const selected=(story.view===8&&index===0)||(story.view===7&&story.stage===index);
  return <group ref={root} name={'pipeline-object-'+index} userData={{pipelineItem:true}}>
    <SceneActivity active={selected}>{children}</SceneActivity>
    <Shadow ref={shadow} position={[0,-.25,0]} scale={[2.8,2.8,1]} color="#233d37" opacity={.13} colorStop={.12} />
    <mesh visible={false} userData={{pickProxy:true}} position={[0,.5,0]} name={'pipeline-select-'+index}
      raycast={(raycaster,hits)=>{const current=storyRef.current;if(current.view===7&&index!==current.stage&&fade.current>.05)THREE.Mesh.prototype.raycast.call(root.current!.getObjectByName('pipeline-select-'+index) as THREE.Mesh,raycaster,hits);}}
      onClick={event=>{event.stopPropagation();story.stage===5&&index===0?story.next():story.select(index);}}
      onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}}
      onPointerOut={()=>{document.body.style.cursor='';}}>
      <boxGeometry args={[2.7,2.6,1.5]} /><meshBasicMaterial visible={false} />
    </mesh>
  </group>;
}

export function PipelineCarousel3D(){
  const story=usePipelineStory(),focus=useRef(story.stage),target=useRef(story.stage),root=useRef<THREE.Group>(null),debugAt=useRef(0);
  const fade=useMemo(()=>Array.from({length:6},()=>({current:0})),[]);
  const captureOrbit=useRef(story.view===8?1:0);
  const {camera,size}=useThree();
  useEffect(()=>{target.current=focus.current+wrappedOffset(story.stage,focus.current);},[story.stage,story.view]);
  useFrame((_,dt)=>{
    const elapsed=(performance.now()-story.motion.startedAt)/1000;
    if(story.view===8)focus.current=0;
    else if(story.motion.phase==='exit')focus.current=5*(1-clamp01(elapsed/.75));
    else if(story.motion.phase==='enter')focus.current=0;
    else focus.current=THREE.MathUtils.damp(focus.current,target.current,16,Math.min(dt,.05));
    captureOrbit.current=story.view===8?1:story.motion.phase==='exit'?cubicOut((elapsed-.8)/.3):0;
    if(performance.now()-debugAt.current>70){
      debugAt.current=performance.now();
      (window as unknown as Record<string,unknown>).__PIPELINE_DEBUG__={view:story.view,stage:story.stage,phase:story.motion.phase,elapsed,focus:focus.current,
        acquisitionUUID:root.current?.getObjectByName('pipeline-object-0')?.getObjectByName('turntable_studio_rig_root')?.uuid,
        objects:root.current?.children.map(object=>({index:Number(object.name.split('-').pop()),position:object.position.toArray(),scale:object.scale.x,opacity:object.userData.carouselOpacity})),
        getTargets:()=>root.current?.children.map(object=>{const point=object.getWorldPosition(new THREE.Vector3());point.y+=object.scale.y*.5;point.project(camera);return {index:Number(object.name.split('-').pop()),x:(point.x*.5+.5)*size.width,y:(-.5*point.y+.5)*size.height,opacity:object.userData.carouselOpacity};})};
    }
  });
  return <group ref={root} name="floating-pipeline-carousel">
    <CarouselObject index={0} focus={focus} fade={fade[0]}><Turntable300Ring3D position={[0,0,0]} scale={.78} continuous meshOpacityRef={fade[0]} orbitOpacityRef={captureOrbit} /></CarouselObject>
    <CarouselObject index={1} focus={focus} fade={fade[1]}><CuratedFrames /></CarouselObject>
    <CarouselObject index={2} focus={focus} fade={fade[2]}><SparseInitialization /></CarouselObject>
    <CarouselObject index={3} focus={focus} fade={fade[3]}><WorkstationGPU3D rotation={[.12,-.12,-.05]} scale={.83} /></CarouselObject>
    <CarouselObject index={4} focus={focus} fade={fade[4]}><CompressionDish fade={fade[4]} /></CarouselObject>
    <CarouselObject index={5} focus={focus} fade={fade[5]}><group position={[0,.12,0]}>
      <MobileWebARPhone3D rotation={[-1.02,.12,-.04]} scale={1.05} />
      <Inspectable3D asset="pizza"><ModelAsset3D modelKey="dish_pizza" cloneMaterials position={[0,.98,.25]} rotation={[.2,0,0]} scale={.62} /></Inspectable3D>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,.8,.25]}><ringGeometry args={[.6,.616,64]} /><meshBasicMaterial color="#139579" transparent opacity={.75} /></mesh>
    </group></CarouselObject>
  </group>;
}

export function MathPipelineHandoff({children}:{children:ReactNode}){
  const story=usePipelineStory(),root=useRef<THREE.Group>(null);
  const ghost=story.view===7&&story.motion.phase==='enter'&&story.motion.fromSlide===6;
  useFrame(()=>{if(!root.current)return;const t=(performance.now()-(story.motion.handoffAt??story.motion.startedAt))/400;root.current.visible=!ghost||t<1;root.current.scale.setScalar(ghost?Math.max(.001,1-cubicOut(t)):1);});
  return <group ref={root}><SceneActivity active={!ghost}>{children}</SceneActivity></group>;
}

export function PipelineHandoffCore(){
  const story=usePipelineStory(),ref=useRef<THREE.Mesh>(null);
  const material=useMemo(()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{uAlpha:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float uAlpha;void main(){float r=length((vUv-.5)*2.);float core=exp(-r*r*15.)+exp(-r*r*3.)*.25;gl_FragColor=vec4(.08,.54,.44,core*uAlpha);}'
  }),[]);
  useEffect(()=>()=>material.dispose(),[material]);
  useFrame((_,dt)=>{
    const t=(performance.now()-story.motion.startedAt)/1000;
    const alpha=story.view===7&&story.motion.phase==='enter'?
      (!story.prepared ? .8 : t<.4 ? Math.sin(clamp01(t/.4)*Math.PI/2) : 1-clamp01((t-.4)/.4)):0;
    material.uniforms.uAlpha.value=THREE.MathUtils.damp(material.uniforms.uAlpha.value,alpha,24,Math.min(dt,.05));
    if(ref.current)ref.current.visible=material.uniforms.uAlpha.value>.001;
  });
  return <mesh ref={ref} material={material} position={[0,.1,.8]}><planeGeometry args={[1.1,1.1]} /></mesh>;
}
