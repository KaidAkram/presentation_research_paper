# Antigravity handoff: resource-aware 3DGS presentation

Prepared 2026-12-05. This is a development audit and execution guide, not a completion certificate.

## 1. Outcome required

Upgrade the existing React/Three.js research presentation into a polished, tactile, cinematic 3D presentation inspired by the supplied `dexwm-talk` recording. Preserve the exact 18-slide sequence, scientific content, corrected typos, and verified table values. Replace placeholder physical props with carefully prepared GLB assets, introduce a real Gaussian billboard renderer sampled from the dish meshes, and stage readable physical paper proofs inside the 3D world.

The user explicitly requested Blender MCP for importing, modeling, cleaning, normalizing, and exporting assets. No Blender MCP capability was exposed in this Codex session. Antigravity must inspect its own capabilities and use Blender MCP if available. Do not claim that Blender work has happened merely because a GLB exists.

The intended quality is defined by the checks below. No agent can honestly guarantee universal 60 FPS or absolute perfection without testing named hardware and recording results.

## 2. Verified current state

### Completed during this investigation

- Read `AGENTS.md` and all three project context documents.
- Read extracted text from the six-page paper and inspected contact sheets of every page of both PDFs.
- Inspected the full reference timeline through approximately two-second frame sampling, displayed as three contact sheets. This covers the recording's visual sequence; it is not a frame-by-frame examination of all 4,338 frames.
- Read the main stage, primitive props, Gaussian renderer, application state/navigation, overlays, proof modal, fallback, and styling.
- Downloaded one externally sourced pizza GLB using Chrome, then copied it to `public/assets/models/dish_pizza.glb`.
- Inspected that GLB's header, mesh count, triangles, material texture slots, bounds, embedded images, and texture atlas.
- Generated local evidence files listed below.
- Started the existing app successfully at `http://127.0.0.1:5190/` using Vite's native config loader. A local HTTP request returned 200.
- Ran the baseline TypeScript build successfully and built the existing app successfully with the native config loader.

### Not completed

- No presentation source code was changed.
- The pizza GLB is not referenced by application code.
- No dish or hardware GLB has been imported into Blender, cleaned, or visually approved.
- Pasta, sandwich, hardware, studio, ring, scale, robotic hand, and physical paper GLBs have not been produced.
- There is no GLB loader integration, surface-sampled Gaussian shader, or in-scene proof camera system yet.
- No final 18-slide browser verification, viewport matrix, console/network audit, or performance measurement has been completed.
- No deployment, commit, or PR was created. `git status` reported that this directory was not a Git repository at inspection time.

### Exact workspace additions

| Path | What it contains | Status |
|---|---|---|
| `public/assets/models/dish_pizza.glb` | Downloaded pizza candidate | Structurally inspected; not integrated or artistically approved |
| `memory/pizza_asset_inspection.json` | Actual GLB structural measurements and SHA-256 | Evidence |
| `memory/paper_proof_label_anchors.json` | PDF label rectangles for Tables I-IX and Figures 1-2 | Starting points only; not complete highlight rectangles |
| `tmp/reference/sheet_01.jpg` through `sheet_03.jpg` | Approximately two-second reference-video contact sheets | Review evidence |
| `tmp/pdfs/deck0.jpg` through `deck2.jpg` | Original deck contact sheets | Review evidence |
| `tmp/pdfs/paper0.jpg` | Six-page paper contact sheet | Review evidence |
| `tmp/pdfs/*.txt` | Extracted PDF text | Search aid; equations require PDF visual checking |
| `tmp/pizza_texture_inspection.jpg` | Three texture-atlas thumbnails | Inspection aid |
| `docs/ANTIGRAVITY_HANDOFF_REPORT.md` | This report | Handoff |
| `docs/ANTIGRAVITY_START_PROMPT.md` | Copy/paste execution brief | Handoff |
| `docs/ANTIGRAVITY_ACCEPTANCE_CHECKLIST.md` | Explicit verification matrix | Unchecked until Antigravity verifies it |

The production `dist/` directory was regenerated from the existing source during baseline build verification. TypeScript may also refresh `tsconfig.tsbuildinfo`. Neither is evidence of a visual upgrade.

## 3. Environment and tooling findings

| Item | Observation | Next action |
|---|---|---|
| Shell | PowerShell | Use `npm.cmd` to avoid the blocked `npm.ps1` wrapper |
| Node | `v24.14.1` | Supports the successful native Vite config route used here |
| Vite | Installed `6.4.6` | Package manifest allows Vite 6 |
| FFmpeg / FFprobe | Available through WinGet links | Use for precise reference shots and a final walkthrough |
| Python | Available; PyMuPDF (`fitz`) and Pillow installed | Useful for PDF rendering and asset inspection |
| Blender | No executable found in the specifically checked common locations; no active Blender process observed | This is not an exhaustive machine-wide absence claim; locate it in Antigravity or install through an authorized route |
| Blender MCP | No matching tools exposed in this session; plugin search returned no relevant Blender integration | Check Antigravity's own MCP configuration before modeling |
| `bpy` | Not installed in the inspected Python environment | A failed package-index request did not establish package availability |
| Shell internet | Python/Node outbound requests failed with socket permission errors | Do not conclude that the user's internet is offline |
| Chrome internet | Successfully downloaded the pizza candidate | Use a permitted download route and preserve licensing evidence |
| Browser automation | Computer Use stopped because its policy check could not confidently determine the current Chrome URL | Do not bypass that control; use an available supported browser integration or manual verification |
| Local server | Running successfully on port 5190 at handoff time | Process may end with the session; restart if needed |

### Commands and observed outcomes

```powershell
# Default command failed at Vite config loading in this restricted session:
npm.cmd run build

# Baseline typecheck succeeded:
npm.cmd exec -- tsc -b

# Baseline production build succeeded:
npm.cmd exec -- vite build --configLoader native

# Existing app started and HTTP 200 was verified:
npm.cmd run dev -- --configLoader native --host 127.0.0.1 --port 5190
```

The default build failed with `Cannot read directory "../..": Access is denied` while esbuild loaded `vite.config.ts`. The native-loader build transformed 2,175 modules and finished in 12.71 seconds. This identifies a config-loading/environment issue; it does not justify weakening security settings or changing the user's execution policy.

The successful baseline build reported a chunk-size warning: Three.js bundle approximately 1,064.54 kB minified / 299.10 kB gzip, KaTeX 261.07 / 77.50 kB, application JS 127.18 / 33.03 kB, and CSS 111.30 / 36.09 kB. These are baseline measurements, not budgets or post-upgrade results. Do not suppress a warning and call that optimization.

The final deliverable must still run the user's requested `npm run build` successfully in its actual delivery environment. If the native loader is necessary there, make a deliberate, documented script/config fix and rerun the exact package command. Do not report an alternate command as an exact-command pass.

## 4. Source of truth and content lock

Read these before implementation:

1. `AGENTS.md`.
2. `docs/DEXWM_REFERENCE_ANALYSIS.md`.
3. `docs/PAPER_AND_SLIDE_INVENTORY.md`.
4. `docs/PRESENTATION_ARCHITECTURE.md`.
5. `Research Paper presentation-2.pdf` (18 slides).
6. `Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf` (six pages).
7. `src/data/slides.ts` and all actual overlays that display metrics.

The workspace routing instructions additionally request reading `C:/agent-skills/bug-bounty-hunter/SKILL.md`, with agent briefs in `agents/`, playbooks in `references/`, and state in `memory/`. Those files were inspected. This project task is presentation development, not authorization for security testing. Apply relevant workspace instructions without starting unrelated bounty workflows or scans.

Keep the existing editorial corrections: RESOURCE-AWARE, experience, 24 GB VRAM, convincing, 3D COVARIANCE, SIX TECHNICAL STAGES, SfM, and SYSTEMATIC ABLATION. Closing values must remain aligned to the verified production results rather than the original deck's conflicting infographic.

### Locked numerical facts

| Topic | Values to preserve |
|---|---|
| Training-memory comparison | 12.1 GB standard vs 5.5 GB modified; 8 GB capacity; 2.5 GB headroom |
| Production training | Approximately 30,000 iterations in under six minutes per dish; keep SfM timing separate |
| Input capture | One-minute 360-degree turntable video; 300 curated frames |
| Pasta SfM | 300/300; 27,176 points; 0.541 px; 8 min 27 s |
| Pizza SfM | 300/300; 23,323 points; 0.580 px; 7 min 35 s |
| Sandwich SfM | 300/300; 25,410 points; 0.562 px; 8 min 45 s |
| Pasta production | 34.34 dB; 0.958 SSIM; 0.059 LPIPS; 106.8 -> 65.4 MB; 38.8% reduction |
| Pizza production | 32.84 dB; 0.961 SSIM; 0.056 LPIPS; 93.4 -> 57.2 MB; 38.8% reduction |
| Sandwich production | 31.43 dB; 0.924 SSIM; 0.091 LPIPS; 130.1 -> 76.3 MB; 41.4% reduction |
| Targets | PSNR > 28.0 dB; SSIM > 0.85; LPIPS < 0.100; WebAR file < 80.0 MB |
| SH degree 0 | 1 coefficient/channel; 14 properties/point |
| SH degree 1 | 4 coefficients/channel; 23 properties/point |
| SH degree 2 | 9 coefficients/channel; 38 properties/point |
| SH degree 3 | 16 coefficients/channel; 62 properties/point |
| SH truncation | L=3 -> L=2; 38.7% property reduction |
| Opacity pruning | Activated opacity `sigmoid(o_i) < 0.005`, not raw logit < 0.005 |
| Reported color bound | Delta C <= 0.005, approximately 1.27 sRGB quantization levels; attribute perceptual claims to the paper |
| Walking-camera failure | 105,879 initial points; 0.17 it/s vs up to 100 it/s; about 480 hr ETA |
| Measured slowdown | 100 / 0.17 = approximately 588.2x; about 600x in the paper |
| Paging correction | 2(12.4 - 8.0)/12.8 = 0.6875 s, not printed 6.87 s |
| Bounding-box failure | r_bb = 0.35; PSNR 16.69 dB; LPIPS 0.707 |
| Hedgehog | Eccentricity > 10^3; shrinking tangent scales; high opacity; LPIPS checkpoint near 28K |

Do not silently rewrite the paper's claims as independently established device facts. Asset size is not peak browser RAM. PBR sheen is not learned SH. A decorative GLB is not the paper's actual reconstructed dataset. Preserve the existing scientific-rigor cautions on slides 16-17.

## 5. Reference recording: concrete visual direction

Reference file: `C:/Users/Akram KAID/Downloads/research paper.mp4`.

FFprobe measured: 144.600 seconds, 1918 x 906 pixels, 30 FPS, 4,338 video frames, H.264 video and AAC audio. The aspect ratio is wider than 16:9; use its composition as inspiration, not a pixel-for-pixel viewport assumption.

### Visual system to preserve

- Cobalt opening and closing frames, with enormous condensed white type behind opposing foreground hero objects.
- Deep navy arena with white mat, blue/red corners, bright rim reflections, and a restrained broadcast ticker.
- White/gray analytical studio scenes with soft contact shadows and controlled specular reflections.
- Actual paper pages that occupy physical 3D space. The camera and pointer move to the evidence; they do not simply open a generic document viewer.
- Lime-green marker sweeps synchronized to a pointing fingertip, then large numerical proof summaries.
- Sparse readable overlays. Props, cards, type, charts, and HUD each have reserved visual space.
- Smooth scene-specific camera transitions, restrained parallax, and a consistent bottom navigation pill.
- A physical brass balance with curved/ornate beam, suspended chains, shallow pans, and a sculpted finial.
- Articulated hands with visible mechanical detail and white/black material contrast.
- Stamp impact has an approach, contact moment, brief overshoot, and settled pose. A warning never covers the evidence it explains.
- Solid objects dissolve into particles while retaining recognizable silhouettes. Abstract state changes should be legible as transitions, not abrupt object swaps.

### Reference sequence observed in the sampled timeline

| Approximate recording interval | Visual content | Translation to this project |
|---|---|---|
| 0-6 s | Cobalt hands bookend; blue/red ring comparison | Slides 1-3: opposing GPU/phone; resource arena |
| 6-20 s | Task in ring, telemetry sheet, red mismatch stamp | Physical staging and failure stamp timing |
| 20-30 s | Proof 1 paper, pointing hand, close camera zoom | Equations/table proof treatment |
| 30-44 s | Hands/box dissolve into particles; displacement arrows | Mesh -> sparse points -> Gaussian transition |
| 44-58 s | Proof 2, marked text, vector prediction diagrams | Physical paper and math/diagram choreography |
| 58-96 s | Candidate trajectories and live task camera movement | Pipeline/capture progression; intentional camera paths |
| 96-110 s | Studio lineup, spotlight, drawing chart | Production dishes and training-progression chart |
| 110-120 s | Brass scale, suspended hands, changing balance | Slide 16 evidence/caution scale |
| 120-130 s | Proof 3 table, pointing hands, large result cards | Slide 13 baselines and production proofs |
| 130-138 s | Three limits and opposing comparison | Slides 15-17 clean limits and comparisons |
| 138-144.6 s | Cobalt closing typography and opposing hands | Slide 18 closing framing |

Times are approximate navigation aids derived from the contact-sheet sequence. Use exact extracted frames and watch transitions at playback speed before tuning final motion. Browser context menus visible in the recording are recording artifacts, not design elements to reproduce.

Recommended additional reference extraction:

```powershell
ffprobe -v quiet -show_format -show_streams 'C:/Users/Akram KAID/Downloads/research paper.mp4'
ffmpeg -i 'C:/Users/Akram KAID/Downloads/research paper.mp4' -ss 24 -frames:v 1 tmp/reference/proof_detail.png
```

Extract full-resolution frames for materials, hand joints, paper readability, scale chain attachments, and headline occlusion. A contact sheet alone is insufficient for final material approval.

## 6. Code audit and specific gaps

Line references are observations at handoff; locate symbols again after edits.

| Location | Confirmed implementation | Required change / risk |
|---|---|---|
| `Scene3D.tsx:44` `CameraRig` | Lerps camera position toward a per-slide target each frame | Introduce camera ownership modes; OrbitControls also writes camera state, creating competing controllers |
| `Scene3D.tsx:80` | Bookend hardware converges to x=-2.25/+2.25 at large scale | Frame with screen-space bounds and protect the central headline |
| `Scene3D.tsx:108,375` | `RoundedMeshCard` uses a box and blank planes | Replace physical menu with textured GLB |
| `Scene3D.tsx:275` | Narrow Suspense around slide 13 paper | Add correctly placed boundaries for all asynchronous GLB/texture scenes |
| `Scene3D.tsx:450` | Persistent Canvas, DPR 1-2 | Preserve single canvas; cap/adapt pixel cost based on measured performance |
| `Scene3D.tsx:488` | Local Lightformer Environment already exists | Refine it; do not claim HDRI/reflections are wholly absent |
| `Scene3D.tsx:516` | OrbitControls exists alongside CameraRig | Disable controls during flights/proofs; clamp inspection and restore pose cleanly |
| `GaussianDish3D.tsx:58,349` | Instanced sphere geometry and procedural seeds | Replace food representation with actual dish mesh plus sampled billboard splats |
| `GaussianDish3D.tsx:251` | Uses Three.js elapsed time and delta | Use presentation timeline for pause/replay consistency |
| `HeroProps3D.tsx:7` | GPU is RoundedBoxes, cylinders, torus and simple fan blades | Replace with a detailed named-node GLB; test fan local axis |
| `HeroProps3D.tsx:86` | Phone is rounded body/bezel and cone projection | Replace body/screen with properly textured hardware GLB; keep beam subtle |
| `HeroProps3D.tsx:159` | Ring is slab, straight cylindrical ropes and posts | Replace with crafted mat, padded corners and sagged ropes |
| `HeroProps3D.tsx:207` | Scale uses cylinders, octahedron and shallow cylinder pans | Replace with ornate articulated GLB; maintain counter-rotating suspended assemblies |
| `HeroProps3D.tsx:321` | Paper is a box with texture plane; pointer is a stylus | Replace with curved UV paper mesh and articulated hand |
| `StageProps3D.tsx:264` | Turntable ring draws 18 cone frustums | Use detailed camera assets for illustrative poses; do not imply 18 rendered cameras are 300 actual frames |
| `App.tsx:77` | Pause stops a 100 ms React interval | It does not stop independent `useFrame` clock animations or CSS animations |
| `App.tsx:85` | Automatic stage/dish cycling overwrites state while playing | Give manual selection an explicit hold/override policy |
| `PaperProofModal.tsx:20,47` | DOM modal with `<img>` | Must become a physical proof transition in the existing Canvas; retain accessible document reading as a secondary option |
| `slides.ts` | `durationSec` values are declared | No automatic slide advance based on these values was found; do not describe that behavior as implemented |
| `FallbackStage25D.tsx` | SVG fallback exists | Preserve meaningful paper/figure access and controls in WebGL-failure mode |

The user's reported dark/toy-like props and overlaps are design issues to fix. They are not a substitute for fresh screenshots at all required viewports; this handoff does not certify their exact current pixel bounds.

## 7. Asset inventory and sourcing

### Downloaded pizza candidate

Provider page: https://mint.gg/free-3d-models/pepperoni-pizza

Downloaded URL: https://cdn.mint.gg/owned-artifacts/2833c1584f228fd1dfc9b5418743aca37b635592c54753883ca9cd98039f1992

The provider labels the asset CC0 and says it was generated with Mint Modeler. Preserve that provenance. An AI-generated public asset is not a scan of the paper's pizza.

Verified local facts:

- File: `public/assets/models/dish_pizza.glb`.
- Bytes: 1,577,756.
- SHA-256: `9cdcd23f401758851689e5e2d9d379b7af8e7be09102b5243ad1068813e72563`.
- glTF binary version 2, matching declared file length.
- One mesh, one material, 19,368 indexed triangles.
- Three embedded 2048 x 2048 JPEG images: base color, packed metallic/roughness, and normal.
- No declared compression extensions, no external image URIs.
- Bounds: min approximately (-0.948157, -0.106974, -0.947338), max (0.947231, 0.112589, 0.948788).
- Root node is named `Mesh`, with no declared node translation/scale/rotation.
- The current origin is not at the pizza base. Normalize the pivot before use.
- Material factors are metallic=1 and roughness=1 with a packed texture; inspect the actual channels before deciding whether the food is metallic. A factor of 1 multiplied by a black metallic channel can still be nonmetallic.
- The visible atlas has limited surface detail in places. It is a candidate, not approved proof of photorealism. Inspect the actual mesh under neutral light before retaining it.

Three 2K textures at RGBA8 with full mip chains can occupy approximately 64 MiB on the GPU, despite a 1.6 MB download. Compression and shared residency matter.

Other search leads, not downloaded or verified as suitable:

- https://mint.gg/free-3d-models/club-sandwich
- https://www.innerscene.com/tools/library/3d-parts/layered-sandwich-9f1c5454
- https://www.innerscene.com/tools/library/3d-parts/whole-pizza-on-a-board-15fb785b
- https://vinish.dev/free-3d-models/pizza-and-pasta (search results indicated attribution requirements; check the exact item license).

Recheck source, license, actual downloadable geometry, and visual quality. Avoid replacing detailed requirements with Kenney-style low-poly food merely because it is CC0. Do not invent a pasta download URL or assume a search snippet is a complete license.

### Required physical asset contract

| GLB | Modeling/material requirements | Required articulation / pivot |
|---|---|---|
| `dish_pizza.glb` | Blistered crust, pepperoni, melted mozzarella, ceramic/wood serving surface | Plate/board bottom at y=0; centered XZ |
| `dish_pasta.glb` | Penne/rigatoni openings, sauce, cheese, basil, ceramic bowl | Bowl bottom at y=0; centered XZ |
| `dish_sandwich.glb` | Toast crumb/crust, separate filling layers, lettuce, tomato, matte black plate | Plate base pivot; centered XZ |
| `rtx_gpu.glb` | Chamfers, shroud cutouts, heatsink fins, heatpipes, nine-blade axial fans, bracket, ports, gold contacts, edge illumination | `fan_left`, `fan_right`; axes documented |
| `webar_smartphone.glb` | Metallic rails, glass bezel, camera bump, ports/buttons, readable emissive menu UI | Screen/front direction documented; optional `screen` node |
| `printed_menu.glb` | Trifold/table menu, real UV typography and dish photos, paper thickness | Base pivot; readable front-facing presentation |
| `turntable_studio_rig.glb` | Brushed platter, LED rim, tripod/camera, softboxes, feet and fasteners | `platter` rotates independently |
| `camera_mini.glb` (recommended) | Small camera body, lens barrel, glass and mount | Lens optical direction documented for instancing |
| `boxing_ring.glb` | Woven mat, apron, rounded posts, red/blue pads, taut sagging ropes, lights | Floor/base pivot; clear front viewing angle |
| `balance_scale.glb` | Turned column, decorated curved beam, crown/eagle-like finial, chain links, dished pans | `beam`, `left_pan`, `right_pan`, separate chain assemblies; beam fulcrum pivot |
| `pointer_hand.glb` | Clean articulated robotic hand, obvious index finger, mechanical joint detail | `index_tip` target/empty; documented pointing axis; bones or finger groups |
| `paper_page_1.glb` ... `paper_page_6.glb` | Full readable page textures, subtle curl, physical edges, matte material | Consistent root and page UV convention |
| `research_paper_stack.glb` | Thin layered stack supporting active page | Base/root matches individual page convention |

Math primitives, rays, charts, covariance ellipses, and abstract analytical bars can remain code-native geometry. The requirement is to remove placeholder physical props, not to turn every useful mathematical primitive into an arbitrary GLB.

### Blender preparation checklist

1. Record source URL, exact license, author/provider, original filename, modifications, and checksum in `public/assets/models/ASSET_MANIFEST.json` and a human-readable credits file.
2. Import into Blender. Inspect units, object axes, negative transforms, duplicated geometry, hidden meshes, flipped normals, and missing textures.
3. Use a consistent right-handed, Y-up glTF export contract. Document authored Blender axes and exported axes; verify in the actual loader.
4. Normalize physical dimensions or apply an explicit model-to-stage wrapper scale. Keep pivot conventions stable across dishes.
5. Apply transforms deliberately. Do not destroy articulation by applying transforms to animated children indiscriminately.
6. Decimate only where silhouette and UV detail survive. Keep food rims, pasta holes, fingers, fan blades and scale chains clean. Use shared meshes/instances and texture atlases to control draw calls.
7. Bake procedural materials to supported PBR maps. Blender node trees are not automatically portable to glTF.
8. Use sRGB for base color/emissive and linear data for normal/roughness/metallic/AO. Confirm glTF channel packing: roughness G, metallic B, AO R where used.
9. Pack textures into GLB for dependable loading. Remove unused maps. Tune food/ceramic/metal roughness under neutral light.
10. Export GLB, validate, reopen in a separate viewer/Blender scene, then inspect in the target R3F stage. Export success alone is insufficient.
11. Name articulation nodes exactly and assert their presence in automated asset validation.
12. Keep the editable `.blend` or reproducible generation script under an appropriate source directory. Final app serves optimized exports, not Blender source files.

Proposed initial budgets, to be revised from measurements: roughly 20-60K triangles per dish, 30-100K for a hero prop, and a small visible camera/chain instance cost. These are starting budgets, not proof that a mesh is sufficiently detailed or fast. Draw calls, fill rate, transparency and texture memory matter as much as triangle count.

## 8. GLB loading and resource architecture

Suggested new modules:

```text
src/components/scenes3d/ModelAsset3D.tsx
src/components/scenes3d/PaperProofStage3D.tsx
src/components/scenes3d/GaussianSplatMaterial.ts
src/components/scenes3d/PresentationTimeline.tsx
src/data/modelManifest.ts
src/data/paperProofTargets.ts
tools/blender/prepare_assets.py
tools/blender/build_paper_assets.py
tools/validate_assets.py
tools/bake_splat_samples.*
```

Names are proposed, not existing files.

Use `useGLTF` and its installed-version supported loader configuration. Inspect the locally installed Drei/Three code/types before wiring Draco, meshopt, or KTX2; do not blindly copy APIs from another release. Keep decoders/transcoders local if compression is used and offline playback is expected. Draco compresses mesh geometry; KTX2/Basis handles texture compression; meshopt is a separate geometry/buffer optimization path.

Cache the loaded source scene, clone per independently animated instance, and preserve shared geometry/textures. A single Three.js Object3D cannot be parented in multiple scenes at once. Clone materials only when that instance needs distinct opacity, roughness, tint, or emissive animation. Use `SkeletonUtils.clone` for skinned hand instances when necessary.

Do not mutate the cached GLTF source material to implement a dish's SH-0 toggle; that could alter every copy of the dish. Do not dispose loader-cached shared geometry or textures when one instance unmounts. Dispose only instance-owned clones, custom buffers/materials, and generated textures. Document ownership.

Preload the GPU/phone and first dish first, then assets needed by adjacent slides. Avoid eagerly decoding every paper page, every dish texture and every hardware asset at startup. Use Suspense with a deliberate loading presentation and an error boundary that identifies missing assets during development. Preserve a graceful non-WebGL fallback and explicit asset-load failure handling. A permanently blank Suspense fallback is not an acceptable final loading experience.

Maintain one persistent Canvas. Stable component keys prevent unwanted remounts/restarts. Render only needed high-cost content. Handle context loss, slow/cold loading, rapid navigation, and failed texture/decoder requests.

## 9. Gaussian renderer implementation requirements

### Ground truth distinction

Surface samples from these GLBs provide a faithful illustrative mesh/splat hybrid. They are not trained 3DGS output unless actual Gaussian parameters from the research pipeline are supplied. Do not claim scientifically measured SH coefficients or reconstruction quality from an artistic shader.

### Offline sampling pipeline

1. Traverse all food mesh primitives and transform vertices/normals into a consistent dish-root coordinate system. Include/exclude plate and food through explicit mesh groups.
2. Sample triangles proportional to surface area, using barycentric interpolation for position, normal and UV. Vertex sampling alone produces density bias.
3. Evaluate base color from the texture and material factor at the sampled UV. Handle UV transforms, wrap mode, multiple materials, and color-space conversion. Decode sRGB once into linear light.
4. Derive stable tangent frames and anisotropic covariance scales from local geometry or a documented illustrative heuristic. Sample density must preserve ingredients and the silhouette.
5. Store deterministic typed binary attributes: position, normal/tangent or quaternion, covariance scales, linear color, activated opacity, and stable seed/ID. Document format version, stride and units.
6. Use multiple LODs rather than large JSON parsed on every slide. Choose counts using actual image quality/performance measurements. Avoid rebuilding arrays each React render.
7. Artificial low-opacity halo samples used to teach pruning must be explicitly separated from the sampled surface data. Do not describe them as measured reconstruction artifacts.

### Billboard shader

Use an instanced quad per splat and a fragment-space Gaussian. A basic fragment kernel is:

```glsl
vec2 q = vLocal; // standardized ellipse coordinates, e.g. a +/-3 sigma quad
float gaussian = exp(-0.5 * dot(q, q));
float alpha = vOpacity * gaussian * uTransition;
if (vOpacity < uOpacityThreshold || alpha < uRasterCutoff) discard;
```

Keep the per-primitive pruning threshold and a tiny raster cutoff distinct. Comparing every fragment's alpha to 0.005 would shrink every splat footprint and would not faithfully represent pruning whole low-opacity primitives.

For the stronger implementation, build the 3D covariance from orientation/scale, transform into view space, project with the perspective Jacobian, and use eigenvectors/eigenvalues of the resulting 2x2 covariance to place the screen-space ellipse. Clamp minimum footprint and invalid/near-plane values. A simple camera-facing stretched quad can be an initial milestone but is not full projective covariance rendering.

Use depth testing, transparent blending, and normally `depthWrite=false`. Choose straight-alpha or premultiplied-alpha consistently across fragment output and blend state. Three.js sorts transparent objects, not each instance within an instanced mesh. Sort splats back-to-front in view space or implement a clearly documented order-independent approach with its accuracy limits. Validate crossings under orbit and extreme camera views.

For a modest presentation sample count, a throttled sort when camera/object transforms change may be sufficient; measure cost. Reorder every dependent attribute consistently. Reordering positions alone corrupts the asset. Do not allocate/sort large new arrays every frame without profiling.

Use a shared geometry and shader, efficient instance buffers, and shader uniforms for mode interpolation. Ensure bounding volumes include billboard footprints and animated spikes so frustum culling does not cut them off.

### Required modes and transitions

| Mode | Visible behavior | Verification |
|---|---|---|
| Mesh | Detailed textured GLB with physically sensible food sheen | Retains full dish identity |
| Sparse SfM illustration | Reduced points sampled from the same geometry | Silhouette aligns with mesh |
| Gaussian | Dense soft radial ellipses, not solid spheres/discs | Close-up shows Gaussian falloff and smooth coverage |
| SH-0 | Matte view-independent appearance approximation | No strong moving specular sheen |
| SH-2 | Richer view-responsive sheen approximation | Sauce/cheese gloss visible as view changes |
| SH 1/3 controls | Intermediate and richer modes as described by the UI | Controls have meaningful distinct feedback |
| Pruning | Whole faint halo primitives dissolve below activated-alpha threshold | Increasing threshold predictably removes the intended samples |
| Hedgehog | Very thin high-eccentricity outward spikes | Sharp needles, not enlarged spherical blobs |
| Bounding paradox | Boundary samples stretch outward when masking is off | Restoring mask smoothly returns a clean boundary |

Implement mesh <-> sparse <-> splat crossfades with an intentional transition interval. Dithered mesh coverage can avoid opaque depth hiding the transparent cloud. Verify intermediate frames: no sudden black flash, z-fighting, double-dark image, ghost plate, or alpha pop.

The initial sheen approximation can adjust PBR roughness plus a view-direction term in the splat shader. If genuine SH is implemented, evaluate the real SH basis with documented coefficient data. Label implementation claims accurately in engineering docs.

For hedge-hog teaching geometry, use a visible long axis and very small tangent axes, with eccentricity parameter >1000 when asserting that condition. Keep illustrative spikes from obscuring UI. The mathematical threshold is a scale ratio, not a reason to scale the whole dish 1000x.

## 10. Physical paper proof system

### Existing textures

All six page PNGs are 1870 x 2420, corresponding to 220 DPI for a US Letter page. They are already suitable for full-page viewing. They may need higher-resolution crops/full pages for extreme close-ups. Do not describe the current images as above 220 DPI.

`fig1_pipeline.png` is 1902 x 1145. `fig2_renders.png` is 1904 x 632. Use these actual figures when showing research results. A decorative GLB dish cannot replace Fig. 2's experiment evidence.

### Mesh preparation

- Start from the PDF's actual page aspect ratio. For a physical-unit Blender convention, Letter is approximately 0.2159 x 0.2794 m; confirm the PDF page box before export.
- Author a subdivided sheet with restrained curl concentrated near an edge/corner. Preserve readable UVs and avoid excessive bend through dense equations/tables.
- Use the user-requested approximately 0.4 mm sheet/edge thickness where appropriate, then scale into stage units consistently. Thickness in millimeters must not be confused with normalized scene units.
- Front material: white paper, roughness approximately 0.85, negligible metallic, slight diffuse texture. Test text contrast under scene lighting.
- Back/edge material should not mirror the front text. Use correct backface orientation and visible physical edge.
- Embed full page textures. For text, consider lightly lit/emissive/unlit front treatment if necessary to preserve white and black under tone mapping; keep thickness/back physically shaded. Document the choice.
- Keep lime-green highlights as separate controllable geometry/shader masks with a small depth offset or polygon offset, correctly attached to the curled page surface.
- Use the real hand's `index_tip` to align the fingertip with the target. A long stylus is not the requested hand replacement.

### Proof target metadata

Create per-slide entries containing page, normalized top-left target rectangle, camera framing margin, pointer target, highlight sweep duration, entry/exit pose, and caption. Distinguish label rectangles from table/paragraph/equation rectangles. `memory/paper_proof_label_anchors.json` only contains label boxes; expand each after visually identifying the full region.

For an uncurled page of width W and height H, top-left image coordinates `(u,v)` map to local page `(x,y) = ((u-0.5)W, (0.5-v)H)`. With curl, evaluate the same surface parameterization or a UV-aware anchor mesh; do not use flat coordinates that float away from the page.

| Presentation slide | Page | Evidence target |
|---|---:|---|
| 5 | 2 | Eq. (1)-(2): covariance and projection |
| 6 | 2 | Eq. (3)-(6): SH, compositing, loss, LPIPS |
| 7 | 3 | Fig. 1 and capture/preprocessing architecture |
| 8 | 4 | Table III, registered frames and error values |
| 9 | 4 | Table IV and relevant memory-engine description |
| 10 | 2 | Table I, SH-2 row and coefficient/property comparison |
| 11 | 4 | Table V, progression/plateau rows |
| 12 | 4 and 5 | Table VI on page 4; Fig. 2 separately on page 5 |
| 13 | 5 | Table VIII and Table VII where pipeline evolution is shown |
| 14 | 5 | Table IX, intervention rows |
| 15 | 5 | Failure-mode analysis and Eq. (8); any spillover text must follow the actual PDF |

Slide 12 currently has a combined `TABLE VI & FIG. 2` label with page=4. Do not pretend Fig. 2 is on page 4. Support multiple proof targets/pages or keep the distinct figure viewer explicitly separate.

### Proof choreography

1. Capture current slide camera/control state and suspend normal orbit.
2. Recede/fade competing props and DOM overlays without hiding navigation/close controls.
3. Bring the active physical page/stack into an uncluttered stage.
4. Fly camera from full-page view toward the exact evidence rectangle with smooth position and look-target interpolation.
5. Animate the hand approach; keep its wrist outside the reading region and fingertip next to the relevant row.
6. Sweep the green highlighter across the actual target, attached to the paper UV region. Never cover the text with opaque green.
7. Reveal a concise numerical proof callout only after the evidence is visible.
8. Allow close inspection, then restore camera, controls, overlays and timeline policy on close/Escape/navigation.

Keep this inside the persistent Canvas. Retain a secondary accessible 2D reading option and PDF link where useful, but do not count that as the mandatory physical proof implementation. Trap focus in any DOM dialog shell, label Close, support Escape, and restore focus to the proof trigger.

## 11. Timeline, camera and layout

### Shared timeline

Use one presentation time source for authored motion: slide-local elapsed time, playing/paused state, replay generation, and optional proof-local time. Stop using `clock.getElapsedTime()` as the owner of visible authored beats. Fan rotation, hand movement, ring pose, scale sway, marker sweep, chart drawing and CSS animations must honor Pause and Replay.

A small timeline context/ref can feed `useFrame` without forcing a full React render every frame. Use state only for discrete UI changes. Handle tab visibility changes and cap large resume deltas to avoid jumps. Tie manual interaction overrides to explicit state so automatic dish/stage cycling does not immediately undo clicks.

### Camera ownership

Define modes such as `choreography`, `inspection`, `proof`, and `overview`. Exactly one owner writes camera pose at a time. If OrbitControls owns the camera, update its target rather than fighting it with another frame callback. During flights, disable input and interpolate both camera position and look target. Restore control limits and damping state after flight.

Use framerate-independent interpolation or time-based easing. Fixed per-frame lerp factors change animation speed with FPS. Preserve a consistent focus point and avoid crossing the near plane. Calibrate camera distance/FOV against model bounds and viewport aspect ratio.

### Reserved screen regions

- Top band: slide label, title, subtitle and proof controls.
- Bottom band: takeaway/ticker above HUD; HUD always clickable and legible.
- Bookends: hero objects in outer thirds; center headline has an explicit exclusion zone.
- Two-column analytical slides: reserve one half for cards, the other for 3D. Resize or reframe the object before letting it collide with a card.
- Three-dish/failure slides: place objects in an upper exhibition band and cards beneath, with measurable separation.
- Proof mode: the evidence rectangle gets priority; props and UI must yield space.

Project object bounding boxes into screen coordinates at the final camera pose and compare with headline/UI rectangles. Visual screenshots still decide whether the composition is attractive. Test both entry/exit and settled beats, not only a paused final frame.

1920x1080 and 1280x720 are 16:9; 1440x900 is 16:10. Test all three explicitly. Do not rely only on Tailwind width breakpoints: short viewport height can clip content even at desktop width.

### Lighting/material calibration

The existing local Lightformer environment should be redesigned into broad key/fill reflection panels plus a narrower rim. Add restrained key/fill/rim direct lights where needed. Use the same neutral calibration objects while tuning cobalt, arena, studio and white themes.

Test metal under neutral reflection first. Metals need visible reflected sources; increasing ambient intensity alone will not create convincing shroud/brass highlights. Food should remain dielectric, glass/bezel should have believable reflections, paper should retain readable black text, and emissive strips must not wash out their silhouette.

Use soft floor contact shadows, not objects apparently floating over disconnected dark blobs. Keep shadow maps and ContactShadows cost measured. Prefer baked/contact solutions for static assets where appropriate. Depth-of-field is optional polish only after paper and type remain crisp; do not blur the evidence to imitate cinematography.

## 12. Slide-by-slide execution map

| # | Preserve | Upgrade and composition | Interaction / acceptance |
|---:|---|---|---|
| 1 | Correct title, authors, venue, subtitle | Detailed GPU left and phone/dish right; cobalt; center headline protected | Initial converge/replay; fans rotate correctly; no dark slab across words |
| 2 | TODAY -> OPPORTUNITY -> CHALLENGE and takeaway | Printed textured menu, studio turntable with pizza, WebAR phone; clean card band | Staggered reveals and ticker; all three props remain recognizable |
| 3 | Training/representation/deployment constraints, 24 GB vs 8 GB, <80 MB | Crafted ring; hardware/dish faceoff; padded corners and clean white mat | Cards and VS labels never cover essential silhouettes; ropes do not cut through text |
| 4 | Gaussian tuple and four parameter explanations | Mesh/surface-splat dish; isolate centers, covariance, opacity and view color | Every primitive selector produces a distinct, reversible change |
| 5 | Eq. (1)-(2) | Clean ellipsoid/projection teaching geometry; physical page-2 proof | Proof camera lands on equations; no equation overflow |
| 6 | SH, compositing, loss and LPIPS relationship | Soft Gaussian alpha layers with readable ray/tile diagram; page-2 proof | Steps 1/2/3 focus the intended mechanism and preserve pause state |
| 7 | Six technical stages and Fig. 1 | Refined pipeline specimens/rig/phone; intentional stage camera motion | Manual stages do not get immediately overwritten; Fig. 1 readable on page 3 |
| 8 | Exact Table III | Turntable rig, realistic camera models/illustrative capture poses | All 300-frame claims remain tied to table; page-4 proof; scene not too wide |
| 9 | Exact memory comparison/interventions/Table IV | Detailed GPU; refined memory visual; clean right-side telemetry | uint8 ON/OFF visibly changes memory state; restored mode is correct |
| 10 | SH table and two-stage compression | Same-dish matte/gloss response and Gaussian halo pruning | SH 0-3 and opacity threshold are real visual controls; proof targets Table I |
| 11 | Experiment progression and artifact warning | Clean pasta -> sharp needle overfitting; animated stamp; chart | Pause/replay synchronized; stamp does not hide chart/dish; page-4 Table V proof |
| 12 | All three production rows and target thresholds | Three high-quality dishes in a spotlight exhibition band | Dish selection; Fig. 2 comparison; Table VI/page4 and Fig.2/page5 correctly separated |
| 13 | Baseline comparison and honest contribution claim | Page-5 Table VIII proof, hand, paired result callouts | Camera zoom/highlight align to actual row; no unsupported smallest-file claim |
| 14 | Table IX and four interventions | Live dish failure recovery plus memory/compression feedback | Each toggle individually and combined affects correct visual state; restore all ON |
| 15 | Three failures, measured slowdown, paradox and needle condition | Three uncluttered dioramas with distinct effects | Hover/focus/click works accessibly; mode emphasis resets predictably |
| 16 | Measurements vs cautions | Ornate brass scale with properly suspended pans | Hover/focus/tap changes tilt; pans counter-rotate; no chain detachment |
| 17 | Three limitations and five reproducibility items | Clean crimson-top cards; restrained backdrop | Checklist, overview and shortcuts usable; never mark scientific claims verified merely by clicking UI |
| 18 | Corrected KPIs, full pipeline ribbon, thanks/repository | Cobalt bookend heroes; clear closing type and KPI band | Hero entry, replay, navigation; no collisions at any target size |

The scale corresponds to slide 16 of this presentation. Its inspiration appears in a differently numbered reference scene; do not move it to this presentation's slide 11 and break the deck order.

## 13. Recommended execution order

### Milestone A: reproducible baseline

Read context, inspect real reference close-ups, record commands/environment, preserve data, create a backup or initialize/version changes according to workspace policy. Save baseline screenshots before editing. Confirm Antigravity's Blender MCP and browser access; document real blockers early without abandoning independent work.

### Milestone B: one finished hero and one finished dish

Validate the pizza candidate in Blender/neutral viewer; replace it if inadequate. Finish GPU and phone with correct pivots/nodes/materials. Build the reusable loader and demonstrate slide 1 with protected text and slide 4 with a high-quality dish. Approve materials and framing before multiplying assets.

### Milestone C: all physical GLBs

Complete remaining dishes, menu, rig/camera, ring, scale, hand and paper assets. Validate every file and node contract. Record asset licensing and measured costs. Remove placeholder physical prop JSX only when the replacement is working.

### Milestone D: rendering and timeline

Implement area-weighted mesh sampling and Gaussian shader; add meaningful sparse/splat/mesh transitions, opacity pruning, sheen, spikes and boundary stretching. Unify motion with the presentation clock and settle camera ownership.

### Milestone E: physical proofs

Author UV targets from the PDF; implement page/hand/highlight/camera sequence; support multiple page targets for production results. Verify text at actual zoom levels. Keep document access functional if WebGL fails.

### Milestone F: all-slide composition

Calibrate themes and stage layouts at all three viewport sizes. Check early/middle/final beats and transitions. Tune headline exclusion, card columns, dish band, scale center lane, HUD/ticker separation and proof focus.

### Milestone G: acceptance and delivery

Run the exact requested build, asset validation, network/console audit, interactive matrix, performance capture, cold-load/rapid-navigation and fallback tests. Complete the companion checklist with actual evidence. Deliver measured results and remaining limitations, not an unqualified perfection claim.

## 14. Validation strategy

Use `docs/ANTIGRAVITY_ACCEPTANCE_CHECKLIST.md` as the gate. Save screenshots under `artifacts/verification/`, a results table under `docs/VERIFICATION_REPORT.md`, and performance/network evidence in machine-readable files where practical.

Do not mark anything passed because the code compiles, a file exists, or an automated screenshot was produced. An agent must inspect the relevant rendered result. Retest after the final material/camera changes.

For each screenshot, record slide, viewport, beat/proof state, active toggles, renderer/device, and whether WebGL or fallback was active. For performance, record CPU/GPU/browser, DPR and rendered viewport, warm/cold state, scene mode, sample count and frame-time distribution. Aim for the user's 60 FPS target on the named test machine, but report failures honestly and optimize before claiming success.

Texture and GPU memory should be measured/estimated explicitly. Six uncompressed page textures with mipmaps may exceed 100 MiB even before dishes and hardware are loaded. Use staged residency and cropped/high-resolution proof assets intentionally. Increasing texture resolution without a residency plan can regress the resource-aware premise of the presentation.

### Rejection conditions

- A physical prop is still a crude procedural placeholder in the main WebGL path.
- A downloaded GLB was only renamed/exported without fixing its scale, materials or origin.
- Pizza/pasta/sandwich look like the same generic mound.
- Gaussian mode still uses opaque/solid sphere pebbles or flat hard discs.
- Mesh and splat silhouettes/colors visibly disagree.
- SH/opacity/ablation UI updates a number without the promised visual effect.
- A proof button only opens the existing 2D image modal.
- A hand/highlight points to the wrong PDF row or covers the text.
- A paper equation/table is unreadable at the authored proof zoom.
- Paused authored motion continues or replay starts in a stale clock state.
- Headline, cards, stamps, 3D props or HUD overlap at required viewports.
- Missing textures/decoders/GLBs, console errors, shader compile failures, or silent fallback during a claimed WebGL pass.
- Performance is called 60 FPS without frame-time measurements.
- Scientific metrics/slide order were altered to make a visual fit.

## 15. Final response Antigravity should provide

Report the implemented changes, exact assets and provenance, exact commands/check results, browser/device/viewport coverage, screenshot/walkthrough paths, performance measurements, and any unresolved issues. Explicitly state whether Blender MCP was used and where its editable source/reproducible scripts live.

Keep an implementation gap open until evidence closes it. A confident narrative is not evidence of completion.
