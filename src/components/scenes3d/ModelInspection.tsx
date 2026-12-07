import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type InspectAsset = 'gpu' | 'phone' | 'pizza' | 'pasta' | 'sandwich' | 'menu';
export const INSPECTION_INFO: Record<InspectAsset, { title: string; eyebrow: string; description: string }> = {
  gpu: { title: 'Consumer GPU', eyebrow: '01 / TRAINING HARDWARE', description: 'Explore the machined housing, axial fans, copper heatpipes and aluminum fin stack.' },
  phone: { title: 'A menu in your pocket', eyebrow: '03 / MOBILE DELIVERY', description: 'Inspect the titanium frame, glass display and live, dimensional food preview.' },
  pizza: { title: 'Pizza', eyebrow: '02 / CAPTURED SURFACE', description: 'Explore the crust and toppings reconstructed from the turntable capture.' },
  pasta: { title: 'Rigatoni al ragù', eyebrow: '02 / AUTHORED FOOD MODEL', description: 'Inspect the ridged pasta, ragù and parmesan in the glazed stoneware bowl.' },
  sandwich: { title: 'Club sandwich', eyebrow: '02 / AUTHORED FOOD MODEL', description: 'Rotate the sandwich to see the toasted faces, porous crumb and layered fillings.' },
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
  const [hover, setHover] = useState(false);
  const group = useRef<THREE.Group>(null);
  useEffect(() => () => { document.body.style.cursor = ''; }, []);
  useFrame((_, dt) => {
    group.current?.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, hover ? 1.025 : 1, 12, Math.min(dt, 0.05)));
  });
  if (inspection.active || !enabled) return <>{children}</>;
  const leave = () => { setHover(false); inspection.setHovered(null); document.body.style.cursor = ''; };
  return (
    <group ref={group} name={`exhibit-hit-${asset}`} userData={{ exhibitId: asset }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true); inspection.setHovered(asset); document.body.style.cursor = 'pointer'; }}
      onPointerOut={leave}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 5) return;
        e.stopPropagation(); leave(); inspection.open(asset);
      }}>
      {children}
    </group>
  );
}
