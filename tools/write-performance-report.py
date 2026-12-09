"""Publish measured results; never infer a 60 FPS guarantee from median FPS."""
import json
from pathlib import Path

folder=Path('artifacts/performance')
before=json.loads((folder/'before.json').read_text())
after=json.loads((folder/'release.json').read_text())
models=json.loads((folder/'model-sizes.json').read_text())
props=json.loads((folder/'prop-sizes.json').read_text())
ui=json.loads(Path('artifacts/master/verification.json').read_text())
assert len(ui['slides'])==18 and len(ui['gpu_routes'])==5 and not ui['errors'] and not ui['warnings']
assert ui['table_viii_proof']['targetId']=='s13-table8'
assert after['cache']['complete'] and after['canvas_count']==1 and not after['errors'] and not after['warnings']
def model_row(row):
    after_text='Removed' if row.get('removed') else format(row['after_bytes']/1e6,'.3f')
    return f"| `{row['filename']}` | {row['before_bytes']/1e6:.3f} | {after_text} | {row['before_triangles']:,} | {row['after_triangles']:,} |"
rows='\n'.join(model_row(row) for row in models)
prop_rows='\n'.join(f"| `{r['name']}.glb` | {r['before_bytes']/1e6:.3f} | {r['after_bytes']/1e6:.3f} | {r['after_triangles']:,} |" for r in props)
active_before=sum(r['before_bytes'] for r in models if not r.get('removed'))
active_after=sum(r['after_bytes'] for r in models)
all_before=sum(r['before_bytes'] for r in models)
startup_before=sum(r['bytes'] for r in before['startup_requests'])
startup_after=sum(r['bytes'] for r in after['startup_requests'])
cold_before=max(r['max_ms'] for r in before['transitions'].values())
cold_after=max(r['max_ms'] for r in after['transitions'].values())
warm_after=max(r['max_ms'] for r in after['warm_transitions'].values())
steady=max(r['p95_ms'] for r in after['steady'].values())
report=f'''# Presentation performance optimization

Measured 9 December 2026 against the production preview at
`http://127.0.0.1:5174/presentation_research_paper/`.

## Results and limits

| Measurement | Before | Optimized |
| --- | ---: | ---: |
| First contentful paint | {before['first_paint_ms']:.0f} ms | {after['first_paint_ms']:.0f} ms |
| Slide 1 visible and interactive | {before['slide1_ready_ms']:.1f} ms | {after['slide1_ready_ms']:.1f} ms |
| Initial GLB transfer | {startup_before/1e6:.3f} MB / {len(before['startup_requests'])} files | {startup_after/1e6:.3f} MB / {len(after['startup_requests'])} files |
| Active food/decorative GLBs | {active_before/1e6:.3f} MB | {active_after/1e6:.3f} MB |
| Worst frame gap during first-visit navigation | {cold_before:.1f} ms | {cold_after:.1f} ms |
| Steady animation, worst measured p95 | — | {steady:.1f} ms |
| Rapid scrubbing, p95 / maximum | — | {after['rapid_scrubbing']['p95_ms']:.1f} / {after['rapid_scrubbing']['max_ms']:.1f} ms |
| Warm navigation, maximum | — | {warm_after:.1f} ms |

Initial interactivity meets the under-three-second target on this machine. Steady
animation is approximately 60 FPS. A strict, uninterrupted 60 FPS lock has **not**
been achieved: first visits still produced isolated gaps up to {cold_after:.0f} ms,
and warm entry to Slides 4 and 11 showed occasional longer frames. These outliers
are included above; median or clamped telemetry is not used to conceal them.

This is an unthrottled loopback measurement in fresh Chromium contexts, Windows,
ANGLE / Intel Iris Xe / Direct3D 11, 1440×900 CSS pixels, DPR 1.5. The independent
requestAnimationFrame probe records raw, unclamped intervals. It measures browser
frame scheduling, not a hardware presentation-time guarantee. Network throttling,
mobile hardware and a physical projector were not benchmarked.

Background preparation of all 18 stages, six paper pages and six inspection views
completed at {after['warmup_complete_ms']/1000:.1f} seconds in this run. This optional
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
{rows}

Active models are {100*(1-active_after/active_before):.1f}% smaller. Including the
three removed unused procedural duplicates, this directory shrank from
{all_before/1e6:.3f} MB to {active_after/1e6:.3f} MB. Originals are preserved outside
the served directory in `artifacts/performance/original-models/`; the user's
Downloads files were not modified. All six remaining models are used by slides
or the menu inspection exhibit.

Additional prop and paper GLBs were reduced from
{sum(r['before_bytes'] for r in props)/1e6:.3f} MB to
{sum(r['after_bytes'] for r in props)/1e6:.3f} MB. Paper textures use lossless WebP,
up to 2048 px wide / 3072 px tall, preserving readable IEEE typography. Source
PDFs and page PNGs remain unchanged.

| File in public/assets/models | Before MB | After MB | After triangles |
| --- | ---: | ---: | ---: |
{prop_rows}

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
'''
Path('docs/PERFORMANCE_OPTIMIZATION.md').write_text(report,encoding='utf8')
print('Wrote docs/PERFORMANCE_OPTIMIZATION.md')
