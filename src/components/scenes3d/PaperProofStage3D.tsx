import { Line } from './StableLine';
import { useSceneFrame as useFrame } from './SceneActivity';
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';

import * as THREE from 'three';
import { getPaperModelKey } from '../../data/modelManifest';
import {
  NormalizedUvRect,
  PAPER_PAGE_H,
  PAPER_PAGE_W,
  paperCurlZ,
  paperUvToLocal,
  ProofTargetSpec,
} from '../../data/paperProofTargets';
import { ModelAsset3D, NodeMap } from './ModelAsset3D';
import { dampFactor, usePresentationClock } from './PresentationTimeline';

const HIGHLIGHT_VERT = /* glsl */ `
  varying vec2 vStripUv;
  void main() {
    vStripUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HIGHLIGHT_FRAG = /* glsl */ `
  uniform float uSweep;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vStripUv;
  void main() {
    float edge = 1.0 - smoothstep(uSweep - 0.06, uSweep + 0.02, vStripUv.x);
    if (edge <= 0.005) discard;
    // Slight vibrant border outline so highlight looks like ink-friendly marker stroke
    float borderV = smoothstep(0.0, 0.08, vStripUv.y) * smoothstep(1.0, 0.92, vStripUv.y);
    float alpha = uOpacity * edge * (0.85 + 0.15 * borderV);
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export const CurvedHighlightStrip: React.FC<{
  rect: NormalizedUvRect;
  sweep: number; // 0..1
  opacity?: number;
  color?: string;
}> = ({ rect, sweep, opacity = 0.28, color = '#4ADE80' }) => {
  const [u0, v0, u1, v1] = rect;

  const geometry = useMemo(() => {
    const nu = 22;
    const nv = 6;
    const count = (nu + 1) * (nv + 1);
    const positions = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const indices: number[] = [];

    let p = 0;
    let tIdx = 0;
    for (let r = 0; r <= nv; r++) {
      const tr = r / nv;
      const v = v0 + (v1 - v0) * tr;
      for (let c = 0; c <= nu; c++) {
        const sc = c / nu;
        const u = u0 + (u1 - u0) * sc;
        const [x, y, z] = paperUvToLocal(u, v, 0.0032);
        positions[p++] = x;
        positions[p++] = y;
        positions[p++] = z;
        uvs[tIdx++] = sc;
        uvs[tIdx++] = tr;
      }
    }

    const cols = nu + 1;
    for (let r = 0; r < nv; r++) {
      for (let c = 0; c < nu; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const cc = a + cols;
        const d = cc + 1;
        indices.push(a, cc, b, b, cc, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }, [u0, v0, u1, v1]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HIGHLIGHT_VERT,
        fragmentShader: HIGHLIGHT_FRAG,
        uniforms: {
          uSweep: { value: sweep },
          uOpacity: { value: opacity },
          uColor: { value: new THREE.Color(color) },
        },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.FrontSide,
      }),
    [color]
  );

  useEffect(() => {
    material.uniforms.uSweep.value = sweep;
    material.uniforms.uOpacity.value = opacity;
  }, [material, sweep, opacity]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return <mesh geometry={geometry} material={material} renderOrder={6} />;
};

function ProofFrame({rect}: {rect:NormalizedUvRect}) {
  const points=useMemo(()=>{const [u0,v0,u1,v1]=rect;const p:[number,number,number][]=[];
    for(let i=0;i<=24;i++)p.push(paperUvToLocal(u0+(u1-u0)*i/24,v0,.014));
    for(let i=1;i<=12;i++)p.push(paperUvToLocal(u1,v0+(v1-v0)*i/12,.014));
    for(let i=1;i<=24;i++)p.push(paperUvToLocal(u1-(u1-u0)*i/24,v1,.014));
    for(let i=1;i<=12;i++)p.push(paperUvToLocal(u0,v1-(v1-v0)*i/12,.014));return p;
  },[rect]);
  return <Line points={points} color="#10b981" lineWidth={1.1} transparent opacity={.82} depthTest={false} renderOrder={10} />;
}

interface PaperProofStage3DProps {
  target: ProofTargetSpec;
  cameraRefOutput?: React.MutableRefObject<{
    position: THREE.Vector3;
    lookAt: THREE.Vector3;
  }>;
  onEvidenceSettled?: (settled: boolean) => void;
}

export const PaperProofStage3D: React.FC<PaperProofStage3DProps> = ({
  target,
  cameraRefOutput,
  onEvidenceSettled,
}) => {
  const { size, camera, controls } = useThree();
  const clockRef = usePresentationClock();
  const paperGroupRef = useRef<THREE.Group>(null);
  const handGroupRef = useRef<THREE.Group>(null);
  const tipLocalRef = useRef<THREE.Vector3>(new THREE.Vector3(0.1223, 0.9935, -0.0308));
  const stripSweepRef = useRef<number>(0);
  const settledReportedRef = useRef<boolean>(false);
  const localFlightStartRef = useRef<number>(0);
  const lastTargetIdRef = useRef<string>(target.id);

  // Subtle physical paper presentation orientation
  const paperEuler = useMemo(() => new THREE.Euler(-0.025, 0.035, 0), []);
  const paperQuat = useMemo(() => new THREE.Quaternion().setFromEuler(paperEuler), [paperEuler]);
  const handScale = 0.64;

  // Reset local sweep & flight cleanly whenever user switches between Paper Targets (e.g., Slide 12 Table VI <-> Fig. 2)
  useEffect(() => {
    localFlightStartRef.current = clockRef.current.proofTime;
    settledReportedRef.current = false;
    onEvidenceSettled?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.id]);

  // Precompute focus camera target in world coordinates matching viewport aspect cleanly
  const { focusCenterWorld, focusCamWorld } = useMemo(() => {
    const [u0, v0, u1, v1] = target.focusRect;
    const cu = 0.5 * (u0 + u1);
    const cv = 0.5 * (v0 + v1);
    const [lx, ly, lz] = paperUvToLocal(cu, cv, 0);
    const center = new THREE.Vector3(lx, ly, lz).applyQuaternion(paperQuat);

    const rw = Math.max((u1 - u0) * PAPER_PAGE_W, 0.25);
    const rh = Math.max((v1 - v0) * PAPER_PAGE_H, 0.2);

    const persp = camera as THREE.PerspectiveCamera;
    const fovRad = THREE.MathUtils.degToRad(persp.fov || 42);
    const tanHalfY = Math.tan(fovRad * 0.5);
    const aspect = Math.max(size.width / Math.max(size.height, 1), 0.75);

    const distV = (rh * 0.5) / (tanHalfY * 0.54);
    const distH = (rw * 0.5) / (tanHalfY * aspect * 0.66);
    const dist = THREE.MathUtils.clamp(Math.max(distV, distH), 1.36, 4.1);

    const forwardOut = new THREE.Vector3(0, 0, 1).applyQuaternion(paperQuat);
    const camPos = center.clone().addScaledVector(forwardOut, dist);
    // Tiny vertical offset so top proof bar and bottom callout card stay clear
    camPos.y -= 0.03;

    return { focusCenterWorld: center, focusCamWorld: camPos };
  }, [target, paperQuat, size.width, size.height, camera]);

  const overviewCamPos = useMemo(() => camera.position.clone(), [target.id]);
  const overviewLookAt = useMemo(() => (controls as unknown as { target?: THREE.Vector3 })?.target?.clone() ?? new THREE.Vector3(0,0,0), [target.id]);
  useLayoutEffect(() => {
    if (cameraRefOutput) {
      cameraRefOutput.current.position.copy(overviewCamPos);
      cameraRefOutput.current.lookAt.copy(overviewLookAt);
    }
    return () => { delete (window as unknown as Record<string,unknown>).__PAPER_PROOF_DEBUG__; };
  }, [target.id, cameraRefOutput, overviewCamPos, overviewLookAt]);
  const isRightMargin = target.pointerTargetUv[0] >= 0.85;
  const handQuat = useMemo(
    () =>
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0.16, isRightMargin ? -0.26 : 0.26, target.pointerRollRad)
      ),
    [target.pointerRollRad, isRightMargin]
  );

  const handleHandReady = useMemo(
    () => (nodes: NodeMap) => {
      if (nodes.index_tip) {
        tipLocalRef.current.copy(nodes.index_tip.position);
      }
    },
    []
  );

  // Use Refs for smooth child strip shader updates without full React re-renders
  const stripMatGroupRef = useRef<THREE.Group>(null);

  useFrame((_, rawDelta) => {
    if (lastTargetIdRef.current !== target.id) {
      lastTargetIdRef.current = target.id;
      localFlightStartRef.current = clockRef.current.proofTime;
    }

    const pt = Math.max(0, clockRef.current.proofTime - localFlightStartRef.current);
    (window as unknown as Record<string,unknown>).__PAPER_PROOF_DEBUG__ = { targetId:target.id,page:target.page,focusRect:target.focusRect,highlightRects:target.highlightRects,flightTime:pt,settled:pt>=.65 };
    const dt = Math.min(rawDelta, 0.05);

    // Phase 1 (0.0 .. 0.65 s): Fly smoothly from Overview page framing -> target rect
    const flyT = THREE.MathUtils.clamp(pt / 0.65, 0, 1);
    const easeFly = 1 - Math.pow(1 - flyT, 3);

    if (cameraRefOutput) {
      cameraRefOutput.current.position.lerpVectors(overviewCamPos, focusCamWorld, easeFly);
      cameraRefOutput.current.lookAt.lerpVectors(overviewLookAt, focusCenterWorld, easeFly);
    }

    // Phase 2 (0.25 .. 0.25 + sweepDuration): Approach hand + glide index_tip & lime sweep
    const sweepStart = 0.06;
    const sweepProgress = THREE.MathUtils.clamp(
      (pt - sweepStart) / Math.max(target.sweepDurationSec, 0.25),
      0,
      1
    );
    const easeSweep = 1 - Math.pow(1 - sweepProgress, 3);
    stripSweepRef.current = easeSweep;

    // Update all CurvedHighlightStrip uniforms directly via traverse for zero GC/rerender cost
    if (stripMatGroupRef.current) {
      stripMatGroupRef.current.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material as THREE.ShaderMaterial;
          if (mat?.uniforms?.uSweep) {
            mat.uniforms.uSweep.value = easeSweep;
          }
        }
      });
    }

    // Report evidence settled after sweep > 75% so floating result card reveals after page highlight
    if (!settledReportedRef.current && pt >= .65) {
      settledReportedRef.current = true;
      onEvidenceSettled?.(true);
    }

    // Position articulated robotic pointer hand so exact index_tip lands next to pointerTargetUv
    if (handGroupRef.current) {
      const [pu, pv] = target.pointerTargetUv;
      const [tx, ty, tz] = paperUvToLocal(pu, pv, 0.042);

      // Gentle entrance from outside-left margin, settling right beside row without occluding text
      const approach = THREE.MathUtils.clamp(pt / 0.45, 0, 1);
      const easeApproach = 1 - Math.pow(1 - approach, 3);
      const idleBob = clockRef.current.isPlaying ? Math.sin(pt * 2.2) * 0.008 : 0;

      const approachSign = isRightMargin ? 1 : -1;
      const destTip = new THREE.Vector3(
        tx + approachSign * (1 - easeApproach) * 0.42,
        ty - (1 - easeApproach) * 0.30 + idleBob,
        tz + (1 - easeApproach) * 0.38
      );

      const rotatedScaledTip = tipLocalRef.current
        .clone()
        .multiplyScalar(handScale)
        .applyQuaternion(handQuat);
      const desiredRootPos = destTip.clone().sub(rotatedScaledTip);

      handGroupRef.current.position.lerp(desiredRootPos, dampFactor(14, Math.max(dt, 0.016)));
      handGroupRef.current.quaternion.slerp(handQuat, dampFactor(14, Math.max(dt, 0.016)));
    }
  });

  const modelKey = getPaperModelKey(target.page);

  return (
    <group position={[0, 0, 0]}>
      {/* Physical Paper Stack & Curled Active Leaf */}
      <group ref={paperGroupRef} rotation={paperEuler}>
        <ModelAsset3D
          modelKey="research_paper_stack"
          position={[0, 0, -0.006]}
          castShadow
          receiveShadow
        />
        <ModelAsset3D modelKey={modelKey} castShadow receiveShadow />

        <group ref={handGroupRef} name="proof-robot-pointer">
          <ModelAsset3D modelKey="pointer_hand" scale={handScale} onReady={handleHandReady} castShadow />
        </group>
        {/* Conformal Lime-Green Marker Strips attached cleanly to paperCurlZ */}
        <ProofFrame rect={target.focusRect} />
        <group ref={stripMatGroupRef}>
          {target.highlightRects.map((rect, idx) => (
            <CurvedHighlightStrip
              key={`${target.id}-${idx}`}
              rect={rect}
              sweep={0}
              opacity={idx === 1 ? .16 : .10}
            />
          ))}
        </group>


      </group>
    </group>
  );
};

/** Physical Page-5 Evidence Hero for Slide 13 baseline comparison (no fallback box, real page_5 + stack + hand). */
export const InlineBaselinePaper3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}> = ({ position = [-2.05, 0.05, 0.1], rotation = [-0.03, 0.22, 0.01], scale = 1.0 }) => {
  const clockRef = usePresentationClock();
  const handGroupRef = useRef<THREE.Group>(null);
  const stripGroupRef = useRef<THREE.Group>(null);
  const tipLocalRef = useRef<THREE.Vector3>(new THREE.Vector3(0.1223, 0.9935, -0.0308));
  const handQuat = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0.28, -0.96)), []);
  const handScale = 0.62;

  const handleHandReady = useMemo(
    () => (nodes: NodeMap) => {
      if (nodes.index_tip) tipLocalRef.current.copy(nodes.index_tip.position);
    },
    []
  );

  useFrame(() => {
    const t = clockRef.current.slideTime;
    const sweep = THREE.MathUtils.clamp((t - 0.35) / 0.85, 0, 1);
    const eased = 1 - Math.pow(1 - sweep, 3);
    if (stripGroupRef.current) {
      stripGroupRef.current.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const mat = (o as THREE.Mesh).material as THREE.ShaderMaterial;
          if (mat?.uniforms?.uSweep) mat.uniforms.uSweep.value = eased;
        }
      });
    }
    if (handGroupRef.current) {
      const bob = Math.sin(t * 1.8) * 0.012;
      const [tx, ty, tz] = paperUvToLocal(0.074, 0.522, 0.055);
      const destTip = new THREE.Vector3(tx, ty + bob, tz + paperCurlZ(0.074, 0.522) * 0.2);
      const rotTip = tipLocalRef.current.clone().multiplyScalar(handScale).applyQuaternion(handQuat);
      handGroupRef.current.position.copy(destTip.sub(rotTip));
      handGroupRef.current.quaternion.copy(handQuat);
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <ModelAsset3D modelKey="research_paper_stack" position={[0, 0, -0.008]} castShadow receiveShadow />
      <ModelAsset3D modelKey="paper_page_5" castShadow receiveShadow />
      <group ref={stripGroupRef}>
        <CurvedHighlightStrip rect={[0.080, 0.445, 0.491, 0.530]} sweep={1} opacity={0.24} />
        <CurvedHighlightStrip rect={[0.080, 0.514, 0.491, 0.530]} sweep={1} opacity={0.34} />
      </group>

    </group>
  );
};
