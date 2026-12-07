# Copy/paste prompt for Antigravity

You are continuing development in:

`C:/Users/Akram KAID/Desktop/research_paper_presentation`

Read `docs/ANTIGRAVITY_HANDOFF_REPORT.md` in full. It records the actual state, source files, baseline verification, code gaps, asset contracts, rendering requirements, proof target mapping, implementation sequence, and quality gates. Then read `docs/ANTIGRAVITY_ACCEPTANCE_CHECKLIST.md` and use it as the completion gate.

The objective is to finish the existing 18-slide interactive 3D research presentation to the supplied cinematic reference standard. Do the work, validate it in a real browser, iterate on defects, and report evidence. Preserve exact slide order and scientific values. Do not rebuild this as a static deck or substitute attractive images for the requested physical 3D scenes.

## Read before editing

- `AGENTS.md` and its routed skill instructions.
- `docs/DEXWM_REFERENCE_ANALYSIS.md`.
- `docs/PAPER_AND_SLIDE_INVENTORY.md`.
- `docs/PRESENTATION_ARCHITECTURE.md`.
- Both original workspace PDFs, including every slide/page.
- `C:/Users/Akram KAID/Downloads/research paper.mp4`.
- Existing source and paper textures.

The prior agent sampled the complete reference timeline and inspected PDF contact sheets. Use the saved `tmp/reference/` and `tmp/pdfs/` evidence, then inspect full-resolution reference shots and motion at playback speed. Do not claim every frame was previously reviewed.

## Starting state

- No presentation source code has been upgraded yet.
- One pizza candidate exists at `public/assets/models/dish_pizza.glb`; it is not integrated.
- Structural measurements and checksum are in `memory/pizza_asset_inspection.json`.
- PDF table/figure label rectangles are in `memory/paper_proof_label_anchors.json`. These are labels only, not ready highlight bounds.
- No Blender MCP tools were available to the previous agent. Check your own session, use Blender MCP as requested, and accurately record its work.
- Shell outbound internet was restricted, but Chrome successfully downloaded the pizza; the user's internet is working.
- Vite started on `http://127.0.0.1:5190/` with `--configLoader native`; restart if needed.
- Baseline TypeScript and native-loader production build passed. Default `npm run build` failed at config loading under the previous sandbox. Fix/document the actual delivery command and rerun it.
- Browser/performance/all-slide verification is outstanding.

## Work to complete

1. Finish detailed GLBs for pizza, pasta, sandwich, GPU, phone, printed menu, turntable studio rig/cameras, boxing ring, brass scale, articulated pointer hand, six textured paper pages and a paper stack. Store exports in `public/assets/models/`. Preserve license/provenance and editable/reproducible sources.
2. Prepare through Blender MCP: fix topology/normals/materials, pack PBR textures, normalize scale/origin, preserve useful articulation. The pizza candidate may need replacement if it fails the visual bar. A renamed procedural export is not sufficient.
3. Build a shared `useGLTF` loader path with local compression decoders where required, correct per-instance cloning/material ownership, critical preloads, Suspense/loading state, error handling and resource cleanup.
4. Replace physical placeholder JSX in `HeroProps3D.tsx`, `StageProps3D.tsx`, `Scene3D.tsx` and food rendering. Keep useful math/diagram primitives code-native.
5. Replace sphere-based food splats with a custom Gaussian billboard shader sampled from actual GLB surfaces, including UV-based colors, normals, anisotropic footprints, correct transparency strategy, mesh/sparse/splat transitions, opacity pruning, matte/gloss appearance controls, sharp needles and boundary stretching.
6. Implement real physical page proofs inside the persistent Canvas: page GLB, hand, UV-attached green highlight, precise evidence target, smooth camera zoom, callout reveal, clean restoration. Existing 2D modal alone does not satisfy this.
7. Unify authored animations with pause/replay and resolve camera/OrbitControls ownership. Manual pipeline/dish selection must not be immediately overwritten by autoplay.
8. Calibrate studio lighting, reflections, materials, shadows and per-slide framing. Protect bookend headlines and reserve UI space. Verify all early/final beats and transitions.
9. Preserve all 18 slides and verified metrics, including the 0.6875 s paging correction and the distinction between asset size and browser memory. GLB samples and artistic sheen are illustrative; do not call them trained research Gaussians/SH coefficients.
10. Complete every acceptance check, capture evidence, iterate until defects are resolved, then deliver a concise factual completion report.

## Non-negotiable details

- GPU fans: named child nodes and correct local rotation axes; no black slab covering title.
- Scale: beam pivot at fulcrum, suspended assemblies counter-rotate, pans stay level and attached.
- Food: recognizable different dishes, believable ingredients, crisp silhouette, correct plate-base pivot, suitable specular/roughness.
- Paper: real page aspect, crisp equations/tables, subtle physical curl/edge, front/back correctness; highlight and fingertip target actual evidence.
- Slide 12: Table VI is on paper page 4; Fig. 2 is on page 5. Support both honestly.
- Slide 16 owns the evidence/caution balance scale. Reference scene numbering does not change deck order.
- Three.js does not automatically sort individual transparent instances. Implement/validate the chosen per-splat ordering approach.
- Prune whole primitives by activated opacity; do not confuse this with clipping Gaussian fragment tails.
- Shared loader objects/materials/textures require explicit instance/resource ownership.
- No repeated canvas creation, uncontrolled resource growth, missing local decoders, or silent WebGL fallback during a claimed pass.
- Test 1920x1080, 1440x900 and 1280x720. The middle viewport is 16:10.
- Prove 60 FPS on named hardware using measurements; optimize or report limits accurately.

Proceed autonomously with authorized local implementation and reversible fixes. Ask only for a real missing prerequisite that your tools cannot supply. If a prerequisite is blocked, continue independent work and document the precise blocker. Do not ask for approval of a vague plan when concrete work can be completed.

Final deliverables: working source, GLBs/textures, asset manifest/credits, reproducible Blender/sampling pipeline, successful exact build command, completed verification report/checklist, 54 viewport screenshots plus relevant interaction/proof evidence, and a recorded walkthrough of all 18 slides. Do not mark checklist items passed without inspecting the result.
