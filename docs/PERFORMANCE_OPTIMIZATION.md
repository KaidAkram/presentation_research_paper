# Presentation performance optimization

Measured 9 December 2026 against the production preview at
`http://127.0.0.1:5174/presentation_research_paper/`.

## Results and limits

| Measurement | Before | Optimized |
| --- | ---: | ---: |
| First contentful paint | 988 ms | 644 ms |
| Slide 1 visible and interactive | 2276.5 ms | 1575.2 ms |
| Initial GLB transfer | 19.654 MB / 6 files | 0.616 MB / 2 files |
| Active food/decorative GLBs | 20.241 MB | 1.571 MB |
| Worst frame gap during first-visit navigation | 1799.9 ms | 400.0 ms |
| Steady animation, worst measured p95 | — | 16.8 ms |
| Rapid scrubbing, p95 / maximum | — | 16.8 / 150.0 ms |
| Warm navigation, maximum | — | 183.3 ms |

Initial interactivity meets the under-three-second target on this machine. Steady
animation is approximately 60 FPS. A strict, uninterrupted 60 FPS lock has **not**
been achieved: first visits still produced isolated gaps up to 400 ms,
and warm entry to Slides 4 and 11 showed occasional longer frames. These outliers
are included above; median or clamped telemetry is not used to conceal them.

This is an unthrottled loopback measurement in fresh Chromium contexts, Windows,
ANGLE / Intel Iris Xe / Direct3D 11, 1440×900 CSS pixels, DPR 1.5. The independent
requestAnimationFrame probe records raw, unclamped intervals. It measures browser
frame scheduling, not a hardware presentation-time guarantee. Network throttling,
mobile hardware and a physical projector were not benchmarked.

Background preparation of all 18 stages, six paper pages and six inspection views
completed at 25.6 seconds in this run. This optional
work starts after Slide 1 is interactive. Jumping ahead shows a small loading badge
until the selected 3D view is ready; navigation remains interruptible.

## Model sizes

Decimal MB, measured from the actual files. Triangle counts are verified after
decoding the optimized Draco GLBs. Hero textures are WebP at a maximum of 1024 px;
decorative textures are capped at 512 px. Pizza retains its original 2,808-triangle
silhouette; high-poly heroes target about 25K triangles and decorative props stay
below 10K. Current file hashes and attribution are in `public/models/LOCAL_ASSETS.json`.

| File in public/models | Before MB | After MB | Before triangles | After triangles |
| --- | ---: | ---: | ---: | ---: |
| `club_sandwich_pile.glb` | 3.474 | 0.149 | 618,766 | 9,045 |
| `e76432de58f045f2a4384b03bf2e1f6e.glb` | 2.577 | 0.309 | 58,412 | 24,999 |
| `panuccis_pizza.glb` | 0.258 | 0.073 | 48,992 | 8,999 |
| `pasta_bowl_-_polycam.glb` | 2.976 | 0.358 | 146,885 | 24,995 |
| `pizza.glb` | 8.716 | 0.574 | 2,808 | 2,808 |
| `stamp_of_the_jewish_religious_congregation.glb` | 2.241 | 0.109 | 528,120 | 9,591 |
| `dish_pasta.glb` | 3.190 | Removed | 178,687 | 0 |
| `dish_pizza.glb` | 4.068 | Removed | 330,416 | 0 |
| `dish_sandwich.glb` | 4.564 | Removed | 21,100 | 0 |

Active models are 92.2% smaller. Including the
three removed unused procedural duplicates, this directory shrank from
32.064 MB to 1.571 MB. Originals are preserved outside
the served directory in `artifacts/performance/original-models/`; the user's
Downloads files were not modified. All six remaining models are used by slides
or the menu inspection exhibit.

Additional prop and paper GLBs were reduced from
19.813 MB to
4.543 MB. Paper textures use lossless WebP,
up to 2048 px wide / 3072 px tall, preserving readable IEEE typography. Source
PDFs and page PNGs remain unchanged.

| File in public/assets/models | Before MB | After MB | After triangles |
| --- | ---: | ---: | ---: |
| `camera_mini.glb` | 3.649 | 0.272 | 9,998 |
| `turntable_studio_rig.glb` | 6.291 | 0.485 | 10,016 |
| `webar_smartphone.glb` | 0.203 | 0.042 | 2,672 |
| `printed_menu.glb` | 0.129 | 0.031 | 1,956 |
| `pointer_hand.glb` | 1.735 | 0.155 | 10,000 |
| `research_paper_stack.glb` | 0.291 | 0.027 | 9,480 |
| `paper_page_1.glb` | 1.148 | 0.439 | 4,150 |
| `paper_page_2.glb` | 1.073 | 0.394 | 4,150 |
| `paper_page_3.glb` | 1.555 | 1.019 | 4,150 |
| `paper_page_4.glb` | 1.172 | 0.424 | 4,150 |
| `paper_page_5.glb` | 1.358 | 0.788 | 4,150 |
| `paper_page_6.glb` | 1.208 | 0.468 | 4,150 |

## Runtime changes

- `PersistentStages.tsx`: one persistent Canvas; stages are mounted once, cached,
  and revealed only after preparation. Slides 2–6 have first background priority,
  followed by the remaining slides, paper pages and inspectors. Geometry uploads
  and shader initialization run in small batches, yielding between them.
- Shader warm-up uses the presentation's actual ACES/sRGB output, lights and
  environment. Tiny warm-up draws are immediately replaced by the audience's
  frame before paint. Stable shader-program references avoid the disposed-program
  race encountered with Three's native compileAsync polling during navigation.
- `SceneActivity.tsx`: hidden stages sleep their animation callbacks; inactive
  labels stop DOM projection work. Hidden stage trees skip world-matrix traversal
  and raycasting. Intentional invisible splat pick proxies remain usable.
- `StableLine.tsx`: equal coordinate arrays keep their identity. This avoids Drei
  9 rebuilding line geometry and disposing compiled materials on ordinary updates.
- `ModelAsset3D.tsx` / `modelManifest.ts`: Slide 1 loads only its pizza and phone;
  local Draco decoders are used. Material preparation happens before the phone's
  first draw, and callback changes no longer dispose cached model materials.
- `StudioMaterials.ts`: existing deterministic 512 px surfaces are baked as
  lossless WebP rather than generated pixel-by-pixel on the UI thread.
- `BrightStudioEnvironment.tsx`: loads a 267 KB, prefiltered HDR RoomEnvironment
  bake; startup performs no PMREM convolution. The gzip payload uses `.dat` to
  avoid automatic `.gz` decoding by static servers before explicit decompression.
- `StudioGPU3D.tsx`, `RestaurantScreen.ts`, `LuxuryMenu3D.tsx`: shared GPU geometry,
  labels, UI textures, menu pages and menu geometry; smaller WebP illustrations.
- `HeroProps3D.tsx`: phone previews render once after their food model loads;
  256×282 previews replace continuously rendered multisampled previews.
- `Scene3D.tsx`: DPR capped at 1.5, high-performance / antialiased WebGL, 400 ms
  interruptible camera motion, throttled diagnostic snapshots. Expensive contact
  shadow render targets and full-screen postprocessing are replaced with a soft
  ground-shadow quad and native ACES tone mapping. Production shader debugging
  avoids synchronous driver log queries; it remains enabled in development.
- `PresentationTimeline.tsx` memoizes its context. Animation uses Three.js refs;
  React UI timing remains throttled rather than updating every display frame.
- `index.css`: Latin-only display/body/UI font imports and no backdrop capture
  for fully opaque editorial surfaces. Palette, content and layout are preserved.
- Slides 4 / 11 retain their single instanced particle / needle meshes.

The GLBs are presentation illustrations, not the paper's benchmark PLY files.
Reported 5.5 GB, 57.2–76.3 MB, PSNR and SSIM values were not recomputed from these
illustrative assets. GLOMAP, experiment, production and SH scientific data arrays
match the saved baseline exactly.

## Verification and reproducibility

Passed production TypeScript/build check:
`npm.cmd run build -- --configLoader runner`. Vite still reports its normal large
Three.js chunk advisory (about 304 KB gzip); there are no TypeScript build errors.

Passed browser checks: all 18 slides; pizza/pasta/sandwich mesh-to-exhibit routing;
GPU mesh routing on Slides 1, 3, 7, 9 and 14; reconstruction/disintegration loop;
hedgehog stamp at 300K; Slide 17 paper zoom and Esc; all three math states; KaTeX
proofs and robot hand; exact `s13-table8` Table VIII target; responsive captures at
1440×900, 1280×720 and 1024×768. Browser tests report zero runtime, decoder or
WebGL console errors/warnings. One Canvas and a complete finite stage cache were
verified.

Re-run tooling:

```powershell
node tools/optimize-runtime-models.mjs
node tools/optimize-runtime-props.mjs
node tools/bake-studio-surfaces.mjs
node tools/bake-studio-environment.mjs
python tools/capture-studio-environment.py
node tools/verify-runtime-assets.mjs
npm.cmd run build -- --configLoader runner
python tools/measure-runtime.py release
python -X utf8 tools/verify_master.py
```

Optimizers reuse their first-run backups to avoid compounding simplification and
texture losses. Before/after JSON, raw timing samples, CPU profiles and screenshots
are in `artifacts/performance/`; visual checks are in `artifacts/master/`.
These generated artifacts are excluded from Git. Optimization scripts, baked
runtime resources, attribution and this report remain in the project.
