/**
 * Exact normalized PDF evidence coordinates ([u0, v0, u1, v1], top-left origin) verified directly
 * against 220 DPI US Letter paper pages (612 x 792 pt -> aspect 0.772727) and the deterministic
 * paper_curl_z(u, v) surface parameterization shared with tools/build_paper_assets.py.
 */

export const PAPER_PAGE_W = 2.60;
export const PAPER_PAGE_H = 2.60 * (792.0 / 612.0); // 3.364705882352941
export const PAPER_SHEET_THICKNESS = 0.007;
export const PAPER_FRONT_Z_OFFSET = PAPER_SHEET_THICKNESS * 0.5; // +0.0035

/** Deterministic archival leaf curl matching tools/build_paper_assets.py::paper_curl_z. */
export function paperCurlZ(u: number, v: number, curlScale = 1.0): number {
  const ru = Math.max(0.0, (u - 0.72) / 0.28);
  const rv = Math.max(0.0, (v - 0.35) / 0.65);
  const cornerLift = 0.055 * Math.pow(ru, 2.1) * (0.28 + 0.72 * Math.pow(rv, 1.35));
  const midBow = 0.012 * Math.sin(u * Math.PI);
  return curlScale * (cornerLift + midBow);
}

/** Converts top-left PDF normalized (u, v) in [0..1] to curled local paper mesh space. */
export function paperUvToLocal(
  u: number,
  v: number,
  normalLift = 0.004
): [number, number, number] {
  const x = (u - 0.5) * PAPER_PAGE_W;
  const y = (0.5 - v) * PAPER_PAGE_H;
  const z = paperCurlZ(u, v) + PAPER_FRONT_Z_OFFSET + normalLift;
  return [x, y, z];
}

export type NormalizedUvRect = [number, number, number, number]; // [u0, v0, u1, v1]

export interface ProofTargetSpec {
  id: string;
  slideId: number;
  page: number;
  shortLabel: string;
  label: string;
  sectionRef: string;
  /** Primary zoom framing box used by the proof camera */
  focusRect: NormalizedUvRect;
  /** One or more highlighter strips attached smoothly to the curved paper surface */
  highlightRects: NormalizedUvRect[];
  /** Point outside reading text where the articulated hand index_tip lands */
  pointerTargetUv: [number, number];
  /** Angle (radians) tilting hand toward pointerTargetUv while keeping wrist outside text */
  pointerRollRad: number;
  /** Highlighter sweep duration in seconds */
  sweepDurationSec: number;
  /** Headline stat & takeaway revealed after evidence becomes legible */
  calloutHeadline: string;
  calloutStat: string;
  calloutDetail: string;
}

export const PAPER_PROOF_TARGETS: Record<number, ProofTargetSpec[]> = {
  5: [
    {
      id: 's5-eq1',
      slideId: 5,
      page: 2,
      shortLabel: 'Eq. (1) Covariance',
      label: 'PROOF · EQ. (1) — 3D COVARIANCE',
      sectionRef: 'Section III-A · Page 2',
      focusRect: [0.068, 0.760, 0.502, 0.922],
      highlightRects: [[0.082, 0.854, 0.486, 0.892]],
      pointerTargetUv: [0.072, 0.872],
      pointerRollRad: -0.92,
      sweepDurationSec: 0.7,
      calloutHeadline: 'POSITIVE SEMI-DEFINITE GUARANTEE',
      calloutStat: 'Σ = R S Sᵀ Rᵀ',
      calloutDetail: 'Unit quaternion R_i + exponential axes S_i ensure valid 3D ellipsoids throughout optimization.',
    },
    {
      id: 's5-eq2',
      slideId: 5,
      page: 2,
      shortLabel: 'Eq. (2) Projection',
      label: 'PROOF · EQ. (2) — SCREEN PROJECTION',
      sectionRef: 'Section III-A · Page 2',
      focusRect: [0.498, 0.240, 0.938, 0.365],
      highlightRects: [[0.510, 0.275, 0.925, 0.315]],
      pointerTargetUv: [0.932, 0.296],
      pointerRollRad: 0.92,
      sweepDurationSec: 0.7,
      calloutHeadline: 'EWA JACOBIAN SPLATTING',
      calloutStat: "Σ' = J W Σ Wᵀ Jᵀ",
      calloutDetail: 'First-order perspective linearization projects every 3D Gaussian into a closed-form 2D ellipse.',
    },
  ],
  6: [
    {
      id: 's6-eq3-6',
      slideId: 6,
      page: 2,
      shortLabel: 'Eq. (3)–(6)',
      label: 'PROOF · EQ. (3)–(6) — RENDER & LOSS',
      sectionRef: 'Section III-A/B · Page 2',
      focusRect: [0.496, 0.340, 0.940, 0.805],
      highlightRects: [
        [0.510, 0.366, 0.925, 0.416],
        [0.510, 0.570, 0.925, 0.620],
        [0.510, 0.678, 0.925, 0.778],
      ],
      pointerTargetUv: [0.932, 0.595],
      pointerRollRad: 0.92,
      sweepDurationSec: 0.8,
      calloutHeadline: 'TILED ALPHA BLENDING + LPIPS',
      calloutStat: '0.8 L1 + 0.2 (1−SSIM)',
      calloutDetail: '16×16 tile sorting pairs view-dependent SH color with LPIPS checkpoint tracking.',
    },
  ],
  7: [
    {
      id: 's7-fig1',
      slideId: 7,
      page: 3,
      shortLabel: 'Fig. 1 Architecture',
      label: 'PROOF · FIG. 1 — END-TO-END PIPELINE',
      sectionRef: 'Section IV · Page 3',
      focusRect: [0.064, 0.070, 0.938, 0.525],
      highlightRects: [[0.078, 0.098, 0.922, 0.468]],
      pointerTargetUv: [0.068, 0.285],
      pointerRollRad: -0.88,
      sweepDurationSec: 0.85,
      calloutHeadline: '10-STEP INTEGRATED ARCHITECTURE',
      calloutStat: '4K Video -> Sub-80 MB',
      calloutDetail: 'Unifies turntable capture, U2-Net masking, GLOMAP SfM, 8 GB training, SH-2 pruning, and WebAR.',
    },
    {
      id: 's7-sec4b',
      slideId: 7,
      page: 3,
      shortLabel: 'Sec. IV-B/C Filters',
      label: 'PROOF · SEC. IV-B/C — PREPROCESSING & SFM',
      sectionRef: 'Section IV-B/C · Page 3',
      focusRect: [0.068, 0.518, 0.936, 0.922],
      highlightRects: [
        [0.078, 0.720, 0.490, 0.912],
        [0.510, 0.528, 0.925, 0.912],
      ],
      pointerTargetUv: [0.068, 0.815],
      pointerRollRad: -0.92,
      sweepDurationSec: 0.8,
      calloutHeadline: '7-STAGE FRAME CURATION + GLOMAP',
      calloutStat: '300 Balanced Frames',
      calloutDetail: 'Laplacian-Sobel blur filter (<150), optical-flow deduplication, and CLAHE prepare clean inputs.',
    },
  ],
  8: [
    {
      id: 's8-table3',
      slideId: 8,
      page: 4,
      shortLabel: 'Table III',
      label: 'PROOF · TABLE III — GLOMAP SFM QUALITY',
      sectionRef: 'Section IV-C · Page 4',
      focusRect: [0.070, 0.052, 0.498, 0.175],
      highlightRects: [[0.092, 0.098, 0.480, 0.156]],
      pointerTargetUv: [0.082, 0.130],
      pointerRollRad: -0.94,
      sweepDurationSec: 0.7,
      calloutHeadline: '100% REGISTRATION ACROSS ALL DISHES',
      calloutStat: '300/300 · <0.58 px',
      calloutDetail: '23,323–27,176 sparse initial points solved in 7m35s–8m45s with sub-pixel precision.',
    },
  ],
  9: [
    {
      id: 's9-table4',
      slideId: 9,
      page: 4,
      shortLabel: 'Table IV & uint8',
      label: 'PROOF · TABLE IV — 8 GB HARDWARE & UINT8 CACHE',
      sectionRef: 'Section IV-D · Page 4',
      focusRect: [0.065, 0.152, 0.504, 0.496],
      highlightRects: [
        [0.078, 0.194, 0.494, 0.292],
        [0.082, 0.378, 0.492, 0.480],
      ],
      pointerTargetUv: [0.072, 0.245],
      pointerRollRad: -0.92,
      sweepDurationSec: 0.75,
      calloutHeadline: 'CONSUMER RTX 3070 TI FEASIBILITY',
      calloutStat: '12.1 GB -> 5.5 GB',
      calloutDetail: 'Host RAM uint8 storage cuts baseline frame buffer 4× with JIT GPU de-normalization.',
    },
  ],
  10: [
    {
      id: 's10-table1',
      slideId: 10,
      page: 2,
      shortLabel: 'Table I SH Degrees',
      label: 'PROOF · TABLE I — SPHERICAL HARMONICS ABLATION',
      sectionRef: 'Section II / IV-E · Page 2',
      focusRect: [0.494, 0.054, 0.970, 0.184],
      highlightRects: [
        [0.508, 0.098, 0.958, 0.164],
        [0.508, 0.138, 0.958, 0.151],
      ],
      pointerTargetUv: [0.958, 0.144],
      pointerRollRad: 0.92,
      sweepDurationSec: 0.7,
      calloutHeadline: 'SH-2 PRESERVES FOOD SPECULAR GLOSS',
      calloutStat: '62 -> 38 props (-38.7%)',
      calloutDetail: 'Truncating SH from L=3 to L=2 preserves oily sauce sheen while shrinking per-point size.',
    },
  ],
  11: [
    {
      id: 's11-table5',
      slideId: 11,
      page: 4,
      shortLabel: 'Table V Progression',
      label: 'PROOF · TABLE V — EXPERIMENT 1 (300K PLATEAU)',
      sectionRef: 'Section V-A · Page 4',
      focusRect: [0.512, 0.054, 0.928, 0.205],
      highlightRects: [[0.544, 0.098, 0.894, 0.188]],
      pointerTargetUv: [0.916, 0.146],
      pointerRollRad: 0.92,
      sweepDurationSec: 0.7,
      calloutHeadline: 'METRIC PLATEAU VS GEOMETRIC NEEDLES',
      calloutStat: '34.12 -> 34.35 dB',
      calloutDetail: '270,000 extra steps gain +0.23 dB while cutting speed to 20–37 it/s and growing hedgehog spikes.',
    },
  ],
  12: [
    {
      id: 's12-table6',
      slideId: 12,
      page: 4,
      shortLabel: 'Page 4 · Table VI',
      label: 'PROOF · TABLE VI (PAGE 4) — PRODUCTION METRICS',
      sectionRef: 'Section V-A · Page 4',
      focusRect: [0.494, 0.184, 0.962, 0.320],
      highlightRects: [[0.512, 0.220, 0.948, 0.304]],
      pointerTargetUv: [0.954, 0.262],
      pointerRollRad: 0.92,
      sweepDurationSec: 0.7,
      calloutHeadline: 'ALL THREE DISHES PASS PRODUCTION TARGETS',
      calloutStat: '57.2–76.3 MB · <80 MB',
      calloutDetail: 'PSNR 31.43–34.34 dB, SSIM 0.924–0.961, LPIPS 0.056–0.091 across Pasta, Pizza, Sandwich.',
    },
    {
      id: 's12-fig2',
      slideId: 12,
      page: 5,
      shortLabel: 'Page 5 · Fig. 2',
      label: 'PROOF · FIG. 2 (PAGE 5) — WEBAR VISUAL RENDERS',
      sectionRef: 'Section V-A · Page 5',
      focusRect: [0.068, 0.048, 0.932, 0.292],
      highlightRects: [[0.192, 0.058, 0.810, 0.252]],
      pointerTargetUv: [0.178, 0.165],
      pointerRollRad: -0.88,
      sweepDurationSec: 0.8,
      calloutHeadline: 'EXPERIMENT 1 -> 2 -> 3 VISUAL PROGRESSION',
      calloutStat: 'Fig. 2 · Exp. 3 SH-2',
      calloutDetail: 'Paper renders confirm 300K spikes (Exp 1), matte SH-1 vs specular SH-2 gloss (Exp 3).',
    },
  ],
  13: [
    {
      id: 's13-table8',
      slideId: 13,
      page: 5,
      shortLabel: 'Table VIII Baselines',
      label: 'PROOF 3 · TABLE VIII — PUBLISHED BASELINES',
      sectionRef: 'Section V-B · Page 5',
      focusRect: [0.076, 0.409, 0.495, 0.536],
      highlightRects: [
        [0.080, 0.445, 0.491, 0.530],
        [0.080, 0.514, 0.491, 0.530],
      ],
      pointerTargetUv: [0.072, 0.522],
      pointerRollRad: -0.96,
      sweepDurationSec: 0.75,
      calloutHeadline: 'PRACTICAL 8 GB TRAINING + STOCK PLY',
      calloutStat: '5.5 GB · No Custom Shader',
      calloutDetail: 'Compact3DGS & LightGaussian produce smaller files (35–70 MB) but require 16–24 GB VRAM.',
    },
    {
      id: 's13-table7',
      slideId: 13,
      page: 5,
      shortLabel: 'Table VII Evolution',
      label: 'PROOF · TABLE VII — PIPELINE EVOLUTION',
      sectionRef: 'Section V-A · Page 5',
      focusRect: [0.076, 0.290, 0.500, 0.402],
      highlightRects: [[0.080, 0.324, 0.500, 0.398]],
      pointerTargetUv: [0.072, 0.365],
      pointerRollRad: -0.94,
      sweepDurationSec: 0.7,
      calloutHeadline: 'DISH 1 ARCHITECTURE EVOLUTION',
      calloutStat: '7.2 -> 34.3 dB',
      calloutDetail: 'Tracks progression from initial tracking failure to photorealistic 6 min Exp 3 SH-2 output.',
    },
  ],
  14: [
    {
      id: 's14-table9',
      slideId: 14,
      page: 5,
      shortLabel: 'Table IX Ablation',
      label: 'PROOF · TABLE IX — SYSTEMATIC ABLATION',
      sectionRef: 'Section V-B · Page 5',
      focusRect: [0.492, 0.285, 0.935, 0.428],
      highlightRects: [[0.505, 0.324, 0.922, 0.415]],
      pointerTargetUv: [0.932, 0.370],
      pointerRollRad: 0.92,
      sweepDurationSec: 0.75,
      calloutHeadline: 'ORTHOGONAL BOTTLENECK ISOLATION',
      calloutStat: '4 Independent Fixes',
      calloutDetail: 'uint8 cache fixes OOM, masks prevent ballooning, LPIPS stops spikes, SH-2 fits WebAR.',
    },
  ],
  15: [
    {
      id: 's15-sec6bc',
      slideId: 15,
      page: 5,
      shortLabel: 'Sec. VI-B/C & Eq. (8)',
      label: 'PROOF · SEC. VI-B/C — PARADOX & HEDGEHOG EQ. (8)',
      sectionRef: 'Section VI · Page 5',
      focusRect: [0.494, 0.618, 0.936, 0.878],
      highlightRects: [
        [0.508, 0.816, 0.922, 0.858],
        [0.508, 0.415, 0.922, 0.505],
      ],
      pointerTargetUv: [0.932, 0.836],
      pointerRollRad: 0.92,
      sweepDurationSec: 0.75,
      calloutHeadline: 'EXTREME ECCENTRICITY SPIKES',
      calloutStat: 'eccentricity(Σ) > 10³',
      calloutDetail: 'Tangent scales shrink toward zero relative to normal axis, producing brittle spikes at high PSNR.',
    },
    {
      id: 's15-sec6a',
      slideId: 15,
      page: 5,
      shortLabel: 'Sec. VI-A Thrashing',
      label: 'PROOF · SEC. VI-A — PCIE THRASHING (~588×)',
      sectionRef: 'Section VI-A · Page 5',
      focusRect: [0.068, 0.585, 0.505, 0.765],
      highlightRects: [[0.080, 0.605, 0.496, 0.742]],
      pointerTargetUv: [0.072, 0.680],
      pointerRollRad: -0.92,
      sweepDurationSec: 0.75,
      calloutHeadline: 'UNIFIED MEMORY THRASHING COLLAPSE',
      calloutStat: '100 -> 0.17 it/s (~588×)',
      calloutDetail: '105,879 walking-camera points exceed the practical GPU-resident working set and trigger repeated PCIe transfers.',
    },
  ],
};

export function getProofTargetsForSlide(slideId: number): ProofTargetSpec[] {
  return PAPER_PROOF_TARGETS[slideId] ?? [];
}
