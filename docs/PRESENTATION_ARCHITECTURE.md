# Bright Editorial Presentation Architecture

Canonical paper title: **Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR**.

## Content

`src/data/slides.ts` supplies all 18 slides in Acts 1-4. The measured GLOMAP, experiment, production and SH tables are checked against the pre-overhaul baseline. The requested Table VIII display range is 31.4-34.3 dB, derived from the per-dish production results. Slides 16, 17 and 18 now present scope/future work, reproducibility/generalizability, and the verified closing metrics.

The visible research stack is GLOMAP (Global SfM), Compressed PLY (SH-2), and PlayCanvas WebXR / SuperSplat. This describes the paper's pipeline; the presentation itself remains a React/Three.js application.

## Visual system

All slides and exhibits share warm stone #DDD4C5, cream #EEE7DC, forest #174B45, terracotta #B65D3A and charcoal #202B2C. Local Space Grotesk, Inter and JetBrains Mono supply heading, body and data typography. Conference text uses approximately 25% larger sizes with responsive layouts. KaTeX supplies mathematical notation, including proof callouts. The floating dock is 50px high.

## Assets and rendering

Current runtime food assets use the supplied GLBs in public/models. Their filenames, embedded creator/license metadata, optimization steps and hashes are in public/models/LOCAL_ASSETS.json and public/models/ATTRIBUTION.md. Pasta Bowl - Polycam, pizza and the bacon-sandwich model replace the previous culinary illustrations. Panucci's Pizza and Club sandwich pile decorate the menu exhibit. The supplied historical stamp drives Slide 11's slam choreography.

The web copies use normalized pivots, uniform scale, resized embedded textures and locally decoded Draco compression. The original Downloads files are preserved. Extra Sketchfab download requests were blocked by the Windows socket policy.

``ModelAsset3D.tsx` uses GLTFLoader through `useGLTF`, shared geometry/textures and cloned per-instance materials. `GaussianDish3D.tsx` loads these GLBs for solid food views and the separate, explicitly illustrative surface-sampled Gaussian datasets for technical demonstrations. The measured research PLY results remain independent from presentation asset file sizes.

`BrightStudioEnvironment.tsx` loads a locally baked HDR RoomEnvironment. `Scene3D.tsx` adds soft key, fill and rim lighting, lightweight ground shadows, native ACES exposure 1.1, sRGB output and DPR capped at 1.5. Expensive full-screen postprocessing and live contact-shadow render targets are disabled. See PERFORMANCE_OPTIMIZATION.md for measured limits.

## Physical paper

Paper Pages 1, 4 and 5 are rendered directly from the actual PDF at 2048px wide. The physical curled sheets retain exact IEEE text, authors, figures, tables and page proportions. Materials use roughness 0.85 and the renderer's maximum supported anisotropy. The print shader strengthens neutral ink at reduced page sizes and fades this correction as the camera approaches. Slide 13 uses a stacked Page 5 with a protected margin below the heading. Slide 17 places Page 1 in a dedicated left-hand area. Clicking its mesh opens a cropped title-and-authors view. A second click or Escape restores the sheet.

Normalized proof targets are in `src/data/paperProofTargets.ts`. Slide 13 explicitly defaults to Table VIII, with Table VII as a separate target. Proof enters only on a presenter click or P, glides in approximately 650ms and exits with P, Escape or an outside click.

## Controls

ArrowRight / Space: next; ArrowLeft: previous; K: pause/play; G: overview; R: reset camera; F: fullscreen; Escape: close proof/exhibit. Clicking a model opens its exact exhibit. Exhibit orbit is damped, supports scroll/pinch and +/- zoom, and isolates keyboard focus. Camera resets clear orbit inertia and settle using elapsed time.

## Choreography

MasterScenes3D.tsx implements the 14-second reconstruction/disintegration loop, the synchronized 300K stamp slam, decorative props and closing turntable. MathPolish3D.tsx supplies interactive projection, directional radiance, front-to-back alpha blending and training-image/error visuals. Six paper pages remain in a finite shared loader cache to avoid repeated decoding during navigation.

## Slide 7 pipeline carousel

`data/pipeline.ts` defines the six paper-aligned captions and timing constants.
`PipelineStory.tsx` bridges discrete navigation state from App to the persistent
Canvas and editorial overlay. Space/right/left step through stages while on Slide
7; back from Stage 01 returns to Slide 6. Stage 06 Next starts a 1.1-second reverse
roll and capture handoff; another Next skips it. Direct slide dots and overview
jumps remain immediate. Automatic stage cycling has been removed.

`PipelineCarousel3D.tsx` mounts all six floating objects once. Focus, transforms,
opacity, idle motion and Gaussian compression use refs, not frame-rate React state.
The active object is full scale/opacity; neighboring arc offsets use approximately
0.52/0.45 and 0.32/0.18 scale/opacity, with the outer item hidden. Z placement,
soft shadows and faded neighbors provide depth cues without a full-screen blur pass.

Cached stage 7 is also the visible scene for Slide 8. Its actual acquisition GLTF
node remains the same object while moving to [-2.15, -0.58, 0] with total rig scale
0.84. Orbiting camera/frustum overlays fade in on capture arrival. Continuous rig
time avoids rotation resets at the slide boundary. Cached stage 6 remains visible
for the first 400 ms of a 6-to-7 entrance, collapsing into the central glow.

Carousel resources receive priority while Slides 5/6 are displayed. Unrelated
background mounts and shader warming pause during carousel use and the handoff.
Both the normal and Math II radiance lighting variants are prepared in advance.
`CaptureEvidencePanel.tsx` is shared by the final exit animation and Slide 8, so
Table III and the 300-frame curation panel have identical final placement.

`tools/verify-carousel.py` covers entrance, six states, neighboring 3D picks,
GPU inspection/re-entry, the shared GLTF identity, reverse navigation, interruptions,
exit skipping, proof buttons and 1440/1280/1024 layouts. `benchmark-carousel.py`
records independent unclamped frame intervals without screenshot capture overhead.

## Build and validation

```powershell
npm.cmd run build -- --configLoader runner
npm.cmd run preview -- --host 127.0.0.1 --port 5174 --strictPort --configLoader runner
python -X utf8 tools/verify_editorial.py
```

Production preview is used in the restricted Windows environment. The automated browser checks are limited to the loopback app in an isolated test browser; they do not control the user's browser or attempt external asset downloads. Results, renders, source-data checks and performance samples are under `artifacts/editorial/`.

## Pipeline verification ? 9 December 2026

Production TypeScript/Vite build passed. Browser validation passed all six stages,
neighbor picks, repeated GPU inspection, Fig. 1 and filters proofs, entrance/exit
interruption, shared acquisition GLTF identity, all three Math II handoffs,
pause/resume, all 18 slides and 1024/1280/1440 layouts. No runtime or WebGL
errors/warnings were reported. Paper data arrays remain unchanged.

Measured on Intel Iris Xe / ANGLE D3D11 at 1440?900, DPR 1.5, using independent
unclamped rAF samples without screenshots: all 15 stage switches had maximum frame
intervals of 16.7?16.8 ms; entrance maximum 16.8 ms; exit p95 16.8 ms with one
33.3 ms interval. This supports approximately 60 FPS locally, not a guarantee for
every device. The GLB resource count was unchanged throughout stage switching.
Raw timing and functional results are in `artifacts/carousel/` (Git-ignored).
