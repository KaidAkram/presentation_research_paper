# Visual polish pass

The presentation is served at http://localhost:5174/.

## Changes

- The Pinterest reference could not be retrieved. The requested fallback uses warm stone #DDD4C5, cream #EEE7DC, forest #174B45, terracotta #B65D3A and charcoal #202B2C. Cards, tables, equations and the canvas use this palette.
- Camera flights use 400 ms wall-clock timing and cubic-bezier(.22,1,.36,1). A new navigation request starts from the current camera position. The Canvas remains mounted, DPR is capped at 1.5, shadow resolution is 1024 and cached GLTF geometry/textures are reused.
- Slide 5 has a visible glossy ellipsoid with three colored axes, a projection frustum and a framed image plane. Pointer motion changes the ellipsoid orientation and covariance footprint.
- Slide 6 has three distinct scenes. The radiance scene uses reflective lobes and an orbiting camera marker. Compositing uses colored depth layers, a thick view ray and an animated accumulator. Training uses image tiles, a changing residual heatmap, an illustrative loss value and an animated convergence curve.
- Slide 9's GPU and smaller VRAM columns occupy the left column below the heading. The right stack retains the VRAM summary, four intervention cards and Table IV.
- Slide 11 keeps the solid rigatoni mesh and grows instanced sharp needles over six seconds. The growth responds to the presentation play/pause clock. The scientific chart and measured values are preserved.
- The same captured pizza colors and surface were retained. A largest-component filter removes detached fragments and a smoothed signed-distance contour cleans the crust silhouette. Food albedo textures use anisotropic filtering.
- The existing articulated hand model is restored to every proof scene. Its index-tip transform lands at the configured target UV next to the selected equation or table. The hand is preloaded.
- Slide 15's dishes are smaller and lower within their zones. The sparse failure illustration retains a translucent solid surface so its dish remains inspectable.
- Slide 17 dedicates the left portion of the viewport to the actual Page 1 sheet and positions compact reading cards on the right.

## Asset sizes and preparation

| File | Before compression | Draco GLB |
| --- | ---: | ---: |
| dish_pizza.glb | 14.10 MB | 4.06 MB |
| dish_pasta.glb | 9.40 MB | 3.19 MB |
| dish_sandwich.glb | 6.46 MB | 4.56 MB |

The local encoder in tools/compress_food.cjs uses 15-bit position, 10-bit normal and 14-bit UV quantization. Decoder JavaScript and WASM are in public/decoders/draco. Full hashes are recorded in public/models/PROVENANCE.json.

Generate and bake splat samples from uncompressed meshes before running compression. The offline Python splat sampler reads ordinary GLTF accessors.

## Outstanding asset constraint

A new photogrammetry pasta model could not be acquired. The outbound socket retry failed with Windows error 10013. Blender remains unavailable in this environment. The current pasta is the locally authored PBR GLB, and the photorealistic replacement requested for Slide 11 remains outstanding.

## Verification artifacts

The build log is artifacts/polish/build.log. Local Chromium verification is implemented in tools/verify_polish.py. Its final results are artifacts/polish/verification.json, with screenshots at 1440, 1280 and 1024 pixels wide. Proof target checks are in artifacts/polish/proofs.log. Measured tables and forbidden-term checks use tools/verify_editorial.py.

All 18 navigation checks and rapid interrupted navigation passed. At a simulated device pixel ratio of 2 with the WebGL cap at 1.5, median frame intervals ranged from 16.35 to 16.95 ms. The highest 95th-percentile interval was 23.2 ms on Slide 5. Playback averaged approximately 60 FPS, with occasional longer frames. This is a desktop Chromium measurement.

The final navigation run recorded zero runtime or console warnings. Slide 9's GPU top edge was approximately 252, 184 and 244 CSS pixels below the viewport top at the three tested sizes, clearing the 110px safe zone. Slides 5, 6, 9, 11, 15 and 17 were visually checked at each size. A final targeted render checked the corrected pizza crust walls and the tilted Slide 15 dish stage.
