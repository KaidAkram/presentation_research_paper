# Ground-Truth Content Inventory: 18-Slide Deck + IEEE Paper

Sources verified directly via PDF inspection:
- `Research Paper presentation-2.pdf` (18 slides, exact presentation order)
- `Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf` (6 pages, IEEE format)

**Authors:** Akram KAID, Nouar Mohammed ELHAFNAOUI, Belkacem KHALDI  
**Affiliation:** Ecole Supérieure en Informatique 08 mai 1945 (ESI-SBA), Sidi Bel Abbès, Algeria (LaBRI-SBA lab)  
**Venue (from Slide 1):** ISNIB – International Symposium on Innovative Informatics of Biskra  
**Code Repository Referenced in Paper:** `https://github.com/KaidAkram/WebAR-Menu-Pipeline`

---

## Editorial Alignments Applied (Per User Selection)
1. **Slide 1**: Fixed `RESEARCH-AWARE` -> `RESOURCE-AWARE` (matching paper title).
2. **Slide 2**: Fixed `exprience` -> `experience`.
3. **Slide 3**: Fixed `≥ 24 VRAM` -> `≥ 24 GB VRAM` and `convicing` -> `convincing`.
4. **Slide 5**: Fixed `1.3D COVARIANCE` -> `3D COVARIANCE`.
5. **Slide 7**: Fixed `FIVE TECHNICAL STAGES` -> `SIX TECHNICAL STAGES` to match the 6 numbered cards (`01`–`06`) shown on the slide and the full workflow through Web Deployment.
6. **Slide 8**: Fixed `Sfm` -> `SfM` and `error< 0.60 px` -> `error < 0.60 px`.
7. **Slide 14**: Fixed `SYSTEM SYSTEMATIC ABLATION` -> `SYSTEMATIC ABLATION OF INTERVENTIONS`.
8. **Slide 18**: Aligned conflicting infographic values (`5.5 MB`, `~19.2M`) to match verified paper & Slides 12–13 telemetry (`57.2–76.3 MB` WebAR SH-2 final assets `< 80 MB`, `5.5 GB` Peak Training VRAM on RTX 3070 Ti, `~30,000` iterations in `< 6 min`, `1 min` 360° turntable video / `300` curated frames).
9. **Slide 16 & 17 (Paging Arithmetic Note)**: Preserved the presentation's explicit transparency observation — the paper's printed analytical calculation ($2(12.4 - 8.0) / 12.8$) equals $0.6875\text{ s}$ rather than the printed $6.87\text{ s}$ (a factor-of-ten arithmetic discrepancy), whereas the *measured* throughput slowdown is `100 it/s -> 0.17 it/s` (`~588.2× ≈ 600×`).

---

## Complete 18-Slide Order & Verified Metrics

### Act 1 — Vision, Constraints & Representation (Slides 1–4)
1. **Slide 1 — Opening Shot**: *Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR*. Authors, ESI-SBA, ISNIB.
2. **Slide 2 — From Static Menus to Spatial Food Experiences**: *A browser-accessible interaction with reconstructed dishes*. `TODAY` (text & flat photos) -> `OPPORTUNITY` (3D multi-viewpoint exploration) -> `CHALLENGE` (practical on consumer hardware & mobile). Key takeaway: *A convincing WebAR experience begins well before the mobile browser.*
3. **Slide 3 — Photorealism Meets Resource Constraints**: *Training feasibility and mobile delivery are coupled*. `TRAINING` (Ref `≥ 24 GB VRAM` vs Target `8 GB GPU`), `REPRESENTATION` (Raw `~200–600 MB` vs Target `< 80 MB`), `DEPLOYMENT` (Limited browser/device memory vs Convincing novel-view appearance). Question: *Can one integrated pipeline achieve all three objectives?*
4. **Slide 4 — Why 3D Gaussian Splatting?**: *An explicit, differentiable scene representation*. $G_i = (\mu_i, \Sigma_i, \alpha_i, c_i(d))$: $\mu_i$ (3D center), $\Sigma_i$ (shape & orientation), $\alpha_i$ (opacity), $c_i(d)$ (view-dependent color). Takeaway: *Fast explicit splat rendering is attractive, but large numbers of trainable primitives have a memory cost.*

### Act 2 — Mathematical Mechanics & Capture Pipeline (Slides 5–8)
5. **Slide 5 — Mathematics I: From 3D Ellipsoids to Image-Space Splats**:
   - Eq. (1): $\Sigma_i = R_i S_i S_i^\top R_i^\top$, $S_i = \operatorname{diag}(e^{s_{i,0}}, e^{s_{i,1}}, e^{s_{i,2}})$
   - Eq. (2): $\Sigma'_i = J W \Sigma_i W^\top J^\top$
   - Takeaway: *Every 3D Gaussian becomes an elliptical footprint on the screen.*
6. **Slide 6 — Mathematics II: How 3DGS Renders and Learns**:
   - `01 Spherical harmonics`: Eq. (3) $c_i(d) = \sum_{\ell=0}^L \sum_{m=-\ell}^\ell f_{i,\ell m} Y_\ell^m(d)$
   - `02 Alpha compositing`: Eq. (4) $C(p) = \sum_{i\in\mathcal{N}} c_i \alpha_i(p) \prod_{j<i}(1-\alpha_j(p))$ ($16 \times 16$ pixel tiles)
   - `03 Training objective`: Eq. (5) $\mathcal{L} = 0.8\mathcal{L}_1(I,\hat{I}) + 0.2[1 - \operatorname{SSIM}(I,\hat{I})]$ + VGG LPIPS Eq. (6)
   - Takeaway: *SH controls appearance · Blending forms pixels · Loss optimizes the scene.*
7. **Slide 7 — One Pipeline, Six Technical Stages**:
   - `01 ACQUISITION` (360° turntable 4K video) -> `02 PREPROCESSING` (7-stage filter: 3× sampling, Laplacian-Sobel $S(I) \ge 150$, exposure $[30,220]$, $\rho_{\text{hist}} \le 0.97$ / SSIM $\le 0.92$, optical flow $\ge 1.5\text{ px}$, greedy 300-frame coverage, CIELAB + CLAHE + U2-Net masking) -> `03 SfM (COLMAP / GLOMAP)` -> `04 3DGS TRAINING` (memory-aware consumer GPU) -> `05 COMPRESSION` (SH-2 + pruning, `.ply`/`.ksplat`) -> `06 WEB DEPLOYMENT` (React + Three.js / PlayCanvas SuperSplat / WebXR).
   - Takeaway: *A coordinated workflow — not a stand-alone compression trick.*
   - Includes **Paper Fig. 1** (10-step architecture diagram).
8. **Slide 8 — Controlled Capture Simplifies Reconstruction**:
   - Capture pipeline + **Table III (GLOMAP SfM Quality)**:
     - Dish 1 (Pasta): `300/300` frames, `27,176` 3D points, $\bar{\varepsilon} = 0.541\text{ px}$, `8 min 27 s`
     - Dish 2 (Pizza): `300/300` frames, `23,323` 3D points, $\bar{\varepsilon} = 0.580\text{ px}$, `7 min 35 s`
     - Dish 3 (Sandwich): `300/300` frames, `25,410` 3D points, $\bar{\varepsilon} = 0.562\text{ px}$, `8 min 45 s`
   - Takeaway: *All 300 frames registered for every dish; mean reprojection error < 0.60 px.*

### Act 3 — Memory Engineering, Compression & Evaluation (Slides 9–14)
9. **Slide 9 — Feasible Training on a Consumer 8 GB GPU**:
   - Peak VRAM: Standard 3DGS `12.1 GB` vs Modified 3DGS `5.5 GB` (`2.5 GB` headroom under `8 GB` cap).
   - 4 Interventions: `CPU uint8 Image Cache` (4× host savings, JIT $\frac{1}{255} I^{\text{uint8}}_{\text{CPU}}$), `Alpha-Masked Loss` ($\hat{I}_m = \hat{I} \odot A$), `Spatial Bounding Controls` ($r_{bb} = -1$ inactive for turntable), `LPIPS Checkpointing` (32-pixel VGG-16 `conv5_3` safety shield).
   - **Table IV (Hardware/Software)**: RTX 3070 Ti (8 GB GDDR6X, 256-bit), i7-12700K / 32 GB DDR5, PCIe Gen 4.0 ×16 (~31.5 GB/s theoretical, ~12.8 GB/s swap), PyTorch 2.1.2 + CUDA 11.8, GLOMAP, PlayCanvas WebXR / SuperSplat.
10. **Slide 10 — Two-Stage Compression for WebAR Delivery**:
    - Stage 1: SH degree `3 -> 2` (`62 -> 38` props/pt, `16 -> 9` coeffs/ch, `38.7%` property reduction).
    - Stage 2: Opacity pruning $\sigma(o_i) < \alpha_{\text{thresh}} = 0.005$ ($\Delta C_i \le 0.005 \approx 1.27$ sRGB quantization levels, $\Delta E_{ab} < 1.0$).
    - **Table I**: `L=0` (1 coeff/ch, 14 props, flat matte plastic), `L=1` (4, 23, diffuse dry), `L=2` (9, 38, optimal specular gloss for oily sauce/melted cheese), `L=3` (16, 62, excessive storage).
11. **Slide 11 — More Iterations Did Not Mean Better Reconstruction**:
    - Experiment 1 (Dish 1 to 300K, $\tau_{\text{densify}} = 6 \times 10^{-5}$):
    - **Table V**: `5K` (`33.66 dB, 0.953, 0.068, 255 MB, 84 it/s`), `7K` (`33.81, 0.955, 0.065, 255 MB, 84 it/s`), `30K` (`34.12, 0.956, 0.059, 591 MB, 35 it/s`), `65K` (`34.37, 0.958, 0.057, 452 MB, 20 it/s`), `295K` (`34.41, 0.957, 0.057, 244 MB, 35 it/s`), `300K` (`34.35, 0.957, 0.057, 244 MB, 37 it/s`).
    - Failure: Needle-like spike (hedgehog) artifacts despite high training metrics; LPIPS checkpoint at 28K prevents this.
12. **Slide 12 — Final Production Results Meet Defined Thresholds**:
    - **Table VI (Experiment 3, Iter 30K)**:
      - Dish 1 (Pasta): PSNR `34.34 dB`, SSIM `0.958`, LPIPS `0.059`, Raw `106.8 MB` -> WebAR SH-2 `65.4 MB` (`38.8%` reduction)
      - Dish 2 (Pizza): PSNR `32.84 dB`, SSIM `0.961`, LPIPS `0.056`, Raw `93.4 MB` -> WebAR SH-2 `57.2 MB` (`38.8%` reduction)
      - Dish 3 (Sandwich): PSNR `31.43 dB`, SSIM `0.924`, LPIPS `0.091`, Raw `130.1 MB` -> WebAR SH-2 `76.3 MB` (`41.4%` reduction)
      - Targets: PSNR `> 28.0`, SSIM `> 0.85`, LPIPS `< 0.100`, WebAR `< 80.0 MB`.
    - Also includes **Paper Fig. 2** visual renders across Exp.1, Exp.2, Exp.3 (SH-1), Exp.3 (SH-2).
13. **Slide 13 — Where Our Pipeline Sits Among Prior Approaches**:
    - **Table VIII**:
      - `Standard 3DGS [1]`: `24 GB`, `200–600 MB`, `~34.5 dB`, WebAR `No`, `Browser OOM crash`
      - `Compact3DGS [3]`: `24 GB`, `40–70 MB`, `~33.8 dB`, WebAR `Shader`, `Custom shader req.`
      - `LightGaussian [4]`: `16–24 GB`, `35–55 MB`, `~33.2 dB`, WebAR `Partial`, `High pruning cost`
      - `Ours (SH-2+Prune)`: `5.5 GB`, `57–76 MB`, `34.3 dB`, WebAR `Yes`, `Turntable bound`
    - Also **Table VII (Pipeline Evolution)**: Phase 1 (`7.2 dB`), GLOMAP V1 Half-Res (`21.0 dB, 6 hr`), Exp 1 (`34.4 dB, 53 MB, 3 hr`), Exp 2 (`34.3 dB, 17 MB, 6 min`), Exp 3 (`34.3 dB, 65 MB, 6 min`).
14. **Slide 14 — What Each Intervention Changes**:
    - **Table IX**: `uint8 Cache` (`12.1 GB -> OOM` vs `5.5 GB`), `Masked Loss` (`Void gradients -> ballooning` vs `Eliminates void artifacts`), `LPIPS Shield` (`Iter 30K spikes` vs `Perceptual optimum`), `Two-Stage Comp.` (`106.8 MB tab crash` vs `65.4 MB keeps gloss`).

### Act 4 — Failure Modes, Rigor & Closing (Slides 15–18)
15. **Slide 15 — Three Failure Modes Reveal Why the Pipeline Matters**:
    - `01 Dynamic-Camera VRAM Thrashing`: Walking camera (`~105,879` pts, `~0.17 it/s`, `~480 hr`) vs Turntable (`27,176` pts, up to `100 it/s`), `~588×` observed slowdown (`~600×` reported).
    - `02 Bounding Box Paradox`: Pruning background (`r_bb = 0.35`) without alpha masks yields maximal boundary gradient error (`PSNR 16.69 dB`, `LPIPS 0.707`).
    - `03 Hedgehog Overfitting`: Tangent noise shrinks $(s_1, s_2 \to 0)$, opacity $o_i \to \infty$, $\operatorname{eccentricity}(\Sigma_i) > 10^3$.
16. **Slide 16 — Strong Results, Precisely Interpreted**:
    - Left (`Supported by Reported Measurements`): `300/300` GLOMAP frames, `12.1 -> 5.5 GB` VRAM estimate, `57.2–76.3 MB` asset sizes, `~588×` throughput ratio, all targets passed.
    - Right (`Requires Caution / Further Validation`): More food categories/lighting, full end-to-end peak memory telemetry, true browser RAM on named mobile phones, analytical paging arithmetic check (`0.6875 s` vs printed `6.87 s`), held-out novel-view / checkpoint protocol details.
17. **Slide 17 — Limitations and Reproducibility**:
    - `01 Limited scope` (3 exemplars, turntable capture), `02 Validation` (novel-view split & checkpoint cadence), `03 Hardware` (single 8 GB GPU + need for mobile benchmarks) + 5-item Reproducibility Checklist (`Time`, `Memory`, `Format: .ply vs .ksplat`, `Slowdown`, `Checkpoint`).
18. **Slide 18 — Closing & Handoff**:
    - Interactive Augmented Menu System for In-Store Retail Experience — aligned metrics (`1 min` 360° video, `57.2–76.3 MB` final WebAR assets `< 80 MB`, `5.5 GB` peak VRAM, `~30,000` iterations in `< 6 min`), 6-step Pipeline Overview, `Thank You · Questions & Discussion`.
