# Antigravity acceptance checklist

Prepared 2026-12-05. All boxes below are outstanding. A baseline compile does not satisfy final verification after implementation.

Use `PASS`, `FAIL`, or `BLOCKED`, with evidence path, date, browser/device, viewport, slide/beat and active controls in `docs/VERIFICATION_REPORT.md`. Do not treat unchecked items as passed.

## A. Integrity and assets

- [ ] Exactly 18 slides, unchanged order, preserved titles/content corrections and ground-truth metrics.
- [ ] All required GLBs listed in the handoff exist and are integrated in the intended slides.
- [ ] License/source/modification/checksum recorded for each asset; provenance distinguishes illustrative GLBs from research reconstructions.
- [ ] Blender MCP work accurately documented; editable source or reproducible scripts retained.
- [ ] Asset validator passes glTF structure, buffer/image references, finite bounds, node names, material slots and texture dimensions.
- [ ] Reopened GLBs in a separate viewer and inspected actual models/materials.
- [ ] GPU fans, scale beam/pans/chains, hand pointer and turntable platter have correct pivots and animation axes.
- [ ] Dishes have correct base pivots, consistent scale convention and visibly distinct ingredients/silhouettes.
- [ ] Texture color spaces/channel packing correct; no missing maps, metallic food, flipped normals or visible seams.
- [ ] All model/texture/decoder URLs return successfully on cold load; no runtime CDN dependency unless explicitly accepted/documented.

## B. Gaussian renderer

- [ ] Surface samples come from the actual dish meshes and match their silhouette, position and color.
- [ ] Area-weighted triangle sampling and UV texture colors are verified; transforms and multiple materials handled.
- [ ] Gaussian radial falloff visible at close range; no solid sphere pebbles or hard disc substitutes.
- [ ] Anisotropic/projective footprint implementation matches its documented claims.
- [ ] Transparency ordering/blending is stable under camera orbit and object rotation.
- [ ] Mesh -> sparse -> splat and reverse transitions remain clean through intermediate frames.
- [ ] SH 0/1/2/3 appearance controls produce distinct and sensible feedback; actual SH vs illustrative sheen documented.
- [ ] Activated opacity threshold removes whole intended low-opacity primitives; fragment cutoff is separate.
- [ ] Hedgehog mode produces thin sharp spikes, with correct scale-ratio explanation.
- [ ] Boundary-stretching mode and recovery are visible and reversible.
- [ ] No excessive allocation, stale buffers, bad frustum culling or resource leaks after repeated navigation/toggles.

## C. Physical paper proofs

- [ ] All six pages have correct aspect, orientation, readable textures, curl and physical edges.
- [ ] Real GLB page/hand scenes are used in the persistent Canvas, not only a DOM image modal.
- [ ] Highlight targets align to actual equations/rows/figures, remain attached to curl, and preserve text legibility.
- [ ] Pointer index tip lands next to the correct target without obscuring evidence.
- [ ] Proof camera enters, frames target, pauses, closes and restores correctly.
- [ ] Page 2 Eq. 1-2 / Eq. 3-6 / Table I each have distinct correct framing.
- [ ] Page 3 Fig. 1 and preprocessing proof readable.
- [ ] Page 4 Tables III / IV / V / VI correctly targeted.
- [ ] Page 5 Fig. 2 / Tables VII / VIII / IX / failure analysis correctly targeted.
- [ ] Slide 12 supports both page-4 Table VI and page-5 Fig. 2 without incorrect labeling.
- [ ] Accessible document reading remains possible with keyboard and in fallback mode.

## D. Timeline, navigation and interaction

- [ ] Pause freezes all authored 3D and CSS choreography; Play resumes without jumps.
- [ ] Replay returns camera, highlights, fans/props where applicable, charts and stamps to defined slide-local state.
- [ ] Previous/Next, arrows/PageUp/PageDown, act shortcuts, progress dots, overview, shortcuts and fullscreen work.
- [ ] One camera owner at a time; inspection controls and proof flights do not fight.
- [ ] Primitive selectors all work and reset correctly.
- [ ] Math steps 1-3 all work.
- [ ] All six pipeline stage selections remain under the user's control according to a documented autoplay policy.
- [ ] uint8 cache switch updates memory visualization and labels correctly.
- [ ] SH 0-3 and opacity slider extremes/threshold are tested.
- [ ] All three dishes selectable; Fig. 2 comparison opens/closes correctly.
- [ ] Each of four ablation toggles tested individually, all OFF, all ON, and representative combinations.
- [ ] Failure mode hover/focus/tap has visible feedback and predictable reset.
- [ ] Scale tilts both ways, pans stay level/attached, and neutral state restores.
- [ ] Proof open/close/Escape/slide navigation restores focus and state.
- [ ] Overview has all 18 entries; each jumps to correct slide; Escape closes.
- [ ] Manual choices are not immediately overwritten by automatic cycling.

## E. Required viewport visual matrix

Fill each cell with `PASS`/`FAIL`/`BLOCKED` and link its screenshot. Capture settled state at minimum, plus early/intermediate beats where transitions could cause overlap. All cells start unverified.

| Slide | 1920x1080 | 1440x900 | 1280x720 | Special visual check |
|---:|---|---|---|---|
| 1 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Central headline clear, both heroes detailed |
| 2 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Menu/rig/phone visible, cards/ticker clear |
| 3 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Ring, VS labels, three constraint cards separated |
| 4 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Dish and parameter controls separated |
| 5 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Equations fit, projection and proof readable |
| 6 | UNVERIFIED | UNVERIFIED | UNVERIFIED | All math steps, compositing diagram clear |
| 7 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Six cards/stages and rig fit short height |
| 8 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Capture rig does not collide with Table III |
| 9 | UNVERIFIED | UNVERIFIED | UNVERIFIED | GPU/memory bars and hardware table separated |
| 10 | UNVERIFIED | UNVERIFIED | UNVERIFIED | SH/opacity controls and dish remain visible |
| 11 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needles/stamp/plot/table don't obscure each other |
| 12 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Three dishes above cards; results/figure legible |
| 13 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Physical baseline page and callouts separated |
| 14 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Ablation matrix clear through failure effects |
| 15 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Distinct dioramas above three readable cards |
| 16 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Brass scale has center lane; evidence cards readable |
| 17 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Limits/checklist fit above HUD |
| 18 | UNVERIFIED | UNVERIFIED | UNVERIFIED | Closing type/KPIs/ribbon/heroes all clear |

- [ ] All 54 cells inspected and passed after final changes.
- [ ] Proof zoom screenshots captured for every distinct target/page.
- [ ] Transition screenshots show no entry/exit overlap, flashes or camera clipping.
- [ ] Paper text, tiny table entries and displayed formulas checked at actual presentation zoom.
- [ ] Soft shadows grounded; metal reflections readable; emissive lighting restrained in all four themes.
- [ ] All controls meet keyboard/focus/label expectations; overview/proof shells restore focus.

## F. Runtime and performance

- [ ] Exact requested `npm run build` succeeds in final environment; command/output recorded.
- [ ] Final typecheck succeeds; production build tested, not only hot dev server.
- [ ] Console contains no application/React/Three/shader warnings or errors; build warnings documented/resolved appropriately.
- [ ] Network audit shows no missing GLBs, textures, fonts, decoders or figures.
- [ ] Renderer is confirmed WebGL for normal passes; no silent fallback claimed as 3D success.
- [ ] Cold-cache load tested with understandable loading state and usable navigation.
- [ ] Rapid 1->18->1 navigation and repeated proof open/close do not crash, stall or leak resources.
- [ ] WebGL-unavailable/context-loss behavior tested with useful fallback and document access.
- [ ] Performance recorded on named CPU/GPU/browser, viewport and DPR, after warm-up and during transitions.
- [ ] 60 FPS target evaluated using frame-time distributions; average and high-percentile frame times reported with measurement definition.
- [ ] Texture residency, draw calls, triangles, sample counts and approximate GPU memory documented.
- [ ] Fullscreen, window resizing and tab hide/resume produce stable layouts and timeline behavior.

## G. Delivery

- [ ] `ASSET_MANIFEST.json` and credits complete.
- [ ] Architecture docs updated to actual final implementation.
- [ ] `docs/VERIFICATION_REPORT.md` contains actual results/evidence and unresolved issues.
- [ ] Walkthrough recording covers all 18 slides and important interactive/proof states.
- [ ] Source, models, reproducible scripts and verification evidence handed back with concise run instructions.
- [ ] No unverified claim of Blender processing, visual approval, scientific equivalence or universal 60 FPS.
