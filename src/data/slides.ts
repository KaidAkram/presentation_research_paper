export type SceneTheme = 'cobalt' | 'arena' | 'studio' | 'white';

export interface SlideMeta {
  id: number;
  act: 1 | 2 | 3 | 4;
  actLabel: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  takeaway: string;
  badge: string;
  theme: SceneTheme;
  bgHex: string;
  durationSec: number;
  paperProof?: {
    page: number;
    label: string;
    caption: string;
    highlightY?: string;
  };
}

export const PAPER_META = {
  fullTitle:
    'Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR',
  shortTitle: 'RESOURCE-AWARE 3D GAUSSIAN SPLATTING',
  subtitle: 'Photorealistic Food Menu Rendering on Mobile WebAR',
  authors: 'Akram KAID · Nouar Mohammed ELHAFNAOUI · Belkacem KHALDI',
  affiliation: 'ESI-SBA · Sidi Bel Abbès, Algeria (LaBRI-SBA Lab)',
  venue: 'ISNIB – International Symposium on Innovative Informatics of Biskra',
  repo: 'https://github.com/KaidAkram/WebAR-Menu-Pipeline',
};

export const SLIDES: SlideMeta[] = [
  {
    id: 1,
    act: 1,
    actLabel: 'Act 1',
    shortTitle: 'Opening shot',
    title: 'Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR',
    subtitle: 'Photorealistic Food Menu Rendering on Mobile WebAR',
    takeaway: 'From 24 GB research workstations to 8 GB consumer GPUs and sub-80 MB mobile WebAR.',
    badge: 'Title · ESI-SBA',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 7,
  },
  {
    id: 2,
    act: 1,
    actLabel: 'Act 1',
    shortTitle: 'Static to spatial',
    title: 'FROM STATIC MENUS TO SPATIAL FOOD EXPERIENCES',
    subtitle: 'A browser-accessible interaction with reconstructed dishes',
    takeaway: 'A convincing WebAR experience begins well before the mobile browser.',
    badge: 'Motivation',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 9,
  },
  {
    id: 3,
    act: 1,
    actLabel: 'Act 1',
    shortTitle: 'Resource constraints',
    title: 'PHOTOREALISM MEETS RESOURCE CONSTRAINTS',
    subtitle: 'Training feasibility and mobile delivery are coupled',
    takeaway: 'Can one integrated pipeline achieve all three objectives?',
    badge: 'Problem Arena',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 9,
  },
  {
    id: 4,
    act: 1,
    actLabel: 'Act 1',
    shortTitle: 'Gaussian primitive',
    title: 'WHY 3D GAUSSIAN SPLATTING?',
    subtitle: 'An explicit, differentiable scene representation',
    takeaway: 'Fast explicit splat rendering is attractive, but large numbers of trainable primitives have a memory cost.',
    badge: 'Representation',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 9,
  },
  {
    id: 5,
    act: 2,
    actLabel: 'Act 2',
    shortTitle: 'Math I · Projection',
    title: 'MATHEMATICS I — FROM 3D ELLIPSOIDS TO IMAGE-SPACE SPLATS',
    subtitle: 'Covariance parameterization and perspective projection',
    takeaway: 'Every 3D Gaussian becomes an elliptical footprint on the screen.',
    badge: 'Theory · Eq. 1–2',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 9,
    paperProof: {
      page: 2,
      label: 'PROOF · EQ. (1)–(2)',
      caption: 'Section III-A: Anisotropic 3D covariance and affine Jacobian screen-space projection.',
    },
  },
  {
    id: 6,
    act: 2,
    actLabel: 'Act 2',
    shortTitle: 'Math II · Rendering',
    title: 'MATHEMATICS II — HOW 3DGS RENDERS AND LEARNS',
    subtitle: 'View-dependent color, alpha blending and photometric supervision',
    takeaway: 'SH controls appearance · Blending forms pixels · Loss optimizes the scene.',
    badge: 'Theory · Eq. 3–6',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 2,
      label: 'PROOF · EQ. (3)–(6)',
      caption: 'Section III-B: Spherical harmonics expansion, 16×16 tile alpha-blending, and L1 + SSIM + LPIPS.',
    },
  },
  {
    id: 7,
    act: 2,
    actLabel: 'Act 2',
    shortTitle: 'Six pipeline stages',
    title: 'ONE PIPELINE, SIX TECHNICAL STAGES',
    subtitle: 'From real-world food capture to mobile WebAR deployment',
    takeaway: 'A coordinated workflow — not a stand-alone compression trick.',
    badge: 'Architecture',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 3,
      label: 'PROOF · FIG. 1',
      caption: 'Section IV: End-to-End 10-step Resource-Aware WebAR Menu Pipeline architecture.',
    },
  },
  {
    id: 8,
    act: 2,
    actLabel: 'Act 2',
    shortTitle: 'Turntable + GLOMAP',
    title: 'CONTROLLED CAPTURE SIMPLIFIES RECONSTRUCTION',
    subtitle: 'Turntable sampling and global SfM initialization',
    takeaway: 'All 300 frames registered for every dish; mean reprojection error < 0.60 px.',
    badge: 'Capture · Table III',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 9,
    paperProof: {
      page: 4,
      label: 'PROOF · TABLE III',
      caption: 'GLOMAP SfM quality: 300/300 registered frames and < 0.60 px reprojection error under 9 min.',
    },
  },
  {
    id: 9,
    act: 3,
    actLabel: 'Act 3',
    shortTitle: '8 GB GPU training',
    title: 'FEASIBLE TRAINING ON A CONSUMER 8 GB GPU',
    subtitle: 'Host uint8 caching · Masked supervision · Controlled optimization',
    takeaway: 'Memory usage reduced from 12.1 GB to 5.5 GB, making training feasible within an 8 GB GPU budget.',
    badge: 'VRAM · Table IV',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 4,
      label: 'PROOF · TABLE IV',
      caption: 'Benchmark configuration on NVIDIA RTX 3070 Ti (8 GB) with PCIe 4.0 host uint8 caching.',
    },
  },
  {
    id: 10,
    act: 3,
    actLabel: 'Act 3',
    shortTitle: 'Two-stage compression',
    title: 'TWO-STAGE COMPRESSION FOR WEBAR DELIVERY',
    subtitle: 'Reduce coefficients first; remove low-contribution splats second',
    takeaway: 'SH-2 offers a food-specific balance between directional appearance and storage efficiency.',
    badge: 'Compression · Table I',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 2,
      label: 'PROOF · TABLE I',
      caption: 'SH degree truncation (L=3 -> 2) saves 38.7% properties while preserving wet sauce/cheese specular gloss.',
    },
  },
  {
    id: 11,
    act: 3,
    actLabel: 'Act 3',
    shortTitle: 'Iterations vs artifacts',
    title: 'MORE ITERATIONS DID NOT MEAN BETTER RECONSTRUCTION',
    subtitle: 'Experiment 1 · Aggressive densification to 300,000 iterations',
    takeaway: 'Photometric scores plateau while aggressive densification produces the reported needle-like artifact failure.',
    badge: 'Exp 1 · Table V',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 4,
      label: 'PROOF · TABLE V',
      caption: 'Experiment 1 (Dish 1 to 300K): PSNR plateaus after 30K while needle spikes degrade visual fidelity.',
    },
  },
  {
    id: 12,
    act: 3,
    actLabel: 'Act 3',
    shortTitle: 'Production results',
    title: 'FINAL PRODUCTION RESULTS MEET THE DEFINED THRESHOLDS',
    subtitle: 'Fidelity, structure, perceptual similarity and compact output',
    takeaway: 'All three dishes meet our predefined numerical success thresholds.',
    badge: 'Results · Table VI',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 4,
      label: 'PROOF · TABLE VI & FIG. 2',
      caption: 'Production metrics (Dish 1–3) pass PSNR > 28 dB, SSIM > 0.85, LPIPS < 0.100, Size < 80 MB.',
    },
  },
  {
    id: 13,
    act: 3,
    actLabel: 'Act 3',
    shortTitle: 'Proof 3 · Baselines',
    title: 'WHERE OUR PIPELINE SITS AMONG PRIOR APPROACHES',
    subtitle: 'Joint training feasibility and portable asset delivery',
    takeaway: 'The contribution is a practical end-to-end workflow, not the smallest file among all published compressors.',
    badge: 'Baselines · Table VIII',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 5,
      label: 'PROOF 3 · TABLE VIII',
      caption: 'Direct comparison vs Standard 3DGS, Compact3DGS, and LightGaussian on VRAM, size, and WebAR.',
    },
  },
  {
    id: 14,
    act: 3,
    actLabel: 'Act 3',
    shortTitle: 'Systematic ablation',
    title: 'WHAT EACH INTERVENTION CHANGES',
    subtitle: "The paper's systematic ablation summary",
    takeaway: 'Memory, supervision, checkpointing and storage solve different bottlenecks.',
    badge: 'Ablation · Table IX',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
    paperProof: {
      page: 5,
      label: 'PROOF · TABLE IX',
      caption: 'Each intervention independently resolves OOM, void ballooning, spike overfitting, and browser crashes.',
    },
  },
  {
    id: 15,
    act: 4,
    actLabel: 'Act 4',
    shortTitle: 'Three failure modes',
    title: 'THREE FAILURE MODES REVEAL WHY THE PIPELINE MATTERS',
    subtitle: 'Memory · Supervision · Optimization',
    takeaway: 'Capture design, consistent supervision and controlled optimization prevent different classes of failure.',
    badge: 'Pathology · Sec. VI',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 11,
    paperProof: {
      page: 5,
      label: 'PROOF · SEC. VI',
      caption: 'Mathematical isolation of PCIe Thrashing (~588×), Bounding Box Paradox, and Hedgehog Overfitting.',
    },
  },
  {
    id: 16,
    act: 4,
    actLabel: 'Act 4',
    shortTitle: 'Scope & future work',
    title: 'SCOPE, LIMITATIONS & FUTURE WORK',
    subtitle: 'Validated results, boundary conditions, and the next research questions',
    takeaway: 'A controlled, resource-aware recipe with a clear path toward broader mobile deployment.',
    badge: 'Scientific Rigor',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
  },
  {
    id: 17,
    act: 4,
    actLabel: 'Act 4',
    shortTitle: 'Reproducibility & transfer',
    title: 'REPRODUCIBILITY VS. GENERALIZABILITY',
    subtitle: 'Separating deterministic pipeline reproducibility from cross-domain transfer',
    takeaway: 'Our contribution is a reproducible, tightly coupled systems recipe—not a hyperparameter-invariant black box.',
    badge: 'Reproducibility',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 10,
  },
  {
    id: 18,
    act: 4,
    actLabel: 'Act 4',
    shortTitle: 'Closing & handoff',
    title: 'Resource-Aware 3D Gaussian Splatting for Mobile WebAR',
    subtitle: 'Interactive Augmented Menu System for In-Store Retail Experience',
    takeaway: 'Thank You · Questions & Discussion · WebAR-Menu-Pipeline',
    badge: 'Summary · Q&A',
    theme: 'studio',
    bgHex: '#F8F7F4',
    durationSec: 9,
  },
];

// Ground-truth tables from paper & presentation

export const GLOMAP_TABLE = [
  { dish: 'Dish 1 (Pasta)', frames: '300 / 300', points: '27,176', errorPx: '0.541', time: '8 min 27 s' },
  { dish: 'Dish 2 (Pizza)', frames: '300 / 300', points: '23,323', errorPx: '0.580', time: '7 min 35 s' },
  { dish: 'Dish 3 (Sandwich)', frames: '300 / 300', points: '25,410', errorPx: '0.562', time: '8 min 45 s' },
];

export const HARDWARE_TABLE = [
  { component: 'Host GPU', spec: 'NVIDIA RTX 3070 Ti (8 GB GDDR6X, 256-bit)' },
  { component: 'Host CPU', spec: 'Intel Core i7-12700K / 32 GB DDR5 RAM' },
  { component: 'Host-GPU Bus', spec: 'PCIe Gen 4.0 ×16 (31.5 GB/s peak, ~12.8 GB/s swap)' },
  { component: 'Framework', spec: 'PyTorch 2.1.2 + CUDA 11.8 (Inria 3DGS Base)' },
  { component: 'SfM Engine', spec: 'GLOMAP (Global SfM)' },
  { component: 'WebAR Viewer', spec: 'PlayCanvas WebXR / SuperSplat Runtime' },
];

export const SH_TABLE = [
  { degree: 0, coeffs: 1, props: 14, effect: 'Flat matte, non-specular, plastic appearance', optimal: false },
  { degree: 1, coeffs: 4, props: 23, effect: 'Diffuse directional shading, dry look', optimal: false },
  { degree: 2, coeffs: 9, props: 38, effect: 'Optimal: specular gloss, oily sauce / melted cheese', optimal: true },
  { degree: 3, coeffs: 16, props: 62, effect: 'View-dependent specular sheen (excessive storage)', optimal: false },
];

export const EXP1_TABLE = [
  { iter: '5,000', psnr: 33.66, ssim: 0.953, lpips: 0.068, size: '255 MB', speed: '84 it/s' },
  { iter: '7,000', psnr: 33.81, ssim: 0.955, lpips: 0.065, size: '255 MB', speed: '84 it/s' },
  { iter: '30,000', psnr: 34.12, ssim: 0.956, lpips: 0.059, size: '591 MB', speed: '35 it/s' },
  { iter: '65,000', psnr: 34.37, ssim: 0.958, lpips: 0.057, size: '452 MB', speed: '20 it/s' },
  { iter: '295,000', psnr: 34.41, ssim: 0.957, lpips: 0.057, size: '244 MB', speed: '35 it/s' },
  { iter: '300,000', psnr: 34.35, ssim: 0.957, lpips: 0.057, size: '244 MB', speed: '37 it/s' },
];

export const PRODUCTION_TABLE = [
  { dish: 'Dish 1 (Pasta)', short: 'Pasta', psnr: 34.34, ssim: 0.958, lpips: 0.059, rawMb: 106.8, webarMb: 65.4, reduction: 38.8 },
  { dish: 'Dish 2 (Pizza)', short: 'Pizza', psnr: 32.84, ssim: 0.961, lpips: 0.056, rawMb: 93.4, webarMb: 57.2, reduction: 38.8 },
  { dish: 'Dish 3 (Sandwich)', short: 'Sandwich', psnr: 31.43, ssim: 0.924, lpips: 0.091, rawMb: 130.1, webarMb: 76.3, reduction: 41.4 },
];

export const BASELINE_TABLE = [
  { method: 'Standard 3DGS [1]', vram: '24 GB', size: '200–600 MB', psnr: '~34.5 dB', webar: 'No', limitation: 'Browser OOM crash', ours: false },
  { method: 'Compact3DGS [3]', vram: '24 GB', size: '40–70 MB', psnr: '~33.8 dB', webar: 'Shader', limitation: 'Custom shader req.', ours: false },
  { method: 'LightGaussian [4]', vram: '16–24 GB', size: '35–55 MB', psnr: '~33.2 dB', webar: 'Partial', limitation: 'High pruning cost', ours: false },
  { method: 'Ours (SH-2 + Prune)', vram: '5.5 GB', size: '57–76 MB', psnr: '31.4–34.3 dB', webar: 'Yes', limitation: 'Turntable bound', ours: true },
];

export const ABLATION_TABLE = [
  {
    id: 'uint8',
    intervention: 'uint8 Cache',
    without: 'VRAM 12.1 GB -> CUDA OOM',
    withFix: 'VRAM 5.5 GB (2.5 GB headroom)',
    detail: 'Stores training frames in host RAM as uint8 (4× memory reduction) with JIT GPU de-normalization.',
  },
  {
    id: 'mask',
    intervention: 'Masked Loss',
    without: 'Void gradients trigger ballooning',
    withFix: 'Eliminates void artifacts',
    detail: 'Pre-multiplies rendered & GT images by binary foreground mask A ∈ {0,1} so ∇_μ L ≈ 0 on void.',
  },
  {
    id: 'lpips',
    intervention: 'LPIPS Checkpointing',
    without: 'Iter 30K+ overfits noise (spikes)',
    withFix: 'Checkpoints perceptual optimum',
    detail: 'Selects best LPIPS checkpoint (~28K) and bypasses VGG-16 pooling when tile H,W < 32 px.',
  },
  {
    id: 'compress',
    intervention: 'Two-Stage Comp.',
    without: '106.8 MB triggers tab crash',
    withFix: 'Compresses to 65.4 MB (keeps gloss)',
    detail: 'Truncates SH 3 -> 2 (38.7% fewer props) + prunes splats with σ(o_i) < 0.005.',
  },
];

