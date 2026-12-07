# Dark Studio Overhaul - Verification

Verified on 7 December 2026 against the production preview at http://127.0.0.1:5174/.

## Result

- All 18 slides remain in Acts 1-4. The paper-data SHA-256 baseline matches.
- The full title matches the IEEE PDF, Slide 1 heading, HTML title and Open Graph metadata.
- Production TypeScript checking and Vite build pass. Vite retains its normal large-Three.js-chunk advisory.
- Browser regression: zero JavaScript errors, zero HTTP failures and zero WebGL/console warnings.
- Captured 1440x900, 1920x1080, 1280x720 and 1024x768 layouts.
- Fullscreen and slide-camera reset pass at device DPR 3; actual renderer DPR is capped at 2.

## Critical interaction checks

- Real pointer clicks on every GPU-bearing slide (1, 3, 7, 9, 14, 18) open the GPU exhibit.
- Direct clicks on menu, pizza and phone on Slide 2, and all three dishes on Slide 12, open the matching exhibits.
- All six exhibits open correctly. Representative orbit/reset/zoom checks and GPU-exhibit keyboard focus isolation pass.
- Slide 13 defaults to Table VIII, with Table VII independently selected. Both focus rectangles were checked against text extracted from Page 5.
- Nine proof targets pass: equations (1), (2), (3)-(6), Fig. 1, Tables III, IV, I, VIII and VII.
- Gaussian stage selection, parameter hover, live covariance projection, rendering steps, pipeline focus, VRAM toggles and actual preview-splat pruning pass.

## Frame-time samples

Headless Chromium, ANGLE / Direct3D 11, Intel Iris Xe, 1440x900 at DPR 1. Samples are steady-state medians over approximately 1.8 seconds per scene after settling. These are local measurements, not a guarantee for every device.

| Slide | Median frame (ms) | 95th percentile (ms) | Approx. FPS |
| --- | ---: | ---: | ---: |
| 1 | 16.6 | 17.9 | 60.2 |
| 4 | 16.6 | 18.3 | 60.2 |
| 8 | 16.6 | 20.1 | 60.2 |
| 9 | 16.8 | 18 | 59.5 |
| 12 | 16.6 | 18 | 60.2 |
| 17 | 16.6 | 17.9 | 60.2 |

## Asset provenance and reproducibility

The audit found 18 existing GLBs, six source paper pages and three illustrative surface-splat datasets. No original learned PLY or splat capture exists in this repository. Food assets are now multipart authored geometry with ingredient surface maps; the splat previews remain explicitly illustrative. Measured research results are preserved independently.

The existing React 18 / R3F 8 stack uses the compatible cached postprocessing core through a local R3F wrapper. The available React wrapper required React 19 / R3F 9. Vendored font and postprocessing archives include their license notices.

- Architecture and controls: `docs/PRESENTATION_ARCHITECTURE.md`
- Audit and modified-file list: `memory/studio-overhaul-plan.json`
- Machine-readable browser results: `artifacts/studio/verification.json`
- High-DPI / fullscreen / reset results: `artifacts/studio/ergonomics.json`
- Slide contact sheet: `artifacts/studio/all-slides-review.jpg`
- Re-run: `python -X utf8 tools/verify_studio.py`
