# ISNIB 2026 presentation verification

The production preview runs locally at [localhost:5174](http://localhost:5174/). All 18 slides retain their four-act order. The opening slide and browser document use the paper's full title. The closing slide uses the requested shorter title.

## Updated files

| Area | Files and changes |
| --- | --- |
| Typography, theme and navigation | `index.html`, `tailwind.config.js`, `src/index.css`, `src/App.tsx`, `PresentationHUD.tsx` and `OverviewModal.tsx` define the ivory canvas, white surfaces, ink typography, focus states and floating dock. |
| Scientific content | `src/data/slides.ts`, `src/data/paperProofTargets.ts` and the four act overlays under `src/components/overlays/` contain the stack labels, equations, data tables, proof controls and rewritten closing act. |
| WebGL stage and interaction | `src/components/Scene3D.tsx`, `BrightStudioEnvironment.tsx`, `ScientificStage3D.tsx`, `VolumetricGaussian.tsx`, `ModelInspection.tsx`, `ModelAsset3D.tsx` and `GaussianDish3D.tsx` handle studio lighting, exhibit cameras, live diagrams, food meshes and printed-page shading. |
| Food and paper assets | `public/models/`, `src/data/modelManifest.ts`, `public/assets/paper/`, `public/assets/models/paper_page_*.glb` and `public/assets/splats/` contain the local meshes, page textures and illustrative splat previews. |
| Preparation and checks | `tools/build_editorial_food.py`, `tools/bake_splat_samples.py`, `tools/build_paper_assets.py` and `tools/verify_editorial.py`. |

## Food models

| Presentation GLB | Size on disk | Source |
| --- | ---: | --- |
| `dish_pizza.glb` | 8.42 MB | A closed, variable-height surface reconstructed from local pizza point centers and colors, with a ceramic plate. Its atlas uses colors sampled on a 224 × 224 grid and enlarged to 2048 pixels. |
| `dish_pasta.glb` | 9.40 MB | Locally authored hollow rigatoni, a ragù bed, minced sauce pieces, parmesan, basil and a stoneware bowl. Python glTF tooling generated the mesh and PBR materials. |
| `dish_sandwich.glb` | 6.46 MB | A cached CC0 club-sandwich mesh with new toast, crumb, lettuce and tomato materials, a centered pivot and a stoneware plate. [Mint model](https://mint.gg/free-3d-models/club-sandwich) |

Only the pizza derives from a local capture. Pasta and sandwich are authored illustrations. Direct download retries for replacement scans failed under the environment's outbound network restrictions. The inspected local food captures showed pizza. The research results on Slides 12 and 18 report the paper's SH-2 PLY assets. Each locally served exhibit GLB matched the SHA-256 in the [asset manifest](../public/models/PROVENANCE.json).

## Browser and paper checks

- TypeScript and the Vite production build passed. Vite reported its chunk-size advisory for the Three.js bundle.
- An isolated Chromium browser opened all 18 slides at 1440 × 900. Eight layout-sensitive slides were also captured at 1280 × 720 and 1024 × 768. The browser run recorded zero page errors, failed HTTP responses, console errors or console warnings.
- The forbidden-term scan passed for the active presentation source and rendered slide text. The exact-value check passed for the GLOMAP, SH, iteration experiment and production data arrays. The original source PDFs are preserved.
- Pages 1, 4 and 5 measure 2048 × 2651 pixels. Slide 13's projected paper bounds clear the heading at all three tested sizes. Extracting text from the actual PDF inside each camera target confirmed Table VIII for the default proof and Table VII for the secondary proof.
- Twelve pointer checks opened their intended exhibits. Coverage included the GPU on Slides 1, 3, 7, 9, 14 and 18, all three dishes on Slide 12, and the menu, phone and pizza on Slide 2.
- Proof checks covered Equations (1)–(6), Figure 1 and Tables I, III, IV, VII and VIII. Live checks exercised the deconstruction controls, changing projected covariance, three rendering steps, pipeline camera focus, VRAM toggle and pruning. Moving the threshold across its full range changed the illustrative retained count from 5,880 to 5,500.
- At 1440 × 900 on Intel Iris Xe / Direct3D 11, Slides 1, 2, 11, 12 and 13 measured 16.6–16.7 ms median frame intervals and 17.5–17.8 ms at the 95th percentile after settling. These samples cover desktop playback. Physical mobile devices and projectors were outside this run.

[All-slide contact sheet](../artifacts/editorial/all-slides-review.jpg) · [Food exhibit previews](../artifacts/editorial/food-exhibits-review.jpg) · [Browser measurements](../artifacts/editorial/verification.json) · [Live interaction results](../artifacts/editorial/live-controls.json)
