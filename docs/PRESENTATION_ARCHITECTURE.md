# Bright Editorial Presentation Architecture

Canonical paper title: **Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR**.

## Content

`src/data/slides.ts` supplies all 18 slides in Acts 1-4. The measured GLOMAP, experiment, production and SH tables are checked against the pre-overhaul baseline. The requested Table VIII display range is 31.4-34.3 dB, derived from the per-dish production results. Slides 16, 17 and 18 now present scope/future work, reproducibility/generalizability, and the verified closing metrics.

The visible research stack is GLOMAP (Global SfM), Compressed PLY (SH-2), and PlayCanvas WebXR / SuperSplat. This describes the paper's pipeline; the presentation itself remains a React/Three.js application.

## Visual system

All slides and exhibits share alabaster #F8F7F4 / cool ivory #EEF2F7, white cards, #E2E8F0 borders, charcoal #0F172A headings, slate body text, cobalt, warm amber/terracotta, emerald and crimson accents. Local Space Grotesk, Inter and JetBrains Mono are used throughout. KaTeX equations render with ink text and cobalt variables. The navigation dock is 44px high.

## Assets and rendering

Current food GLBs live in `public/models/`; their exact sources and hashes are in `public/models/PROVENANCE.json`:

- Pizza: closed variable-height surface reconstructed from a locally captured pizza point cloud; 2048px captured-color atlas, normal/roughness maps and ceramic plate.
- Pasta uses hollow, ridged rigatoni in a glazed stoneware bowl. The mesh includes a sauce bed, minced ragù, parmesan and basil. Its PBR materials combine authored tube coatings with ingredient swatches from the project texture library.
- Sandwich: cached Mint CC0 club-sandwich mesh with separate photographic bread, crumb, lettuce and tomato materials, dielectric roughness, normal maps, centered pivot and stoneware plate.

Pasta and sandwich are authored models, not photogrammetry scans. The originally named local Dish 1-3 folders were visually checked and contain pizza views; they are not relabeled as pasta/sandwich. External downloads were attempted but blocked by socket restrictions and an unavailable browser URL-policy check. Blender is not installed. Asset export uses the local Python glTF tooling in `tools/build_editorial_food.py`.

`ModelAsset3D.tsx` uses GLTFLoader through `useGLTF`, shared geometry/textures and cloned per-instance materials. `GaussianDish3D.tsx` loads these GLBs for solid food views and the separate, explicitly illustrative surface-sampled Gaussian datasets for technical demonstrations. The measured research PLY results remain independent from presentation asset file sizes.

`BrightStudioEnvironment.tsx` creates a local RoomEnvironment with PMREM reflections; `Scene3D.tsx` adds soft key, fill and rim lighting, contact shadows, ACES exposure 1.1, sRGB output and DPR capped at 2. `StudioPostFX.tsx` supplies restrained emissive-only bloom and tone mapping, with the tested r169 depth-source compatibility fix.

## Physical paper

Paper Pages 1, 4 and 5 are rendered directly from the actual PDF at 2048px wide. The physical curled sheets retain exact IEEE text, authors, figures, tables and page proportions. Materials use roughness 0.85 and the renderer's maximum supported anisotropy. The print shader strengthens neutral ink at reduced page sizes and fades this correction as the camera approaches. Slide 13 uses a stacked Page 5 with a protected margin below the heading. Page 1 floats behind Slide 17's opaque comparison cards.

Normalized proof targets are in `src/data/paperProofTargets.ts`. Slide 13 explicitly defaults to Table VIII, with Table VII as a separate target. Proof enters only on a presenter click or P, glides in approximately 650ms and exits with P, Escape or an outside click.

## Controls

ArrowRight / Space: next; ArrowLeft: previous; K: pause/play; G: overview; R: reset camera; F: fullscreen; Escape: close proof/exhibit. Clicking a model opens its exact exhibit. Exhibit orbit is damped, supports scroll/pinch and +/- zoom, and isolates keyboard focus. Camera resets clear orbit inertia and settle using elapsed time.

## Build and validation

```powershell
npm.cmd run build -- --configLoader runner
npm.cmd run preview -- --host 127.0.0.1 --port 5174 --strictPort --configLoader runner
python -X utf8 tools/verify_editorial.py
```

Production preview is used in the restricted Windows environment. The automated browser checks are limited to the loopback app in an isolated test browser; they do not control the user's browser or attempt external asset downloads. Results, renders, source-data checks and performance samples are under `artifacts/editorial/`.
