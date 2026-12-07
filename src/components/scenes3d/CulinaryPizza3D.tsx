import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { NodeMap } from './ModelAsset3D';
import { basilGeometry, organicSphere, randomSource, surfaceMap, surfaceRelief } from './StudioMaterials';

function cornicione() {
  const g = new THREE.TorusGeometry(.845, .115, 32, 160); g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const irregularity = .009 * Math.sin(a * 13) + .006 * Math.sin(a * 27);
    const blister = .006 * Math.sin(x * 93 + z * 61) * Math.cos(y * 111) + .009 * Math.sin(a * 43) * Math.cos(a * 17);
    p.setXYZ(i, x * (1 + irregularity), .187 + y * (.88 + .13 * Math.sin(a * 9)) + blister, z * (1 + irregularity));
  }
  g.computeVertexNormals(); return g;
}

function meltedCheese() {
  const shape=new THREE.Shape();
  for(let i=0;i<=80;i++){const a=i/80*Math.PI*2,r=1+.075*Math.sin(a*5)+.045*Math.cos(a*9);if(i===0)shape.moveTo(Math.cos(a)*r,Math.sin(a)*r);else shape.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
  shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:true,bevelThickness:.13,bevelSize:.055,bevelSegments:3,steps:1});
  g.rotateX(-Math.PI/2);g.translate(0,-.5,0);return g;
}

function curledPepperoni() {
  const p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j <= 12; j++) for (let i = 0; i <= 48; i++) {
    const r = j / 12 * .105, a = i / 48 * Math.PI * 2;
    const edge = .018 * (r / .105) ** 5 * (1 + .24 * Math.sin(a * 5));
    p.push(Math.cos(a) * r, .006 + edge, Math.sin(a) * r); uv.push(.5 + Math.cos(a) * r / .22, .5 + Math.sin(a) * r / .22);
    if (j < 12 && i < 48) { const k = j * 49 + i; ix.push(k, k + 1, k + 49, k + 1, k + 50, k + 49); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/** A genuinely multi-part food model: displaced dough, liquid sauce, melted
 * cheese volumes, cupped cured-meat slices and curved veined basil leaves. */
export function CulinaryPizza3D({ onReady }: { onReady: (nodes: NodeMap) => void }) {
  const food = useRef<THREE.Group>(null), plate = useRef<THREE.Group>(null), cheese = useRef<THREE.InstancedMesh>(null);
  const meatTop=useRef<THREE.InstancedMesh>(null),meatBase=useRef<THREE.InstancedMesh>(null),blisters=useRef<THREE.InstancedMesh>(null);
  const r = useMemo(() => ({ crust: cornicione(), meat: curledPepperoni(), blob: organicSphere(), cheese:meltedCheese(), leaf: basilGeometry() }), []);
  const crustMaps=useMemo(()=>{
    const repeat=(source:THREE.Texture)=>{const t=source.clone();t.repeat.set(8,1);t.needsUpdate=true;return t;};
    const relief=surfaceRelief('dough');return {map:repeat(surfaceMap('dough')),normalMap:repeat(relief.normalMap),roughnessMap:repeat(relief.roughnessMap),normalScale:relief.normalScale};
  },[]);
  const spots = useMemo(() => { const rand = randomSource(29); return Array.from({ length: 22 }, (_, i) => { const a = i * 2.399963, radius = .12 + Math.sqrt(i / 22) * .56; return { x: Math.cos(a) * radius, z: Math.sin(a) * radius, sx: .11 + rand() * .07, sz: .08 + rand() * .055, ry: rand() * 6.28 }; }); }, []);
  useEffect(() => {
    const o = new THREE.Object3D();
    spots.forEach((s, i) => { o.position.set(s.x, .207, s.z); o.scale.set(s.sx*1.14, .014 + i % 3 * .003, s.sz*1.14); o.rotation.set(.02, s.ry, 0); o.updateMatrix(); cheese.current!.setMatrixAt(i, o.matrix); });
    spots.filter((_,i)=>i%2===0).forEach((s,i)=>{o.position.set(s.x,.232,s.z);o.rotation.set(0,0,0);o.scale.set(.034,.003,.025);o.updateMatrix();blisters.current!.setMatrixAt(i,o.matrix);});
    for(let i=0;i<14;i++){const a=i*2.399963,radius=.1+Math.sqrt(i/14)*.57;o.position.set(Math.cos(a)*radius,.237,Math.sin(a)*radius);o.rotation.set(.025*Math.sin(i),i*.9,.02*Math.cos(i));o.scale.setScalar(.92+.1*Math.sin(i*5));o.updateMatrix();meatTop.current!.setMatrixAt(i,o.matrix);o.translateY(-.006);o.updateMatrix();meatBase.current!.setMatrixAt(i,o.matrix);}
    cheese.current!.instanceMatrix.needsUpdate = true;
    [meatTop,meatBase,blisters].forEach(ref=>{ref.current!.instanceMatrix.needsUpdate=true;ref.current!.computeBoundingSphere();});
    onReady({ food_root: food.current!, plate_root: plate.current! });
  }, [onReady, spots]);
  useEffect(() => () => Object.values(r).forEach((g) => g.dispose()), [r]);
  useEffect(()=>()=>{crustMaps.map.dispose();crustMaps.normalMap.dispose();crustMaps.roughnessMap.dispose();},[crustMaps]);
  const dough = surfaceMap('dough'), meat = surfaceMap('pepperoni'), leaf = surfaceMap('leaf'), grain = surfaceMap('stone');
  return <group name="volumetric-pizza">
    <group ref={plate}><mesh receiveShadow castShadow><latheGeometry args={[[new THREE.Vector2(0,.02),new THREE.Vector2(.69,.02),new THREE.Vector2(.96,.045),new THREE.Vector2(1.1,.10),new THREE.Vector2(1.13,.125),new THREE.Vector2(1.11,.145),new THREE.Vector2(1.075,.14),new THREE.Vector2(.94,.085),new THREE.Vector2(.7,.065),new THREE.Vector2(0,.065)],128]} /><meshPhysicalMaterial color="#afb8be" roughness={.25} clearcoat={.55} clearcoatRoughness={.2} bumpMap={grain} bumpScale={.0007} /></mesh></group>
    <group ref={food}>
      <mesh position={[0,.127,0]} castShadow receiveShadow><cylinderGeometry args={[.851,.835,.10,96]} /><meshStandardMaterial map={dough} {...surfaceRelief('dough')} roughness={1} /></mesh>
      <mesh geometry={r.crust} castShadow receiveShadow><meshStandardMaterial {...crustMaps} roughness={1} /></mesh>
      <mesh position={[0,.181,0]} scale={[.82,.025,.82]} geometry={r.blob} castShadow receiveShadow><meshPhysicalMaterial map={surfaceMap('ragu')} roughness={.18} clearcoat={.6} clearcoatRoughness={.18} normalMap={surfaceRelief('ragu').normalMap} /></mesh>
      <instancedMesh ref={cheese} args={[r.cheese,undefined,22]} castShadow receiveShadow><meshPhysicalMaterial map={surfaceMap('cheese')} {...surfaceRelief('cheese')} roughness={1} clearcoat={.12} clearcoatRoughness={.4} /></instancedMesh>
      <instancedMesh ref={blisters} args={[r.blob,undefined,11]}><meshStandardMaterial color="#8e5428" roughness={.6} /></instancedMesh>
      <instancedMesh ref={meatTop} args={[r.meat,undefined,14]} castShadow receiveShadow><meshPhysicalMaterial map={meat} {...surfaceRelief('pepperoni')} roughness={1} clearcoat={.25} side={THREE.DoubleSide} /></instancedMesh>
      <instancedMesh ref={meatBase} args={[undefined,undefined,14]}><cylinderGeometry args={[.103,.10,.009,48]} /><meshStandardMaterial map={meat} color="#9a705b" roughness={.5} /></instancedMesh>
      {[[.03,.02,.4],[-.35,.19,1.2],[.29,-.33,2.2],[.36,.32,3.1],[-.25,-.36,4.4]].map(([x,z,a],i)=><mesh key={i} geometry={r.leaf} position={[x,.276,z]} rotation={[.12,a,.08]} castShadow><meshPhysicalMaterial map={leaf} roughness={.45} bumpMap={leaf} bumpScale={.0015} side={THREE.DoubleSide} transmission={.04} thickness={.008} /></mesh>)}
    </group>
  </group>;
}
