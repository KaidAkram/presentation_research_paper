import { publicAsset } from '../publicAsset';
import React, {
  Component,
  ErrorInfo,
  ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Canvas, events, useFrame, useThree } from '@react-three/fiber';
import {
  Shadow,
  OrbitControls,
  useProgress,
} from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ArrowLeft, RotateCcw, ZoomIn, ZoomOut, Move, X } from 'lucide-react';
import { InspectAsset, INSPECTION_INFO, ModelInspectionContext } from './scenes3d/ModelInspection';
import { SlideMeta } from '../data/slides';
import { getProofTargetsForSlide, ProofTargetSpec } from '../data/paperProofTargets';
import { ReconstructionLoop3D, StampSlam3D, ClosingTurntable3D, ImportedProp3D } from './scenes3d/MasterScenes3D';
import { BoldProjection3D, PersistentMathMechanics } from './scenes3d/MathPolish3D';
import { BrightStudioEnvironment } from './scenes3d/BrightStudioEnvironment';
import { PipelineCarousel3D, MathPipelineHandoff, PipelineHandoffCore } from './scenes3d/PipelineCarousel3D';
import { PersistentStages } from './scenes3d/PersistentStages';
import { SceneActivity, useSceneFrame } from './scenes3d/SceneActivity';
import { DeconstructionStage3D, OpticalTestbench3D, ProjectionStage3D, RenderingMechanics3D, ResearchPaperBackdrop3D, VramTelemetry3D } from './scenes3d/ScientificStage3D';
import { GaussianDish3D, SplatVisualMode } from './scenes3d/GaussianDish3D';
import { FallbackStage25D } from './scenes3d/FallbackStage25D';
import {
  BoxingRing3D,
  GoldenScale3D,
  MobileWebARPhone3D,
  PrintedMenu3D,
  WorkstationGPU3D,
} from './scenes3d/HeroProps3D';
import {
  AlphaCompositingRay3D,
  EllipsoidProjectionCone3D,
  SphericalHarmonicsLobes3D,
  ThreeDishTrophies3D,
  Turntable300Ring3D,
  VramTank3D,
} from './scenes3d/StageProps3D';
import {
  preloadSlideAssets,
} from './scenes3d/ModelAsset3D';
import {
  CanvasTimelineDriver,
  dampFactor,
  usePresentationClock,
} from './scenes3d/PresentationTimeline';
import {
  InlineBaselinePaper3D,
  PaperProofStage3D,
} from './scenes3d/PaperProofStage3D';

export type CameraOwnerMode = 'choreography' | 'inspection' | 'proof' | 'overview';

export interface PresentationInteractiveState {
  activePrimitiveParam: 'all' | 'mu' | 'sigma' | 'alpha' | 'sh';
  hoverPrimitiveParam: 'mu' | 'sigma' | 'alpha' | 'sh' | null;
  gaussianStage: 0 | 1 | 2;
  mathStep: 1 | 2 | 3;
  pipelineStage: number;
  shDegree: 0 | 1 | 2 | 3;
  opacityThreshold: number;
  activeDish: number;
  ablationToggles: Record<string, boolean>;
  activeFailureMode: 0 | 1 | 2 | null;
  scaleTilt: number;
  proofOpen: boolean;
  proofTargetIndex: number;
  showFig2Modal: boolean;
}

interface Scene3DProps {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
  modalOpen: boolean;
  cameraResetGen?: number;
  onCloseProof?: () => void;
  onProofSettled: (settled: boolean) => void;
  onWebGLStatusChange?: (active: boolean) => void;
}

interface SlideCamSpec {
  pos: [number, number, number];
  target: [number, number, number];
}

function getBaseSlideCameraSpec(slideId: number): SlideCamSpec {
  switch (slideId) {
    case 1:
    case 18:
      return { pos: [0, 0.12, 6.65], target: [0, 0.04, 0] };
    case 2:
      return { pos: [0, 0.42, 6.4], target: [0, 0.15, 0] };
    case 3:
      return { pos: [0, 1.38, 7.15], target: [0, -0.32, 0] };
    case 7:
      return { pos: [0, 1.12, 6.6], target: [-0.25, -0.1, 0] };
    case 8:
      return { pos: [0, 1.12, 6.6], target: [-0.25, -0.1, 0] };
    case 12:
      return { pos: [0, 2.5, 6.5], target: [0, 0.4, 0] };
    case 13:
      return { pos: [0, 0.12, 5.45], target: [0, 0.0, 0] };
    case 15:
      return { pos: [0, 0.35, 6.6], target: [0, 0.25, 0] };
    case 16:
      return { pos: [0, 0.32, 6.2], target: [0, 0.1, 0] };
    default:
      return { pos: [0, 0.3, 6.2], target: [0, 0, 0] };
  }
}

function getSlideCameraSpec(slideId: number, aspect = 16 / 9): SlideCamSpec {
  const spec = getBaseSlideCameraSpec(slideId);
  // Fit the entire exhibit at laptop and tablet aspect ratios, including its margins.
  spec.pos[2] *= Math.max(1, 1.92 / aspect);
  return spec;
}

function inspectionCamera(asset: InspectAsset, aspect: number): SlideCamSpec {
  const fit = Math.max(1, 1.5 / aspect);
  if (asset === 'sandwich') return { pos: [0, 2.4 * fit, 5.0 * fit], target: [0, 0.55, 0] };
  if (asset === 'pasta') return { pos: [0, 3.65 * fit, 3.5 * fit], target: [0, 0.23, 0] };
  if (asset === 'pizza') return { pos: [0, 2.9 * fit, 4.0 * fit], target: [0, 0.12, 0] };
  return { pos: [0, 0.25 * fit, (asset === 'gpu' ? 5.2 : 4.7) * fit], target: [0, 0, 0] };
}

function InspectionModel({ asset }: { asset: InspectAsset }) {
  if (asset === 'gpu') return <WorkstationGPU3D rotation={[0.1, -0.25, -0.04]} scale={1.16} />;
  if (asset === 'phone') return <MobileWebARPhone3D rotation={[0.03, -0.2, 0]} scale={1.2} />;
  if (asset === 'menu') return <group>
    <PrintedMenu3D position={[0,-.9,0]} scale={1.3} />
    <ImportedProp3D file="panuccis_pizza.glb" position={[-1.8,-.85,.4]} scale={.42} />
    <ImportedProp3D file="club_sandwich_pile.glb" position={[1.8,-.85,.4]} scale={.42} />
  </group>;
  return <GaussianDish3D variant={asset} mode="normal" scale={1.5} rotation={[0,asset === 'sandwich' ? -.52 : 0,0]} rotationSpeed={0} />;
}

/** Single-owner camera rig + OrbitControls + Proof transition coordinator + Telemetry Probe. */
const UnifiedCameraAndTelemetry: React.FC<{
  slideId: number;
  proofOpen: boolean;
  modalOpen: boolean;
  inspection: InspectAsset | null;
  resetView: number;
  zoomRequest: { direction: number; serial: number };
  proofCamRef: React.MutableRefObject<{
    position: THREE.Vector3;
    lookAt: THREE.Vector3;
  }>;
}> = ({ slideId, proofOpen, modalOpen, proofCamRef, inspection, resetView, zoomRequest }) => {
  const { camera, gl, scene, size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const flightStart = useMemo(() => ({ position: new THREE.Vector3(), target: new THREE.Vector3() }), []);
  const flightStartedAt = useRef(performance.now());
  const clockRef = usePresentationClock();
  const lastReplayGenRef = useRef<number>(clockRef.current.replayGen);
  const lastSlideRef = useRef<number>(slideId);
  const lastProofOpenRef = useRef<boolean>(proofOpen);

  const cameraOwnerRef = useRef<CameraOwnerMode>('choreography');
  const flyRemainingRef = useRef<number>(0.8);
  const desiredPos = useMemo(() => new THREE.Vector3(0, 0.3, 6.2), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const currentLookAt = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  // Rolling WebGL frame-time sampler exposed cleanly for runtime verification without React overhead
  const debugTick=useRef(0);
  const frameStatsRef = useRef<{
    samplesMs: number[];
    lastTickMs: number;
  }>({ samplesMs: [], lastTickMs: performance.now() });

  const glAdapterRef = useRef<{ vendor: string; renderer: string }>({
    vendor: 'unknown',
    renderer: 'unknown',
  });

  useEffect(() => {
    try {
      const ctx = gl.getContext();
      const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        glAdapterRef.current = {
          vendor: String(ctx.getParameter(dbg.UNMASKED_VENDOR_WEBGL) ?? 'unknown'),
          renderer: String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? 'unknown'),
        };
      } else {
        glAdapterRef.current = {
          vendor: String(ctx.getParameter(ctx.VENDOR) ?? 'unknown'),
          renderer: String(ctx.getParameter(ctx.RENDERER) ?? 'unknown'),
        };
      }
    } catch {
      // ignore adapter query failures
    }
  }, [gl]);

  useEffect(() => {
    const spec = inspection ? inspectionCamera(inspection, aspect) : getSlideCameraSpec(slideId, aspect);
    desiredPos.set(...spec.pos);
    desiredTarget.set(...spec.target);
    if (!proofOpen) {
      const controls=controlsRef.current;
      if(controls){
        const position=camera.position.clone(),target=controls.target.clone(),damping=controls.enableDamping;
        controls.enabled=false;controls.enableDamping=false;controls.update();
        camera.position.copy(position);controls.target.copy(target);controls.update();controls.enableDamping=damping;
      }
      cameraOwnerRef.current = modalOpen ? 'overview' : 'choreography';
      flyRemainingRef.current = 0.4;
      flightStartedAt.current = performance.now();
    }
  }, [slideId, proofOpen, modalOpen, desiredPos, desiredTarget, inspection, resetView, aspect, camera]);

  useEffect(() => {
    if (!inspection || !zoomRequest.serial) return;
    const controls = controlsRef.current;
    if (!controls) return;
    const offset = camera.position.clone().sub(controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * (zoomRequest.direction > 0 ? 0.84 : 1.19), 2.5, 8 * Math.max(1, 1.5 / aspect)));
    camera.position.copy(controls.target).add(offset); controls.update();
  }, [zoomRequest, inspection, camera, aspect]);

  useFrame((_, rawDelta) => {
    // 1. Track real frame delta stats for telemetry audit
    const nowMs = performance.now();
    const dtMs = Math.min(200, Math.max(0.5, nowMs - frameStatsRef.current.lastTickMs));
    frameStatsRef.current.lastTickMs = nowMs;
    const arr = frameStatsRef.current.samplesMs;
    arr.push(dtMs);
    if (arr.length > 240) arr.shift();

    const prior=(window as unknown as Record<string,any>).__PRESENTATION_DEBUG__;
    if(!prior||prior.slideId!==slideId||prior.inspection!==inspection||prior.proofOpen!==proofOpen||nowMs-debugTick.current>100){
      debugTick.current=nowMs;
    // Update window telemetry helper
    (window as unknown as Record<string, unknown>).__PRESENTATION_DEBUG__ = {
      renderer: 'webgl',
      glVendor: glAdapterRef.current.vendor,
      glRenderer: glAdapterRef.current.renderer,
      cameraOwner: cameraOwnerRef.current,
      inspection,
      slideId,
      proofOpen,
      slideTime: Number(clockRef.current.slideTime.toFixed(4)),
      proofTime: Number(clockRef.current.proofTime.toFixed(4)),
      totalTime: Number(clockRef.current.totalTime.toFixed(4)),
      isPlaying: clockRef.current.isPlaying,
      cameraPos: camera.position.toArray().map((n) => Number(n.toFixed(4))),
      cameraLookAt: currentLookAt.toArray().map((n) => Number(n.toFixed(4))),
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      getPrograms:()=>gl.info.programs?.map(program=>({id:program.id,name:program.name,key:(program as unknown as {cacheKey:string}).cacheKey})),
      frameSamplesCount: arr.length,
      frameSamplesMs: arr.slice(),
      resetPerfSamples: () => {
        arr.length = 0;
      },
      sceneChildrenCount: scene.children.length,
      getPaperBounds: () => {
        const paper=scene.getObjectsByProperty('name','paper_page_5').find(object=>{
          for(let parent:THREE.Object3D|null=object;parent;parent=parent.parent)if(!parent.visible)return false;
          return true;
        });
        if(!paper)return null;
        scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(paper),corners:THREE.Vector3[]=[];
        for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new THREE.Vector3(x,y,z).project(camera));
        const xs=corners.map(p=>(p.x*.5+.5)*size.width),ys=corners.map(p=>(-.5*p.y+.5)*size.height);
        let textureWidth=0;paper.traverse(o=>{const m=(o as THREE.Mesh).material as THREE.MeshStandardMaterial;if(m?.map)textureWidth=Math.max(textureWidth,m.map.image?.width??0);});
        return {x:Math.min(...xs),y:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys),textureWidth};
      },
      getExhibitTargets: () => {
        const targets: Array<{asset:string;x:number;y:number;bounds:number[]}> = [];
        scene.updateMatrixWorld(true);
        scene.traverse((o) => {
          if (!o.name.startsWith('exhibit-hit-')) return;
          for(let parent:THREE.Object3D|null=o;parent;parent=parent.parent)if(!parent.visible)return;
          const box = new THREE.Box3().makeEmpty();
          o.traverse((child) => {
            if (!(child as THREE.Mesh).isMesh || child.userData.pickable === false || child.userData.pickProxy) return;
            let parent: THREE.Object3D | null = child;
            while (parent && parent !== o.parent) { if (!parent.visible) return; parent = parent.parent; }
            const mesh = child as THREE.Mesh;
            if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
              const instanced = mesh as THREE.InstancedMesh; instanced.computeBoundingBox();
              if (instanced.boundingBox) box.union(instanced.boundingBox.clone().applyMatrix4(instanced.matrixWorld));
            } else { mesh.geometry.computeBoundingBox(); if (mesh.geometry.boundingBox) box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)); }
          });
          if (box.isEmpty()) return;
          const center = box.getCenter(new THREE.Vector3()).project(camera);
          const lo = box.min.clone().project(camera), hi = box.max.clone().project(camera);
          targets.push({ asset:String(o.userData.exhibitId),x:(center.x*.5+.5)*size.width,y:(-.5*center.y+.5)*size.height,bounds:[lo.x,lo.y,hi.x,hi.y] });
        }); return targets;
      },
    };

    }

    const dt = Math.min(rawDelta, 0.05);

    // Trigger clean reset flight on Replay button / R key
    if (lastReplayGenRef.current !== clockRef.current.replayGen) {
      lastReplayGenRef.current = clockRef.current.replayGen;
      if (!proofOpen) {
        const spec = inspection ? inspectionCamera(inspection, aspect) : getSlideCameraSpec(slideId, aspect);
        desiredPos.set(...spec.pos);
        desiredTarget.set(...spec.target);
        cameraOwnerRef.current = 'choreography';
        flyRemainingRef.current = 0.4;
        flightStartedAt.current = performance.now();
      }
    }

    if (lastSlideRef.current !== slideId) {
      lastSlideRef.current = slideId;
    }

    // Proof close transition restores camera cleanly back to slide choreography pose
    if (lastProofOpenRef.current && !proofOpen) {
      lastProofOpenRef.current = false;
      const spec = getSlideCameraSpec(slideId, aspect);
      desiredPos.set(...spec.pos);
      desiredTarget.set(...spec.target);
      cameraOwnerRef.current = 'choreography';
      flyRemainingRef.current = 0.4;
      flightStartedAt.current = performance.now();
    } else if (!lastProofOpenRef.current && proofOpen) {
      lastProofOpenRef.current = true;
      cameraOwnerRef.current = 'proof';
    }

    const controls = controlsRef.current;

    if (proofOpen) {
      cameraOwnerRef.current = 'proof';
      if (controls) controls.enabled = false;
      camera.position.copy(proofCamRef.current.position);
      currentLookAt.copy(proofCamRef.current.lookAt);
      camera.lookAt(currentLookAt);
      if (controls) controls.target.copy(currentLookAt);
      return;
    }

    if (modalOpen) {
      cameraOwnerRef.current = 'overview';
      if (controls) controls.enabled = false;
      return;
    }

    if (cameraOwnerRef.current === 'choreography') {
      if (controls) controls.enabled = false;
      if (flyRemainingRef.current >= .4) {
        flightStart.position.copy(camera.position);
        flightStart.target.copy(currentLookAt);
      }
      const progress = THREE.MathUtils.clamp((performance.now() - flightStartedAt.current) / 400, 0, 1);
      // Solve cubic-bezier(.22, 1, .36, 1), including interrupted flights.
      let low = 0, high = 1;
      for (let i = 0; i < 9; i++) {
        const t = (low + high) * .5;
        const x = 3 * (1-t) * (1-t) * t * .22 + 3 * (1-t) * t * t * .36 + t*t*t;
        if (x < progress) low = t; else high = t;
      }
      const eased = 1 - Math.pow(1 - (low + high) * .5, 3);
      camera.position.lerpVectors(flightStart.position, desiredPos, eased);
      currentLookAt.lerpVectors(flightStart.target, desiredTarget, eased);
      camera.lookAt(currentLookAt);
      if (controls) controls.target.copy(currentLookAt);

      // Camera flights follow elapsed time even when a high-DPI frame is slow.
      flyRemainingRef.current = .4 * (1 - progress);
      const dist = camera.position.distanceTo(desiredPos) + currentLookAt.distanceTo(desiredTarget);
      if (flyRemainingRef.current <= 0 || dist < 0.025) {
        camera.position.copy(desiredPos);
        currentLookAt.copy(desiredTarget);
        if (controls) {
          // Flush residual orbit deltas before handing the settled camera back.
          // Disabling event input alone does not clear OrbitControls damping.
          const damping = controls.enableDamping;
          controls.enableDamping = false;
          controls.update();
          camera.position.copy(desiredPos);
          controls.target.copy(desiredTarget);
          controls.update();
          controls.enableDamping = damping;
          controls.enabled = true;
        }
        cameraOwnerRef.current = 'inspection';
      }
    } else {
      // 'inspection' mode: OrbitControls strictly owns camera pose without fighting!
      if (controls) {
        controls.enabled = true;
        currentLookAt.copy(controls.target);
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.05}
      enableZoom={!!inspection}
      minDistance={inspection ? 2.5 : 0.1}
      maxDistance={inspection ? 8 * Math.max(1, 1.5 / aspect) : Infinity}
      enablePan={false}
      rotateSpeed={inspection ? 0.65 : 0.2}
      maxPolarAngle={inspection ? Math.PI * 0.88 : Math.PI * 0.52}
      minPolarAngle={inspection ? 0.12 : Math.PI * 0.40}
      maxAzimuthAngle={inspection ? Infinity : 0.13}
      minAzimuthAngle={inspection ? -Infinity : -0.13}
    />
  );
};

function OpeningStage3D(){
  const left=useRef<THREE.Group>(null),right=useRef<THREE.Group>(null),clock=usePresentationClock();
  useSceneFrame(()=>{
    const t=Math.min(1,clock.current.slideTime/1.55),ease=1-Math.pow(1-t,3);
    if(left.current)left.current.position.x=THREE.MathUtils.lerp(-3.35,-2.95,ease);
    if(right.current)right.current.position.x=THREE.MathUtils.lerp(3.35,3.05,ease);
  });
  return <group>
    <group ref={left} position={[-3.35,0,0]}><WorkstationGPU3D position={[0,.05,.35]} rotation={[.12,.22,-.08]} scale={.68} /></group>
    <group ref={right} position={[3.35,0,0]}><MobileWebARPhone3D position={[0,.04,.35]} rotation={[.035,-.2,.045]} scale={.98} dishVariant="pizza" maxSplats={2200} /></group>
  </group>;
}

const visibleEvents:typeof events=(state)=>({
  ...events(state),
  filter:(intersections)=>intersections.filter(hit=>{
    for(let object:THREE.Object3D|null=hit.object;object;object=object.parent){
      if(!object.visible&&!(object===hit.object&&object.userData.pickProxy))return false;
    }
    return true;
  }),
});

const SlideStageContent: React.FC<{
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
}> = ({ slide, beatTime, interactive }) => {
  const id = slide.id;
  const clockRef = usePresentationClock();

  // Slide 1 & 18: Bookend Cobalt Creation-of-Adam Framing (protected center headline lane!)
  if (id === 18) return <ClosingTurntable3D />;
  if (id === 1) return <OpeningStage3D />;

  // Slide 2: Printed Menu -> Reconstructed Pizza on Studio Plinth -> WebAR Smartphone
  if (id === 2) {
    return (
      <group position={[0, 0.58, 0]}>
        <PrintedMenu3D
          position={[-2.95, -0.18, 0.0]}
          rotation={[0.06, 0.34, 0.0]}
          scale={0.82}
        />

        <group position={[0, -0.05, 0]}>
          <GaussianDish3D
            variant="pizza"
            mode="normal"
            scale={0.94}
            rotation={[0.58, 0, 0]}
            maxSplats={2400}
            position={[0, 0, 0]}
          />
        </group>

        <MobileWebARPhone3D
          position={[2.95, 0.35, 0]}
          rotation={[0.05, -0.35, 0]}
          scale={0.64}
          dishVariant="pizza"
          maxSplats={1800}
        />
      </group>
    );
  }

  // Slide 3: Resource Constraints Boxing Arena (deck surface sits at world y = -1.68 + 0.54 = -1.14)
  if (id === 3) {
    return (
      <group>
        <OpticalTestbench3D />
        <WorkstationGPU3D
          position={[-2.35, -0.37, 0.15]}
          rotation={[0.08, 0.44, 0]}
          scale={0.68}
        />
        <GaussianDish3D
          variant="pizza"
          mode="normal"
          position={[.25, -.72, .2]}
          scale={0.68}
          maxSplats={2200}
        />
        <MobileWebARPhone3D
          position={[2.5, -.12, 0.15]}
          rotation={[0.04, -0.44, 0]}
          scale={0.61}
          dishVariant="pizza"
          maxSplats={1800}
        />
      </group>
    );
  }

  // Researcher-controlled point / covariance / Gaussian deconstruction.
  if (id === 4) {
    const parameter=interactive.hoverPrimitiveParam ?? interactive.activePrimitiveParam;
    const stage=parameter==='mu'?0:parameter==='sigma'?1:interactive.gaussianStage;
    return <ReconstructionLoop3D stage={stage} parameter={parameter} />;
  }
  if (id === 5) return <BoldProjection3D />;
  if (id === 6) return <MathPipelineHandoff><PersistentMathMechanics step={interactive.mathStep} /></MathPipelineHandoff>;

  // A single acquisition rig remains mounted across the carousel and capture slide.
  if (id === 7) return <PipelineCarousel3D />;
  if (id === 8) return null;

  // Slide 9: 8 GB GPU VRAM Budget
  if (id === 9) {
    const uint8On = interactive.ablationToggles.uint8 !== false;
    return (
      <group>
        <VramTelemetry3D optimized={uint8On} />
        <WorkstationGPU3D
          position={[-3.23, -.7, .5]}
          rotation={[0.24, 0.24, 0]}
          scale={0.26}
          oomWarning={!uint8On}
        />
      </group>
    );
  }

  // Slide 10: Two-Stage Compression (Left Cards + Right Large Sandwich Pruning & SH Lobes)
  if (id === 10) {
    return (
      <group position={[2.28, -0.28, 0]}>
        <SphericalHarmonicsLobes3D
          degree={interactive.shDegree}
          position={[0.0, 1.24, -0.25]}
        />
        <GaussianDish3D
          variant="sandwich"
          mode="pruning"
          shDegree={interactive.shDegree}
          opacityThreshold={interactive.opacityThreshold}
          scale={1.12}
          rotation={[0.14, 0, 0]}
          rotationSpeed={0.28}
          maxSplats={5500}
        />
      </group>
    );
  }

  // Slide 11: Experiment 1 - Iterations vs Hedgehog Overfitting
  if (id === 11) {
    const spikeMode: SplatVisualMode =
      (clockRef.current.slideTime || beatTime) > 2.0 ? 'hedgehog' : 'normal';
    return (
      <group><StampSlam3D /><group position={[2.25, -0.22, 0.15]}>
        <GaussianDish3D
          variant="pasta"
          mode="normal"
          hedgehogOverlay
          scale={1.16}
          rotation={[0.5, 0, 0]}
          rotationSpeed={0.32}
          maxSplats={5500}
        />
      </group></group>
    );
  }

  // Slide 12: Production Results Three-Dish Trophy Exhibition Band
  if (id === 12) {
    if (interactive.showFig2Modal) return null;
    return (
      <group position={[0, 0.88, 0]}>
        <ThreeDishTrophies3D activeDish={interactive.activeDish} />
      </group>
    );
  }

  if (id === 13) return <group>
    <InlineBaselinePaper3D position={[-2.35,.08,.05]} rotation={[-.03,.12,.01]} scale={.82} />
    {(['pasta','pizza','sandwich'] as const).map((variant,i)=><GaussianDish3D key={variant} variant={variant} mode="mesh" position={[-2.62+i*.78,-1.52,.7]} rotation={[.4,0,0]} scale={.28} rotationSpeed={.06} />)}
  </group>;

  // Slide 14: Systematic Ablation (Live Reactive Pasta Dish + GPU Indicator on Right)
  if (id === 14) {
    const noMask = interactive.ablationToggles.mask === false;
    const noLpips = interactive.ablationToggles.lpips === false;
    const noUint8 = interactive.ablationToggles.uint8 === false;
    const noCompress = interactive.ablationToggles.compress === false;

    const mode: SplatVisualMode = noMask
      ? 'ballooning'
      : noLpips
      ? 'hedgehog'
      : noCompress
      ? 'pruning'
      : 'normal';

    return (
      <group position={[2.32, -0.18, 0]}>
        <WorkstationGPU3D
          position={[0.0, 1.44, -0.35]}
          rotation={[0.2, -0.25, 0]}
          scale={0.45}
          oomWarning={noUint8}
        />
        <GaussianDish3D
          variant="pasta"
          mode={mode}
          shDegree={noCompress ? 3 : 2}
          opacityThreshold={noCompress ? 0.0 : 0.014}
          scale={1.18}
          rotation={[.42,0,0]}
          rotationSpeed={0.3}
          maxSplats={5500}
        />
      </group>
    );
  }

  // Slide 15: Three Failure Mode Dioramas cleanly in Upper Band
  if (id === 15) {
    return (
      <group position={[0, 0.64, 0]} rotation={[.42,0,0]}>
        <GaussianDish3D
          variant="pizza"
          mode="sparse"
          meshMixOverride={.62}
          position={[-2.92, 0, 0]}
          scale={interactive.activeFailureMode === 0 ? 0.84 : 0.72}
          rotationSpeed={0.14}
          maxSplats={1900}
        />
        <GaussianDish3D
          variant="pasta"
          mode="ballooning"
          position={[0, 0, 0]}
          scale={interactive.activeFailureMode === 1 ? 0.84 : 0.72}
          rotationSpeed={0.3}
          maxSplats={1900}
        />
        <GaussianDish3D
          variant="sandwich"
          mode="hedgehog"
          position={[2.92, 0, 0]}
          scale={interactive.activeFailureMode === 2 ? 0.84 : 0.72}
          rotationSpeed={0.35}
          maxSplats={1900}
        />
      </group>
    );
  }

  if (id === 17) return <ResearchPaperBackdrop3D />;
  return null;
};

const StageLoadingBadge: React.FC<{visible:boolean;force:boolean}> = ({visible,force}) => {
  const { active, progress } = useProgress();
  if (!visible || (!active && !force)) return null;
  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-[62] -translate-x-1/2">
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3.5 py-1 font-mono text-[13.8px] font-medium text-blue-700 shadow-sm">
        <span className="h-2 w-2 animate-ping rounded-full bg-sky-400" />
        <span>Streaming 3D assets · {Math.round(progress)}%</span>
      </div>
    </div>
  );
};

function isWebGLAvailable(): boolean {
  return typeof window!=='undefined'&&('WebGL2RenderingContext' in window||'WebGLRenderingContext' in window);
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode; onErrorDetected?: () => void },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode; onErrorDetected?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    this.props.onErrorDetected?.();
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export const Scene3D: React.FC<Scene3DProps> = ({
  slide,
  beatTime,
  interactive,
  modalOpen,
  cameraResetGen = 0,
  onCloseProof,
  onProofSettled,
  onWebGLStatusChange,
}) => {
  const isLight = slide.theme === 'studio' || slide.theme === 'white';
  const webglInitial = useMemo(() => isWebGLAvailable(), []);
  const [contextLost, setContextLost] = useState(false);
  const [inspection, setInspection] = useState<InspectAsset | null>(null);
  const [hovered, setHovered] = useState<InspectAsset | null>(null);
  const [modelMenu, setModelMenu] = useState(false);
  const [stageLoading,setStageLoading]=useState(false);
  const [resetView, setResetView] = useState(0);
  const [zoomRequest, setZoomRequest] = useState({ direction: 0, serial: 0 });
  const closeInspectionRef = useRef<HTMLButtonElement>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);
  const openInspection = useCallback((asset: InspectAsset) => { setInspection(asset); setHovered(null); setModelMenu(false); }, []);
  useEffect(() => { setInspection(null); setHovered(null); setModelMenu(false); }, [slide.id, interactive.proofOpen]);
  useEffect(() => {
    if (!inspection) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeInspectionRef.current?.focus();
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        const buttons = Array.from(inspectorRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); setInspection(null); }
      else if (event.key.toLowerCase() === 'r') { event.preventDefault(); event.stopImmediatePropagation(); setResetView((v) => v + 1); }
      else if (event.key === '+' || event.key === '=') { event.preventDefault(); setZoomRequest((v) => ({ direction: 1, serial: v.serial + 1 })); }
      else if (event.key === '-') { event.preventDefault(); setZoomRequest((v) => ({ direction: -1, serial: v.serial + 1 })); }
      else if (['ArrowRight', 'ArrowLeft', 'PageUp', 'PageDown', ' ', '1', '2', '3', '4', 'g', 'o', '?', 'a', 'd', 'k'].includes(event.key.toLowerCase()) || event.key.startsWith('Arrow') || event.key.startsWith('Page')) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', keys, true);
    return () => { window.removeEventListener('keydown', keys, true); previousFocus?.focus(); document.body.style.cursor = ''; };
  }, [inspection]);

  const availableModels: InspectAsset[] = slide.id === 1 || slide.id === 18 ? ['gpu', 'phone']
    : slide.id === 2 ? ['menu', 'pizza', 'phone']
    : slide.id === 7 ? ['gpu', 'phone', 'pizza', 'sandwich']
    : slide.id === 12 ? ['pizza', 'pasta', 'sandwich']
    : slide.id === 3 ? ['gpu', 'pizza', 'phone'] : [];

  const webglActive = webglInitial && !contextLost;
  const inspectionContext=useMemo(()=>({active:inspection,open:openInspection,hovered,setHovered}),[inspection,openInspection,hovered]);

  useEffect(() => {
    onWebGLStatusChange?.(webglActive);
  }, [webglActive, onWebGLStatusChange]);

  const slideIndex = slide.id - 1;

  // Reuse the finite six-page loader cache across navigation and preload neighboring assets.
  useEffect(() => {
    if (!webglActive) return;
    preloadSlideAssets(slideIndex);

  }, [slideIndex, slide.id, webglActive]);

  const proofCamRef = useRef<{
    position: THREE.Vector3;
    lookAt: THREE.Vector3;
  }>({
    position: new THREE.Vector3(0, 0, 5),
    lookAt: new THREE.Vector3(0, 0, 0),
  });

  const proofTargets: ProofTargetSpec[] = useMemo(
    () => getProofTargetsForSlide(slide.id),
    [slide.id]
  );
  const activeProofTarget =
    proofTargets[interactive.proofTargetIndex] ?? proofTargets[0] ?? null;

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 1.1;
      gl.outputColorSpace = THREE.SRGBColorSpace;
      gl.debug.checkShaderErrors = import.meta.env.DEV;
      gl.shadowMap.type = THREE.PCFSoftShadowMap;
      const canvas = gl.domElement;
      canvas.dataset.r3fStage = 'true';

      const onLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onRestored = () => {
        setContextLost(false);
      };
      canvas.addEventListener('webglcontextlost', onLost, false);
      canvas.addEventListener('webglcontextrestored', onRestored, false);
    },
    []
  );

  const fallback = (
    <FallbackStage25D
      slide={slide}
      beatTime={beatTime}
      interactive={interactive}
    />
  );

  if (!webglActive) {
    return fallback;
  }

  return (
    <WebGLErrorBoundary
      fallback={fallback}
      onErrorDetected={() => setContextLost(true)}
    >
      <ModelInspectionContext.Provider value={inspectionContext}>
      <div className={`fixed inset-0 ${inspection ? 'z-[70] model-studio' : slide.id===11&&beatTime>=5.35&&beatTime<7.15 ? 'z-[40] pointer-events-none' : 'z-[10]'}`} ref={inspectorRef}
        role={inspection ? 'dialog' : undefined} aria-modal={inspection ? true : undefined} aria-label={inspection ? `${INSPECTION_INFO[inspection].title} model viewer` : undefined}>
        <StageLoadingBadge visible={stageLoading||!!inspection||interactive.proofOpen} force={stageLoading} />
        <Canvas
          shadows={false}
          events={visibleEvents}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.3, 6.2], fov: 42, near: 0.1, far: 60 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
          }}
          onCreated={handleCreated}
          onPointerMissed={() => { if (interactive.proofOpen) onCloseProof?.(); }}
        >
          <CanvasTimelineDriver />
          <PipelineHandoffCore />

          {/* Calibrated 3-point + Rim Studio Lighting Rig */}
          <ambientLight intensity={.24} />
          <directionalLight
            position={[4.5, 6.5, 5.2]}
            intensity={interactive.proofOpen ? .8 : 1.45}
            color="#fff2e3"
            castShadow={false}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={1}
            shadow-camera-far={22}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={6}
            shadow-camera-bottom={-6}
            shadow-bias={-0.0005}
          />
          <directionalLight
            position={[-5.2, 3.0, 2.5]}
            intensity={interactive.proofOpen ? .4 : .58}
            color="#e5ecf4"
          />
          <directionalLight
            position={[0.5, 2.8, -5.0]}
            intensity={interactive.proofOpen ? .35 : .8}
            color="#e6efff"
          />

          <UnifiedCameraAndTelemetry
            slideId={slide.id}
            proofOpen={interactive.proofOpen && !!activeProofTarget}
            modalOpen={modalOpen}
            proofCamRef={proofCamRef}
            inspection={inspection}
            resetView={resetView + cameraResetGen}
            zoomRequest={zoomRequest}
          />

          <PersistentStages slideId={slide.id} interactive={interactive} inspection={inspection}
            blocked={interactive.proofOpen||modalOpen} Stage={SlideStageContent} Inspector={InspectionModel} onLoading={setStageLoading} />
          <SceneActivity active={interactive.proofOpen}>
            <group visible={interactive.proofOpen}>
              <Suspense fallback={null}>
                {activeProofTarget&&<PaperProofStage3D target={activeProofTarget} cameraRefOutput={proofCamRef} onEvidenceSettled={onProofSettled} />}
              </Suspense>
            </group>
          </SceneActivity>
          {!interactive.proofOpen&&<Shadow position={inspection&&['pizza','pasta','sandwich'].includes(inspection)?[0,.003,0]:[0,-1.86,0]} scale={inspection? [3.8,3.8,1]:[11,11,1]} color="#253247" opacity={.23} colorStop={.24} />}

          {/* Local studio reflections for glass, metal and ceramic. */}
          <BrightStudioEnvironment />
        </Canvas>
        {inspection ? <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-6 p-5 sm:p-9">
            <div className="max-w-sm">
              <button ref={closeInspectionRef} onClick={() => setInspection(null)} className="studio-button pointer-events-auto mb-7" aria-label="Close model viewer"><ArrowLeft size={15} /> Back to presentation <span className="ml-3 text-slate-900">ESC</span></button>
              <p className="font-mono text-[12.5px] tracking-[0.2em] text-blue-700">{INSPECTION_INFO[inspection].eyebrow}</p>
              <h2 className="mt-2 font-display text-2xl tracking-tight text-slate-900 sm:text-3xl">{INSPECTION_INFO[inspection].title}</h2>
              <p className="mt-3 max-w-[275px] text-xs leading-relaxed text-slate-500">{INSPECTION_INFO[inspection].description}</p>
            </div>
            <span className="hidden font-mono text-[12.5px] tracking-widest text-slate-900 sm:block">INTERACTIVE EXHIBIT</span>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-7 flex flex-col items-center gap-4">
            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 p-1.5 shadow-2xl">
              <button className="studio-button" aria-label="Zoom in" onClick={() => setZoomRequest((v) => ({ direction: 1, serial: v.serial + 1 }))}><ZoomIn size={17} /><span className="hidden sm:inline">Zoom in</span></button>
              <button className="studio-button" aria-label="Zoom out" onClick={() => setZoomRequest((v) => ({ direction: -1, serial: v.serial + 1 }))}><ZoomOut size={17} /><span className="hidden sm:inline">Zoom out</span></button>
              <span className="mx-1 h-5 w-px bg-slate-50" />
              <button className="studio-button" onClick={() => setResetView((v) => v + 1)} aria-label="Reset model view"><RotateCcw size={15} /> Reset view</button>
            </div>
            <p className="flex items-center gap-2 font-mono text-[12.5px] text-slate-500"><Move size={12} /> Drag to rotate · Scroll or pinch to zoom · R to reset</p>
            <a href={publicAsset('/models/ATTRIBUTION.md')} target="_blank" rel="noreferrer" className="pointer-events-auto text-[12.5px] text-slate-600 underline">3D asset credits</a>
          </div>
        </> : !interactive.proofOpen && !modalOpen && availableModels.length > 0 && createPortal(<div className={`pointer-events-auto fixed right-5 z-[45] sm:right-8 ${slide.id === 3 ? 'top-4' : 'top-[92px]'}`}>
          {modelMenu && <div className="absolute right-0 top-full mt-2 min-w-[195px] rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-2xl backdrop-blur-xl">
            {availableModels.map((asset) => <button key={asset} onClick={() => openInspection(asset)} className="flex w-full rounded-xl px-3 py-2.5 text-left text-xs text-slate-900 transition hover:bg-slate-50 focus-visible:bg-slate-50" aria-label={`Inspect ${asset} model`}>{INSPECTION_INFO[asset].title}<span className="ml-auto pl-4 text-slate-900">↗</span></button>)}
          </div>}
          <button onClick={() => setModelMenu((v) => !v)} aria-label="Inspect models" aria-expanded={modelMenu} className="studio-button border border-slate-200 bg-white/95 shadow-lg backdrop-blur-xl"><Move size={13} /> Inspect models {modelMenu ? <X size={12} /> : <span className="text-slate-900">↗</span>}</button>
        </div>, document.body)}
        {hovered && !inspection && <div className="pointer-events-none absolute bottom-[115px] left-1/2 -translate-x-1/2 rounded-full border border-slate-200 bg-white/95 px-4 py-2 text-[13.8px] text-slate-900 shadow-xl">Click to explore · {INSPECTION_INFO[hovered].title}</div>}
      </div>
      </ModelInspectionContext.Provider>
    </WebGLErrorBoundary>
  );
};
