import { memo, Suspense, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { SLIDES, type SlideMeta } from '../../data/slides';
import type { PresentationInteractiveState } from '../Scene3D';
import { SceneActivity } from './SceneActivity';
import { ModelAsset3D, preloadSlideAssets } from './ModelAsset3D';
import type { ModelKey } from '../../data/modelManifest';
import type { InspectAsset } from './ModelInspection';
import { usePipelineStory } from './PipelineStory';

interface StageProps {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
}
interface Props {
  slideId: number;
  interactive: PresentationInteractiveState;
  inspection: InspectAsset | null;
  blocked: boolean;
  Stage: ComponentType<StageProps>;
  Inspector: ComponentType<{asset:InspectAsset}>;
  onLoading: (loading:boolean)=>void;
}

const INSPECTORS:InspectAsset[]=['gpu','phone','pizza','pasta','sandwich','menu'];
const ORDER=[2,3,4,5,6,...Array.from({length:12},(_,i)=>i+7),...Array.from({length:6},(_,i)=>201+i),...INSPECTORS.map((_,i)=>101+i)];
const sleepFrame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
type CompiledProgram={program?:WebGLProgram;isReady:()=>boolean};
async function compileStage(gl:THREE.WebGLRenderer,group:THREE.Object3D,camera:THREE.Camera,studio:THREE.Scene) {
  const materials=gl.compile(group as THREE.Scene,camera,studio);
  // Keep stable program references. Three's compileAsync polls a material's mutable
  // currentProgram, which can disappear when navigation replaces a loading material.
  const programs=[...materials].map(material=>(gl.properties.get(material) as {currentProgram?:CompiledProgram}).currentProgram);
  while(programs.some(program=>program?.program&&!program.isReady()))await sleepFrame();
}

/** Compile hidden stages against the same studio lighting, without displaying them. */
function StageWarmup({root,onReady,fade,stageId}:{root:React.RefObject<THREE.Group>;onReady:()=>void;fade:boolean;stageId:number}) {
  const pipeline=usePipelineStory();
  const paused=(pipeline.view===7||pipeline.motion.phase==='arrival')&&stageId!==7;
  const {gl,camera,scene}=useThree();
  const {active:loading}=useProgress();
  const completed=useRef(false);
  useEffect(()=>{
    if(loading||completed.current||paused)return;
    let cancelled=false;
    const timer=window.setTimeout(async()=>{
      if(!root.current||cancelled)return;
      const group=root.current;
      const studio=new THREE.Scene();
      studio.environment=scene.environment;
      studio.environmentIntensity=scene.environmentIntensity;
      studio.fog=scene.fog;
      for(const child of scene.children)if((child as THREE.Light).isLight)studio.add(child.clone());
      const textures=new Set<THREE.Texture>();
      group.traverse(object=>{
        const mesh=object as THREE.Mesh;
        if(!mesh.isMesh)return;
        if((mesh as THREE.InstancedMesh).isInstancedMesh){
          const instanced=mesh as THREE.InstancedMesh;
          if(!instanced.instanceColor)instanced.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(instanced.count*3).fill(1),3);
        }
        for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
          for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);
          if(material instanceof THREE.ShaderMaterial)for(const uniform of Object.values(material.uniforms))if(uniform.value instanceof THREE.Texture)textures.add(uniform.value);
        }
      });
      for(const texture of textures){
        if(cancelled)return;
        if(!texture.isRenderTargetTexture)gl.initTexture(texture);
        await sleepFrame();
      }
      const variants:THREE.Object3D[]=[];
      group.traverse(object=>{if(object.userData.warmVariant)variants.push(object);});
      for(const candidate of variants.length?variants:[group]){
        if(cancelled)return;
        const visible=candidate.visible;
        candidate.visible=true;
        const promise=compileStage(gl,candidate,camera,studio);
        candidate.visible=visible;
        await promise;
        // Warm the SAME tone-mapping/output variant as the presentation. A regular
        // FBO uses linear output and silently leaves the on-screen shader cold.
        const renderWarm = async () => {
          candidate.updateWorldMatrix(true,true);
          const meshes:THREE.Object3D[]=[];
          const localLights:THREE.Light[]=[];
          candidate.traverse(object=>{
            if((object as THREE.Light).isLight){const light=object.clone() as THREE.Light;light.position.setFromMatrixPosition(object.matrixWorld);localLights.push(light);}
            if((object as THREE.Mesh).isMesh||(object as THREE.Points).isPoints||(object as THREE.Line).isLine){
              const copy=object.clone(false);
              copy.visible=true;copy.frustumCulled=false;copy.matrixAutoUpdate=false;copy.matrix.copy(object.matrixWorld);
              meshes.push(copy);
            }
          });
          localLights.forEach(light=>studio.add(light));
          // Small batches yield between geometry uploads and uniform initialization.
          for(let i=0;i<meshes.length;i+=8){
            if(cancelled)break;
            const batch=meshes.slice(i,i+8);batch.forEach(mesh=>studio.add(mesh));
            const viewport=gl.getViewport(new THREE.Vector4()),scissor=gl.getScissor(new THREE.Vector4()),scissorTest=gl.getScissorTest();
            gl.setViewport(0,0,32,32);gl.setScissor(0,0,32,32);gl.setScissorTest(true);
            gl.render(studio,camera);
            gl.setViewport(viewport);gl.setScissor(scissor);gl.setScissorTest(scissorTest);
            gl.render(scene,camera); // Restore the audience's frame before paint.
            batch.forEach(mesh=>studio.remove(mesh));
            await sleepFrame();
          }
          localLights.forEach(light=>studio.remove(light));
          meshes.forEach(object=>{if((object as THREE.InstancedMesh).isInstancedMesh)(object as THREE.InstancedMesh).dispose();});
        };
        await renderWarm();
        // Math II's radiance state contributes one point light during the 400ms
        // handoff. Prepare that lighting variant before the transition as well.
        if(stageId===7&&!cancelled){
          const handoffLight=new THREE.PointLight('#ffd08c',14,6);
          studio.add(handoffLight);
          candidate.visible=true;
          const handoff=compileStage(gl,candidate,camera,studio);candidate.visible=visible;
          await handoff;await renderWarm();studio.remove(handoffLight);
        }
        if(fade){
          const materials=new Map<THREE.Material,boolean>();
          candidate.traverse(object=>{
            const mesh=object as THREE.Mesh;
            if(!mesh.isMesh)return;
            for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
              if(!(material instanceof THREE.MeshStandardMaterial))continue;
              materials.set(material,material.transparent);material.transparent=!material.transparent;material.needsUpdate=true;
            }
          });
          candidate.visible=true;
          const alternate=compileStage(gl,candidate,camera,studio);candidate.visible=visible;
          await alternate;await renderWarm();
          for(const [material,transparent] of materials){material.transparent=transparent;material.needsUpdate=true;}
        }

      }
      if(!cancelled){completed.current=true;onReady();}
    },80);
    return()=>{cancelled=true;window.clearTimeout(timer);};
  },[loading,gl,camera,scene,root,onReady,fade,paused,stageId]);
  return null;
}

const Slot=memo(function Slot({id,active,prepared,slide,interactive,Stage,Inspector,onReady}:{
  id:number;active:boolean;prepared:boolean;slide:SlideMeta;interactive:PresentationInteractiveState;
  Stage:Props['Stage'];Inspector:Props['Inspector'];onReady:(id:number)=>void;
}){
  const root=useRef<THREE.Group>(null);
  const ready=useCallback(()=>onReady(id),[id,onReady]);
  useLayoutEffect(()=>{
    const group=root.current;
    if(!group)return;
    const update=group.updateMatrixWorld;
    group.updateMatrixWorld=function(force){if(this.visible)update.call(this,force);};
    return()=>{group.updateMatrixWorld=update;};
  },[]);
  // Raycaster does not automatically ignore invisible meshes.
  useLayoutEffect(()=>{
    root.current?.traverse(object=>{
      if(!(object as THREE.Mesh).isMesh)return;
      const mesh=object as THREE.Mesh;
      if(!mesh.userData.stageRaycast)mesh.userData.stageRaycast=mesh.raycast;
      mesh.raycast=active&&prepared?mesh.userData.stageRaycast:()=>{};
    });
  },[active,prepared]);
  return <SceneActivity active={active&&prepared}>
    <group ref={root} visible={active&&prepared} name={'cached-stage-'+id} dispose={null}>
      <Suspense fallback={null}>
        {id<=18?<Stage slide={slide} beatTime={0} interactive={interactive} />:
          id<200?<Inspector asset={INSPECTORS[id-101]} />:
          <ModelAsset3D modelKey={('paper_page_'+(id-200)) as ModelKey} />}
        <StageWarmup root={root} onReady={ready} fade={id===4||id===15} stageId={id} />
      </Suspense>
    </group>
  </SceneActivity>;
},(previous,next)=>previous.id===next.id&&previous.active===next.active&&previous.prepared===next.prepared&&(!next.active||previous.interactive===next.interactive));

export const PersistentStages=memo(function PersistentStages({slideId,interactive,inspection,blocked,Stage,Inspector,onLoading}:Props){
  const pipeline=usePipelineStory();
  const [mounted,setMounted]=useState<number[]>([slideId]);
  const [ready,setReady]=useState<Set<number>>(()=>new Set());
  const activeId=inspection?101+INSPECTORS.indexOf(inspection):slideId===8?7:slideId;
  const markReady=useCallback((id:number)=>{
    setReady(previous=>{
    if(previous.has(id))return previous;
    const next=new Set(previous);next.add(id);return next;
    });
    if(id===7)pipeline.onPrepared();
  },[pipeline.onPrepared]);
  useEffect(()=>{
    setMounted(previous=>previous.includes(activeId)?previous:[...previous,activeId]);
  },[activeId]);
  useEffect(()=>{
    if(slideId!==5&&slideId!==6&&slideId!==8)return;
    preloadSlideAssets(6);
    startTransition(()=>setMounted(previous=>previous.includes(7)?previous:[...previous,7]));
  },[slideId]);
  useEffect(()=>{onLoading(!ready.has(activeId)&&activeId!==1&&activeId!==7&&!blocked);},[activeId,ready,onLoading,blocked]);
  useEffect(()=>{
    if(blocked||inspection||slideId===7||pipeline.motion.phase==='arrival'||!ready.has(activeId))return;
    // One stage at a time. Navigation can supersede this queue immediately.
    if(mounted.some(id=>!ready.has(id)))return;
    const next=ORDER.find(id=>!mounted.includes(id));
    if(next===undefined)return;
    const launch=()=>{
      if(next<=18)preloadSlideAssets(next-1);
      startTransition(()=>setMounted(previous=>previous.includes(next)?previous:[...previous,next]));
    };
    const timer=window.setTimeout(launch,350);
    return()=>window.clearTimeout(timer);
  },[mounted,ready,blocked,inspection,slideId,activeId,pipeline.motion.phase]);
  useEffect(()=>{
    (window as unknown as Record<string,unknown>).__STAGE_CACHE__={mounted:mounted.slice(),ready:[...ready],complete:ORDER.every(id=>ready.has(id))};
  },[mounted,ready]);
  return <>{mounted.map(id=><Slot key={id} id={id} active={(id===activeId||(id===6&&activeId===7&&pipeline.motion.phase==='enter'&&pipeline.motion.fromSlide===6))&&!blocked} prepared={ready.has(id)}
    slide={SLIDES[(id<=18?id:slideId)-1]} interactive={interactive}
    Stage={Stage} Inspector={Inspector} onReady={markReady} />)}</>;
});
