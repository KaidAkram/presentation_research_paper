import { useSceneFrame as useFrame } from './SceneActivity';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneActive } from './SceneActivity';

export type InspectAsset = 'gpu' | 'phone' | 'pizza' | 'pasta' | 'sandwich' | 'menu';
export const INSPECTION_INFO: Record<InspectAsset, { title: string; eyebrow: string; description: string }> = {
  gpu: { title: 'Consumer GPU', eyebrow: '01 / TRAINING HARDWARE', description: 'Explore the machined housing, axial fans, copper heatpipes and aluminum fin stack.' },
  phone: { title: 'A menu in your pocket', eyebrow: '03 / MOBILE DELIVERY', description: 'Inspect the titanium frame, glass display and live, dimensional food preview.' },
  pizza: { title: 'Pizza', eyebrow: '02 / SUPPLIED 3D MODEL', description: 'Explore the supplied pizza and its wooden serving board.' },
  pasta: { title: 'Pasta bowl', eyebrow: '02 / POLYCAM SCAN', description: 'Inspect the scanned pasta, tomatoes and basil in the patterned ceramic bowl.' },
  sandwich: { title: 'Bacon sandwich', eyebrow: '02 / SUPPLIED 3D SCAN', description: 'Inspect the supplied bacon sandwich model from any angle.' },
  menu: { title: 'The printed menu', eyebrow: '00 / THE STARTING POINT', description: 'An open, bound restaurant menu with curved paper, a cloth cover and brass details.' },
};

export const ModelInspectionContext = createContext<{
  active: InspectAsset | null;
  open: (asset: InspectAsset) => void;
  hovered: InspectAsset | null;
  setHovered: (asset: InspectAsset | null) => void;
}>({ active: null, open: () => {}, hovered: null, setHovered: () => {} });

/** Click selects an object; an orbit gesture never accidentally opens the viewer. */
export function Inspectable3D({ asset, children, enabled = true }: { asset: InspectAsset; children: React.ReactNode; enabled?: boolean }) {
  const inspection = useContext(ModelInspectionContext);
  const active=useSceneActive();
  const [hover, setHover] = useState(false);
  const group = useRef<THREE.Group>(null);
  useEffect(() => () => { document.body.style.cursor = ''; }, []);
  useFrame((_, dt) => {
    group.current?.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, hover ? 1.025 : 1, 12, Math.min(dt, 0.05)));
  });
  const interactive=active&&!inspection.active&&enabled;
  const leave = () => { setHover(false); inspection.setHovered(null); document.body.style.cursor = ''; };
  return (
    <group ref={group} name={`exhibit-hit-${asset}`} userData={{ exhibitId: asset }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { if(!interactive)return;e.stopPropagation(); setHover(true); inspection.setHovered(asset); document.body.style.cursor = 'pointer'; }}
      onPointerOut={leave}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if(!interactive)return;
        if (e.delta > 5) return;
        e.stopPropagation(); leave(); inspection.open(asset);
      }}>
      {children}
    </group>
  );
}
