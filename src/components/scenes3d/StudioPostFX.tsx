import React, { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { SelectiveBloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import * as THREE from 'three';

/** R3F wrapper around the compatible cached postprocessing core. */
export function StudioPostFX({ enabled = true }: { enabled?: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    // SelectiveBloom's depth texture must not share a multisample resolve target
    // on ANGLE/D3D11. The canvas uses antialiasing; this HDR target stays single-sample.
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    c.addPass(new RenderPass(scene, camera));
    const bloom = new SelectiveBloomEffect(scene, camera, { luminanceThreshold: 1, luminanceSmoothing: .15, intensity: .35, mipmapBlur: true });
    bloom.ignoreBackground = true;
    const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    const vignette = new VignetteEffect({ darkness: .12, offset: .3 });
    const bloomPass = new EffectPass(camera, bloom);
    c.addPass(bloomPass);
    // Three r169's Texture.clone shares Source. The core's stable depth clone
    // must own a separate Source or ANGLE resolves depth back into the same image.
    const depthTarget=(c as unknown as {depthRenderTarget:THREE.WebGLRenderTarget|null}).depthRenderTarget;
    if(depthTarget?.depthTexture){const t=depthTarget.depthTexture;t.source=new THREE.Source({...t.image});t.needsUpdate=true;}
    c.addPass(new EffectPass(camera, toneMapping, vignette));
    return { composer: c, bloom, bloomPass };
  }, [gl, scene, camera]);
  useEffect(() => { composer.composer.setSize(size.width, size.height); }, [composer, size.width, size.height]);
  useEffect(() => () => composer.composer.dispose(), [composer]);
  useFrame((_, dt) => {
    const selected: THREE.Object3D[] = [];
    scene.traverse((o) => { if (o.name.includes('status-led') || o.name.includes('bloom-emitter')) selected.push(o); });
    composer.bloom.selection.set(selected);
    composer.bloomPass.enabled = selected.length > 0;
    if (enabled) composer.composer.render(dt); else gl.render(scene, camera);
  }, 1);
  return null;
}
