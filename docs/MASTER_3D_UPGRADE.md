# Master 3D asset and presentation upgrade

Preview the presentation at http://localhost:5174/presentation_research_paper/.

## Supplied assets

The six requested Downloads files have optimized copies in public/models. Their source files are preserved. Normalization centers the horizontal pivot, grounds the lowest point and applies a uniform scale. Embedded textures are resized to 3072px for the benchmark dishes and 1536px for secondary props. Draco geometry uses the local decoder.

| Runtime file | Web size | Source |
| --- | ---: | --- |
| pasta_bowl_-_polycam.glb | 2.98 MB | Moshe Caine, CC-BY-4.0 |
| pizza.glb | 8.72 MB | Gurkha, CC-BY-4.0 |
| e76432de58f045f2a4384b03bf2e1f6e.glb | 2.58 MB | seirogan, CC-BY-4.0 |
| panuccis_pizza.glb | 0.26 MB | CzernO, CC-BY-4.0 |
| club_sandwich_pile.glb | 3.47 MB | alban, CC-BY-4.0 |
| stamp_of_the_jewish_religious_congregation.glb | 2.24 MB | Virtual Museums of Małopolska, CC0 |

Original source links, license URLs, modifications and hashes are recorded in [the attribution table](../public/models/ATTRIBUTION.md) and [the asset manifest](../public/models/LOCAL_ASSETS.json). The model viewer includes a credits link. The two secondary food props decorate the printed-menu exhibit.

Additional camera/tripod and plate candidates were found on Sketchfab. Download attempts failed with Windows socket error 10013. The existing camera rig remains available throughout the capture scenes.

## Presentation changes

- Typography uses approximately 25% larger explicit text sizes and responsive table layouts. Mathematical equations use KaTeX on slides and in the proof callouts.
- Slide 3 has a unified stage with balanced GPU, pizza and phone proportions. The vertical divider is removed.
- Slide 4 loops through sparse points, anisotropic ellipsoids, the supplied pizza, disintegration and reconstruction. The 14-second loop reaches zero opacity briefly at the seam.
- Slide 5 uses a camera body, projection rays, principal axes, glossy anisotropic ellipsoid and Gaussian footprint. Pointer movement changes the orientation and footprint. Both equation cards are numbered.
- Slide 6 presents a single radiance sphere and orbiting camera vector, depth-ordered Gaussian layers with transmittance/color accumulation, and a sharp reference image beside a progressively sharpening render and error heatmap. The reference image is a presentation render of the supplied pasta scan. Its animated loss is an illustrative explanation.
- Stage 06 of Slide 7 adds a dish and AR reticle above the mobile deployment prop.
- Slide 9 uses cylindrical telemetry gauges, separate labels and a laser ceiling. The GPU sits beside the gauges. Hardware rows span the right-hand stack to fit the enlarged text.
- Slide 11 draws the verified PSNR curve over six seconds. The supplied stamp drops at 300K, produces an impact pulse and lifts away, leaving distressed red HEDGEHOG ARTIFACT text. Needles grow over the supplied pasta mesh.
- Slide 13 shows the exact three supplied food assets below the physical paper.
- Slide 17 gives the paper its own visual space. Mesh clicks toggle a medium title-and-authors inspection. Escape restores the full sheet.
- Slide 18 has a title/subtitle, 2×2 metric grid, rotating three-dish turntable, pipeline strip, repository link and closing footer.

All solid food presentations now resolve through the supplied GLBs. The surface-sampled Gaussian demonstrations were regenerated from those meshes. The paper's measured GLOMAP, SH, training-iteration and production datasets remain unchanged.

## Implementation and verification

The main updated files are src/index.css, Scene3D.tsx, modelManifest.ts, MathPolish3D.tsx, MasterScenes3D.tsx, ScientificStage3D.tsx, StageProps3D.tsx, ModelAsset3D.tsx and the act overlays. Asset preparation is in tools/integrate_local_models.py and tools/compress_food.cjs. The six paper pages share a finite loader cache across navigation.

The production build passed. Browser checks covered all 18 slides and all three math states with zero recorded runtime errors or console warnings. The reconstruction loop, stamp trigger, three food exhibit routes, decorative-menu props, paper mesh clicks, second-click return, Escape return and KaTeX proof callouts were exercised. Text overflow checks covered 1440×900, 1280×720 and 1024×768.

Verification captures and measurements are in artifacts/master. The full run is recorded in verification.json, the typography/layout pass in final-verification.json, and the final corrected layouts and repeated proof navigation in release-verification.json. Desktop frame measurements are machine-specific and include occasional longer frames.
