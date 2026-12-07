import { publicAsset } from '../../publicAsset';
import React, { useEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { NodeMap } from './ModelAsset3D';
import { basilGeometry, organicSphere, randomSource, surfaceMap, surfaceRelief } from './StudioMaterials';

type Ready = { onReady: (nodes: NodeMap) => void };

function rigatoniGeometry() {
  const profile = [new THREE.Vector2(.045,-.132),new THREE.Vector2(.047,-.12),new THREE.Vector2(.046,-.06),new THREE.Vector2(.046,.06),new THREE.Vector2(.047,.12),new THREE.Vector2(.045,.132),new THREE.Vector2(.029,.132),new THREE.Vector2(.028,.11),new THREE.Vector2(.028,-.11),new THREE.Vector2(.029,-.132),new THREE.Vector2(.045,-.132)];
  const g = new THREE.LatheGeometry(profile,40), p=g.getAttribute('position');
  for(let i=0;i<p.count;i++) { const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),ridge=1+.026*Math.cos(a*16);p.setXYZ(i,x*ridge+.016*Math.cos(y/.132*Math.PI/2),y,z*ridge); }
  g.computeVertexNormals();g.rotateZ(Math.PI/2);return g;
}

export function CulinaryPasta3D({ onReady }: Ready) {
  const food=useRef<THREE.Group>(null),plate=useRef<THREE.Group>(null),tubes=useRef<THREE.InstancedMesh>(null),ragu=useRef<THREE.InstancedMesh>(null),flakes=useRef<THREE.InstancedMesh>(null);
  const g=useMemo(()=>({tube:rigatoniGeometry(),meat:organicSphere(1,10),leaf:basilGeometry()}),[]);
  useEffect(()=>{
    const random=randomSource(84),o=new THREE.Object3D();
    for(let i=0;i<76;i++) { const a=random()*Math.PI*2,r=Math.sqrt(random())*.67,y=.24+.20*(1-r/.7)+random()*.06;
      o.position.set(Math.cos(a)*r,y,Math.sin(a)*r);o.rotation.set(random()*3,random()*6.28,random()*3);o.scale.setScalar(.85+random()*.35);o.updateMatrix();tubes.current!.setMatrixAt(i,o.matrix);tubes.current!.setColorAt(i,new THREE.Color().setRGB(.82+random()*.18,.8+random()*.18,.75+random()*.2));
    }
    for(let i=0;i<100;i++) {const a=random()*6.28,r=Math.sqrt(random())*.67;o.position.set(Math.cos(a)*r,.22+.2*(1-r/.7)+random()*.07,Math.sin(a)*r);o.rotation.set(random()*3,random()*3,random()*3);o.scale.set(.018+random()*.032,.012+random()*.02,.018+random()*.035);o.updateMatrix();ragu.current!.setMatrixAt(i,o.matrix);}
    for(let i=0;i<85;i++) {const a=random()*6.28,r=Math.sqrt(random())*.62;o.position.set(Math.cos(a)*r,.30+.20*(1-r/.7)+random()*.025,Math.sin(a)*r);o.rotation.set(random()*.5,random()*6.28,random()*.8);o.scale.set(.007+random()*.014,.0015,.004+random()*.008);o.updateMatrix();flakes.current!.setMatrixAt(i,o.matrix);}
    tubes.current!.instanceMatrix.needsUpdate=true;ragu.current!.instanceMatrix.needsUpdate=true;flakes.current!.instanceMatrix.needsUpdate=true;
    onReady({food_root:food.current!,plate_root:plate.current!});
  },[onReady]);
  useEffect(()=>()=>Object.values(g).forEach(x=>x.dispose()),[g]);
  const stone=surfaceMap('stone'),pasta=surfaceMap('pasta'),leaf=surfaceMap('leaf');
  return <group name="volumetric-rigatoni">
    <group ref={plate}><mesh castShadow receiveShadow>
      <latheGeometry args={[[new THREE.Vector2(0,.015),new THREE.Vector2(.41,.015),new THREE.Vector2(.49,.04),new THREE.Vector2(.72,.17),new THREE.Vector2(.94,.35),new THREE.Vector2(1,.43),new THREE.Vector2(.993,.448),new THREE.Vector2(.967,.443),new THREE.Vector2(.9,.33),new THREE.Vector2(.66,.16),new THREE.Vector2(.35,.085),new THREE.Vector2(0,.075)],128]} />
      <meshPhysicalMaterial color="#141a20" roughness={.45} clearcoat={.25} clearcoatRoughness={.3} bumpMap={stone} bumpScale={.002} />
    </mesh></group>
    <group ref={food}>
      <mesh geometry={g.meat} position={[0,.18,0]} scale={[.68,.11,.68]} castShadow receiveShadow><meshPhysicalMaterial map={surfaceMap('ragu')} {...surfaceRelief('ragu')} roughness={1} clearcoat={.45} /></mesh>
      <instancedMesh ref={tubes} args={[g.tube,undefined,76]} castShadow receiveShadow><meshPhysicalMaterial map={pasta} {...surfaceRelief('pasta')} roughness={1} clearcoat={.4} clearcoatRoughness={.22} /></instancedMesh>
      <instancedMesh ref={ragu} args={[g.meat,undefined,100]} castShadow receiveShadow><meshPhysicalMaterial map={surfaceMap('ragu')} {...surfaceRelief('ragu')} roughness={1} clearcoat={.3} /></instancedMesh>
      <instancedMesh ref={flakes} args={[undefined,undefined,85]} castShadow><boxGeometry args={[1,1,1]} /><meshStandardMaterial color="#d8cbaa" roughness={.82} /></instancedMesh>
      {[[.02,.5,.02,1.2],[-.35,.4,.17,3.4],[.24,.43,-.21,4.6]].map(([x,y,z,a],i)=><mesh key={i} geometry={g.leaf} position={[x,y,z]} rotation={[.1,a,-.08]} castShadow><meshPhysicalMaterial map={leaf} {...surfaceRelief('leaf')} roughness={1} side={THREE.DoubleSide} transmission={.03} thickness={.006} /></mesh>)}
    </group>
  </group>;
}

function breadGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.63, -0.49); shape.quadraticCurveTo(-0.72, -0.5, -0.68, -0.41);
  shape.lineTo(-0.06, 0.64); shape.quadraticCurveTo(0, 0.74, 0.06, 0.64);
  shape.lineTo(0.68, -0.41); shape.quadraticCurveTo(0.72, -0.5, 0.63, -0.49); shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.02, bevelSegments: 4, curveSegments: 14 });
  const p = g.getAttribute('position'), uv = g.getAttribute('uv'), normal = g.getAttribute('normal');
  for (const group of g.groups) {
    for (let i = group.start; i < group.start + group.count; i++) {
      if (group.materialIndex === 0) uv.setXY(i, p.getX(i) / 1.44 + 0.5, p.getY(i) / 1.44 + 0.5);
      // Keep pore proportions physical: a thin slice samples a correspondingly
      // narrow strip of the crumb texture, rather than squeezing a square flat.
      else uv.setXY(i, (Math.abs(normal.getX(i)) > 0.5 ? p.getY(i) : p.getX(i)) / 1.44 + 0.5, 0.4 + (p.getZ(i) + 0.018) / 1.44);
    }
  }
  g.rotateX(-Math.PI / 2); return g;
}

function foldedLayer(seed: number, amplitude: number) {
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  const rows = 32, cols = 32;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, x = (u - 0.5) * 1.52 * (1 - v), z = 0.51 - v * 1.24;
      const h = amplitude * (Math.sin(x * 13 + z * 7 + seed) * Math.cos(z * 11 + x * 3) + 0.4 * Math.sin(z * 27 + x * 17 + seed));
      positions.push(x, h, z); uv.push(u, v);
      if (j < rows && i < cols) { const k = j * (cols + 1) + i; index.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}

export function CulinarySandwich3D({ onReady }: Ready) {
  const food = useRef<THREE.Group>(null), plate = useRef<THREE.Group>(null);
  const atlas = useTexture(publicAsset('/assets/textures/sandwich-materials.png'));
  const resources = useMemo(() => {
    const swatch = (x: number, y: number) => {
      const t = atlas.clone(); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(0.493, 0.493); t.offset.set(x + 0.003, y + 0.003); t.anisotropy = 8; t.needsUpdate = true; return t;
    };
    return { toast: swatch(0, 0.5), crumb: swatch(0.5, 0.5), lettuce: swatch(0, 0), tomato: swatch(0.5, 0), bread: breadGeometry(), leaf: foldedLayer(1, 0.022), ham: foldedLayer(3, 0.009), cheese: foldedLayer(5, 0.006) };
  }, [atlas]);
  useEffect(() => { onReady({ food_root: food.current!, plate_root: plate.current! }); }, [onReady]);
  useEffect(() => () => Object.values(resources).forEach((r) => r.dispose()), [resources]);
  return <group>
    <group ref={plate}><mesh receiveShadow castShadow>
      <latheGeometry args={[[new THREE.Vector2(0, 0.01), new THREE.Vector2(0.65, 0.01), new THREE.Vector2(0.96, 0.05), new THREE.Vector2(1.08, 0.1), new THREE.Vector2(1.1, 0.11), new THREE.Vector2(1.07, 0.12), new THREE.Vector2(0.9, 0.07), new THREE.Vector2(0, 0.052)], 128]} />
      <meshStandardMaterial color="#343a3b" {...surfaceRelief('stone')} roughness={1} />
    </mesh></group>
    <group ref={food} rotation={[0, 0.22, 0]}>
      {[0.08, 0.345, 0.61].map((y, i) => <mesh key={y} geometry={resources.bread} position={[i === 1 ? 0.025 : 0, y, i === 2 ? -0.025 : 0]} rotation={[0.015 * i, 0.025 * i, 0.012 * i]} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" map={resources.toast} roughness={0.84} bumpMap={resources.toast} bumpScale={0.004} />
        <meshStandardMaterial attach="material-1" map={resources.crumb} color="#e9d9bd" roughness={0.92} bumpMap={resources.crumb} bumpScale={0.004} />
      </mesh>)}
      {[0.265, 0.53, 0.565].map((y, i) => <mesh key={y} geometry={resources.leaf} position={[0, y, 0]} rotation={[0, i * 0.07 - 0.07, 0]} castShadow receiveShadow><meshPhysicalMaterial map={resources.lettuce} color="#759253" roughness={0.48} bumpMap={resources.lettuce} bumpScale={0.003} side={THREE.DoubleSide} transmission={.025} thickness={.006} /></mesh>)}
      {[0.245, 0.505].map((y) => <mesh key={y} geometry={resources.ham} position={[0, y, 0.02]} castShadow receiveShadow><meshStandardMaterial map={surfaceMap('cheese')} color="#c48b7d" roughness={0.58} bumpMap={surfaceMap('paper')} bumpScale={0.0006} side={THREE.DoubleSide} /></mesh>)}
      {[0.325, 0.585].map((y) => <mesh key={y} geometry={resources.cheese} position={[0, y, 0.005]} castShadow receiveShadow><meshStandardMaterial color="#e0bf83" roughness={0.56} side={THREE.DoubleSide} /></mesh>)}
      {[[-0.25, 0.19], [0.25, 0.18], [0, -0.2]].map(([x, z], i) => <mesh key={i} position={[x, 0.295, z]} rotation={[0.04, i * 1.2, -0.02]} castShadow receiveShadow>
        <cylinderGeometry args={[0.225, 0.222, 0.045, 64]} />
        <meshStandardMaterial attach="material-0" color="#a54027" roughness={0.42} />
        <meshPhysicalMaterial attach="material-1" map={resources.tomato} roughness={0.4} clearcoat={0.15} clearcoatRoughness={0.4} />
        <meshStandardMaterial attach="material-2" color="#a54027" roughness={0.42} />
      </mesh>)}
      <mesh position={[0.02, .94, 0.02]} rotation={[0.08, 0, -0.06]} castShadow><cylinderGeometry args={[0.006, 0.009, 0.63, 12]} /><meshStandardMaterial color="#aa8050" roughness={0.88} /></mesh>
    </group>
  </group>;
}
