# Current runtime food and stamp assets

The current presentation uses the supplied GLBs in public/models. Creator, source links, CC-BY/CC0 licenses and modifications are listed in [the current attribution file](../../models/ATTRIBUTION.md). Earlier preparation records below describe archived props.

# 3D Asset Provenance, Licenses & Attribution

Current editorial update: runtime food now loads from `public/models/`. See `public/models/PROVENANCE.json` for the exact source, generation method and SHA-256 of each current GLB. Pizza uses a surface reconstructed from a local captured point cloud; pasta is an authored ingredient-textured PBR model; sandwich uses the cached Mint CC0 mesh with separate photographic ingredient materials. These models are illustrative presentation assets, not substitutes for the paper's measured PLY files. The files in the table below remain legacy props and original preparation records. Paper Pages 1, 4 and 5 were regenerated from the actual PDF at 2048px wide; paper materials use matte roughness 0.85.

> **Pipeline Environment Disclosure:** Neither Blender nor a Blender MCP server is installed/exposed in this workspace environment. Every GLB below was cleaned, assembled, textured, and exported reproducibly using pure Python (`numpy`, `PIL`) glTF 2.0 tooling in `tools/`, then inspected via Playwright WebGL2 renders.

> **Scientific Distinction:** Dish GLB models and surface-sampled splats are *illustrative presentation assets* representing Pizza, Pasta, and Sandwich menus; all quantitative benchmarks come directly from the IEEE research paper (`Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf`).

| Asset (`public/assets/models/`) | License | Provenance & Modifications | Nodes / Pivots | SHA-256 (first 16) |
|---|---|---|---|---|
| `dish_pizza.glb` | CC0 / Authored | Mint.gg CC0 pepperoni-pizza (enhanced albedo, dielectric roughness) + Poly Haven CC0 carved_wooden_plate (warm walnut finish) + sculpted basil garnish | `dish_pizza_root, plate_root, food_root` | `a95be6acc1c49c58` |
| `dish_pasta.glb` | Authored (Project) | Authored procedural culinary 3D model: glazed stoneware bowl, ragu mound, 56 curved hollow fluted rigatoni tubes, melted mozzarella curds, and basil leaves | `dish_pasta_root, plate_root, food_root` | `a5fbec2c551c7457` |
| `dish_sandwich.glb` | CC0 / Authored | Mint.gg CC0 club-sandwich (warm toasted bread/fillings, zero metallic, dielectric PBR) + crafted matte-black stoneware restaurant plate | `dish_sandwich_root, plate_root, food_root` | `108812b8f98d57dd` |
| `rtx_gpu.glb` | Authored (Project) | Authored CAD-precision hard-surface RTX 3070 Ti dual-fan workstation GPU | `rtx_gpu_root, gpu_chassis, fan_left, fan_right` | `eafc0997ec12f183` |
| `webar_smartphone.glb` | Authored (Project) | Authored CAD-precision titanium smartphone with UV-mapped WebAR food menu OLED screen | `webar_smartphone_root, phone_chassis, screen` | `bbc837599010f708` |
| `printed_menu.glb` | Authored (Project) | Authored open hardcover restaurant menu stand with UV-mapped menu typography & dish thumbnails | `printed_menu_root` | `df4a77d5f79802cf` |
| `camera_mini.glb` | CC0 / Authored | Poly Haven CC0 Camera_01 (cleaned: strap removed, optical sapphire lens fixed, normalized upright +Z lens axis) | `camera_mini_root` | `6b43d1414ddc1d6b` |
| `turntable_studio_rig.glb` | CC0 / Authored | Authored brushed aluminum motorized turntable + articulated platter node + Poly Haven CC0 Camera_01 on tripod + Poly Haven CC0 flood_lights standing key lamp | `turntable_studio_rig_root, turntable_base, platter, tripod_camera, studio_floodlight` | `c23c2e4510d636e5` |
| `boxing_ring.glb` | Authored (Project) | Authored championship arena with woven canvas mat, blue/red turnbuckle pads, and catenary ropes | `boxing_ring_root` | `e3408de98fe11021` |
| `balance_scale.glb` | Authored (Project) | Authored antique brass museum justice scale with crowned winged finial, pivoted beam, and 3-strand beaded chains | `balance_scale_root, scale_column, beam, left_pan, right_pan` | `4f32908827c03dd8` |
| `pointer_hand.glb` | CC0 / Authored | Mint.gg CC0 robot-hand reshaped smoothly into index-pointing gesture with explicit index_tip node | `pointer_hand_root, index_tip` | `8e21a39174c15247` |
| `paper_page_1.glb` | Authored (Project) | Rendered 220 DPI US Letter IEEE paper page 1 (1870x2420) | `paper_page_1` | `ebdb09b81168c4d1` |
| `paper_page_2.glb` | Authored (Project) | Rendered 220 DPI US Letter IEEE paper page 2 (1870x2420) | `paper_page_2` | `23b0acfd4108926f` |
| `paper_page_3.glb` | Authored (Project) | Rendered 220 DPI US Letter IEEE paper page 3 (1870x2420) | `paper_page_3` | `f4aa0786312415ac` |
| `paper_page_4.glb` | Authored (Project) | Rendered 220 DPI US Letter IEEE paper page 4 (1870x2420) | `paper_page_4` | `cba2eb177595a6ae` |
| `paper_page_5.glb` | Authored (Project) | Rendered 220 DPI US Letter IEEE paper page 5 (1870x2420) | `paper_page_5` | `00ca02b8fead2e26` |
| `paper_page_6.glb` | Authored (Project) | Rendered 220 DPI US Letter IEEE paper page 6 (1870x2420) | `paper_page_6` | `52827093a9217da6` |
| `research_paper_stack.glb` | Authored (Project) | Layered 5-sheet physical manuscript backing stack matching US Letter curl geometry | `stack_sheet_0, stack_sheet_1, stack_sheet_2, stack_sheet_3, stack_sheet_4, research_paper_stack_root` | `2231b16b559ec862` |
