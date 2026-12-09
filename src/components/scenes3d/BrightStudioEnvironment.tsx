import { useLayoutEffect } from 'react';
import { useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { publicAsset } from '../../publicAsset';

/** Prefiltered RoomEnvironment, baked offline: no startup convolution passes. */
class StudioEnvironmentLoader extends THREE.Loader<THREE.DataTexture> {
  load(url:string,onLoad:(texture:THREE.DataTexture)=>void,_onProgress?:unknown,onError?:(error:unknown)=>void) {
    this.manager.itemStart(url);
    Promise.all([
      fetch(url).then(response=>{if(!response.ok)throw new Error('Studio environment '+response.status);return response.blob();})
        .then(blob=>new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
      fetch(url.replace('.dat','.json')).then(response=>response.json() as Promise<{width:number;height:number}>),
    ]).then(([pixels,size])=>{
      const texture=new THREE.DataTexture(new Uint16Array(pixels),size.width,size.height,THREE.RGBAFormat,THREE.HalfFloatType);
      texture.mapping=THREE.CubeUVReflectionMapping;
      texture.colorSpace=THREE.LinearSRGBColorSpace;
      texture.minFilter=texture.magFilter=THREE.LinearFilter;
      texture.generateMipmaps=false;texture.needsUpdate=true;
      onLoad(texture);this.manager.itemEnd(url);
    }).catch(error=>{onError?.(error);this.manager.itemError(url);this.manager.itemEnd(url);});
  }
}

export function BrightStudioEnvironment() {
  const { scene } = useThree();
  const texture=useLoader(StudioEnvironmentLoader,publicAsset('/assets/textures/studio/room-pmrem.dat'));
  useLayoutEffect(() => {
    const previousEnvironment = scene.environment;
    const previousIntensity = scene.environmentIntensity;
    scene.environment = texture;
    scene.environmentIntensity = 0.65;
    return () => {
      scene.environment = previousEnvironment;
      scene.environmentIntensity = previousIntensity;
    };
  }, [scene, texture]);
  return null;
}
