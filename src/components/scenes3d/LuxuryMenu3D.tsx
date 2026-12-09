import { publicAsset } from '../../publicAsset';
import React, { useMemo } from 'react';
import { RoundedBox, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { surfaceMap, surfaceRelief } from './StudioMaterials';

function pageGeometry() {
  const g = new THREE.PlaneGeometry(.92, 1.27, 30, 36), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .92 + .5; p.setZ(i, .018 * Math.sin(u * Math.PI) + .006 * Math.cos(p.getY(i) * 4)); }
  g.computeVertexNormals(); return g;
}
function printedPage(photo: HTMLImageElement, right: boolean) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 1656; const x = c.getContext('2d')!;
  x.fillStyle = '#e7dfce'; x.fillRect(0,0,1200,1656);
  x.fillStyle = '#7f796a'; x.font = '21px Inter'; x.fillText(right ? 'FROM OUR KITCHEN' : 'EST. 1998  /  SEASONAL TABLE',94,125);
  x.fillStyle = '#292e29'; x.font = right ? '63px Georgia' : '82px Georgia'; x.fillText(right ? 'A closer look.' : 'La Tavola',90,235);
  x.strokeStyle = '#a69b83'; x.lineWidth = 2; x.beginPath(); x.moveTo(94,280); x.lineTo(1100,280); x.stroke();
  if (right) {
    x.drawImage(photo,95,340,1010,1010);
    x.fillStyle = '#2f352c'; x.font = '40px Georgia'; x.fillText('Pizza Diavola',95,1430);
    x.fillStyle = '#716f60'; x.font = '25px Inter'; x.fillText('Slow-fermented dough. A moment worth savoring.',95,1485);
  } else {
    const rows = [['01','Rigatoni al ragù','Slow-cooked beef, parmesan, fresh basil','18'],['02','Pizza Diavola','Tomato, mozzarella, cured salami','17'],['03','The Club Sandwich','Toasted bread, garden greens, tomato','16'],['04','Tiramisù classico','Espresso, mascarpone, cocoa','11']];
    rows.forEach(([num,title,caption,price],i)=>{const y=410+i*245;x.fillStyle='#8a826f';x.font='23px Inter';x.fillText(num,95,y);x.fillStyle='#30372e';x.font='43px Georgia';x.fillText(title,95,y+58);x.font='30px Georgia';x.fillText(price,1040,y+58);x.fillStyle='#7c786c';x.font='23px Inter';x.fillText(caption,95,y+111);x.strokeStyle='#c6bcaa';x.beginPath();x.moveTo(95,y+166);x.lineTo(1100,y+166);x.stroke();});
    x.fillStyle='#857e6c';x.font='22px Georgia';x.fillText('Good food is an invitation to slow down.',95,1515);
  }
  const shadow = x.createLinearGradient(right ? 0 : 1200,0,right ? 120 : 1080,0); shadow.addColorStop(0,'rgba(28,21,13,.22)');shadow.addColorStop(1,'rgba(28,21,13,0)');x.fillStyle=shadow;x.fillRect(0,0,1200,1656);
  const map = new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;return map;
}
let menuResources: {page:THREE.PlaneGeometry;left:THREE.CanvasTexture;right:THREE.CanvasTexture}|undefined;
export function LuxuryMenu3D() {
  const photo=useTexture(publicAsset('/assets/textures/menu-pizza.webp'));
  const r=useMemo(()=>menuResources??=( {page:pageGeometry(),left:printedPage(photo.image,false),right:printedPage(photo.image,true)} ),[photo]);
  return <group rotation={[-.15,0,0]} name="luxury-printed-menu">
    {[-1,1].map((side)=><group key={side} position={[side*.5,.74,0]} rotation={[0,side*.045,0]}>
      <RoundedBox args={[.99,1.4,.065]} radius={.025} castShadow><meshStandardMaterial color="#16201e" roughness={.85} {...surfaceRelief('linen')} /></RoundedBox>
      {[0,1,2,3].map(i=><RoundedBox key={i} args={[.93,1.29,.008]} radius={.01} position={[0,0,.04+i*.009]}><meshStandardMaterial color="#c8bfab" roughness={.95} /></RoundedBox>)}
      <mesh geometry={r.page} position={[0,0,.078]} castShadow receiveShadow><meshStandardMaterial map={side<0?r.left:r.right} roughness={.93} bumpMap={surfaceMap('paper')} bumpScale={.0004} /></mesh>
      {[-1,1].map(y=><RoundedBox key={y} args={[.09,.085,.075]} radius={.008} position={[side*.442,y*.637,.015]}><meshStandardMaterial color="#aa8b50" metalness={.88} roughness={.29} /></RoundedBox>)}
    </group>)}
    {[.23,.74,1.25].map(y=><mesh key={y} position={[0,y,.06]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.045,.009,10,40]} /><meshStandardMaterial color="#ad8d4f" metalness={.9} roughness={.27} /></mesh>)}
    <RoundedBox args={[.12,1.35,.06]} radius={.02} position={[0,.74,-.015]}><meshStandardMaterial color="#111b19" roughness={.8} {...surfaceRelief('linen')} /></RoundedBox>
  </group>;
}
