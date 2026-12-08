import React from 'react';
import {
  Camera,
  CheckCircle2,
  Cpu,
  Filter,
  Globe,
  Layers,
  Lock,
  Minimize2,
  Play,
  Sparkles,
} from 'lucide-react';
import { GLOMAP_TABLE, SlideMeta } from '../../data/slides';
import { PresentationInteractiveState } from '../Scene3D';
import { MathTex } from '../MathTex';
import { TakeawayPill, TopBanner } from './SharedUI';

interface Act2Props {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
  setInteractive: React.Dispatch<React.SetStateAction<PresentationInteractiveState>>;
  pipelineStagePinned: boolean;
  onSelectPipelineStage: (stageIdx: number) => void;
  onTogglePipelineAuto: () => void;
  onOpenProof: (targetIndex?: number) => void;
}

export const Act2Overlays: React.FC<Act2Props> = ({
  slide,
  interactive,
  setInteractive,
  pipelineStagePinned,
  onSelectPipelineStage,
  onTogglePipelineAuto,
  onOpenProof,
}) => {
  // SLIDE 5: Mathematics I - 3D Ellipsoids to Image-Space Splats
  if (slide.id === 5) {
    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner
          slide={slide}
          onOpenProof={onOpenProof}
          secondaryProof={{ label: 'EQ. (2) PROJECTION', targetIndex: 1 }}
        />

        <div className="my-auto w-full max-w-[540px] space-y-2.5">
          {/* Card 1: 3D Covariance */}
          <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3.5 text-slate-900 shadow-studio backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="font-display text-xl tracking-wide text-slate-900">
                1. 3D COVARIANCE
              </span>
              <span className="rounded bg-slate-50 px-2 py-0.5 font-mono text-[12.5px] font-bold text-slate-500">
                EQ. (1)
              </span>
            </div>
            <div className="mt-1.5 rounded-xl bg-slate-50 px-3 py-2 text-center text-sm sm:text-base">
              <MathTex tex="\Sigma_i = R_i S_i S_i^\top R_i^\top" />
              <div className="mt-2"><MathTex tex="S_i = \operatorname{diag}(e^{s_{i,0}}, e^{s_{i,1}}, e^{s_{i,2}})" /></div>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-0.5 text-[13.8px] font-medium text-slate-600">
              <div>
                <MathTex tex="R_i" className="font-bold text-slate-900" /> : rotation from unit quaternion
              </div>
              <div>
                <MathTex tex="S_i" className="font-bold text-slate-900" /> : positive-axis scales
              </div>
              <div>
                <MathTex tex="\Sigma_i" className="font-bold text-slate-900" /> : 3D anisotropic covariance
              </div>
            </div>
          </div>

          {/* Card 2: Screen-Space Projection */}
          <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3.5 text-slate-900 shadow-studio backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="font-display text-xl tracking-wide text-slate-900">
                2. 2D PROJECTION
              </span>
              <span className="rounded bg-slate-50 px-2 py-0.5 font-mono text-[12.5px] font-bold text-slate-500">
                EQ. (2)
              </span>
            </div>
            <div className="mt-1.5 rounded-xl bg-slate-50 px-3 py-2 text-center text-sm sm:text-base">
              <MathTex tex="\Sigma'_i = J W \Sigma_i W^\top J^\top" />
            </div>
            <div className="mt-2 grid grid-cols-1 gap-0.5 text-[13.8px] font-medium text-slate-600">
              <div>
                <MathTex tex="W" className="font-bold text-slate-900" /> : camera / world-to-view linear transform
              </div>
              <div>
                <MathTex tex="J" className="font-bold text-slate-900" /> : affine projection Jacobian
              </div>
              <div>
                <MathTex tex="\Sigma'_i" className="font-bold text-slate-900" /> : projected 2D elliptical covariance
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="rounded-lg bg-white px-3 py-0.5 font-mono text-[12.5px] text-sky-700">
            3D ellipsoid → camera frustum → 2D elliptical footprint (live on right)
          </div>
          <TakeawayPill text={slide.takeaway} dark={false} />
        </div>
      </div>
    );
  }

  // SLIDE 6: Mathematics II - How 3DGS Renders and Learns
  if (slide.id === 6) {
    const blocks: Array<{
      step: 1 | 2 | 3;
      title: string;
      tex: string;
      caption: string;
    }> = [
      {
        step: 1,
        title: '01 — Spherical harmonics',
        tex: 'c_i(d) = \\sum_{\\ell=0}^{L} \\sum_{m=-\\ell}^{\\ell} f_{i,\\ell m}\\, Y_\\ell^m(d)',
        caption: 'Color varies with viewing direction d.',
      },
      {
        step: 2,
        title: '02 — Alpha compositing',
        tex: 'C(p) = \\sum_{i \\in \\mathcal{N}} c_i \\alpha_i(p) \\prod_{j < i} \\left(1 - \\alpha_j(p)\\right)',
        caption: 'Depth-ordered splats in 16×16 tiles combine to form each pixel.',
      },
      {
        step: 3,
        title: '03 — Training objective',
        tex: '\\mathcal{L} = 0.8\\,\\mathcal{L}_1(I, \\hat{I}) + 0.2\\,[1 - \\operatorname{SSIM}(I, \\hat{I})]',
        caption: 'The rendered image is compared with the ground-truth reference.',
      },
    ];

    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner slide={slide} onOpenProof={onOpenProof} />

        <div className="my-auto w-full max-w-[540px] space-y-2">
          {blocks.map((b) => {
            const active = interactive.mathStep === b.step;
            return (
              <button
                key={b.step}
                type="button"
                onClick={() =>
                  setInteractive((prev) => ({ ...prev, mathStep: b.step }))
                }
                className={`pointer-events-auto block w-full rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  active
                    ? 'border-[#2563EB] bg-white shadow-studio scale-[1.01]'
                    : 'border-slate-200 bg-white hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg tracking-wide text-slate-900">
                    {b.title}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[12.5px] font-bold ${
                      active
                        ? 'bg-[#2563EB] text-slate-900'
                        : 'bg-slate-50 text-slate-500'
                    }`}
                  >
                    {active ? 'ACTIVE IN 3D' : 'CLICK TO FOCUS'}
                  </span>
                </div>
                <div className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-center text-xs text-slate-900 sm:text-sm">
                  <MathTex tex={b.tex} />
                </div>
                <p className="mt-1 text-[13.8px] font-semibold text-slate-600">
                  {b.caption}
                </p>
                {b.step === 3 && <div className="mt-2 border-t border-slate-200 pt-2 text-[12.5px] text-slate-500">
                  <MathTex tex="\operatorname{LPIPS}(\hat I,I)=\sum_l \frac{1}{H_lW_l}\|\phi_l(\hat I)-\phi_l(I)\|_2^2" />
                  <span className="ml-2 font-mono text-[11.2px] text-slate-500">Eq. (6) · VGG tracking</span>
                </div>}
              </button>
            );
          })}
        </div>

        <TakeawayPill text={slide.takeaway} dark={false} />
      </div>
    );
  }

  // SLIDE 7: One Pipeline, Six Technical Stages (Upper 3D Track + Bottom-anchored Interactive Grid)
  if (slide.id === 7) {
    const stages = [
      {
        num: '01',
        title: 'ACQUISITION',
        detail: 'Video capture (360° motorized turntable, locked 4K MP4/MOV)',
        icon: Camera,
      },
      {
        num: '02',
        title: 'PREPROCESSING',
        detail: 'Blur detection (Laplacian-Sobel) · Exposure/Flow · U2-Net background removal -> 300 frames',
        icon: Filter,
      },
      {
        num: '03',
        title: 'GLOMAP (Global SfM)',
        detail: 'Global rotation averaging · Sparse point cloud (23k–27k pts) -> 3D initialization',
        icon: Sparkles,
      },
      {
        num: '04',
        title: '3DGS TRAINING',
        detail: 'Memory-aware PyTorch engine · uint8 host cache · Alpha-masked loss on 8 GB GPU',
        icon: Cpu,
      },
      {
        num: '05',
        title: 'COMPRESSION',
        detail: 'SH-3 -> SH-2 truncation (-38.7% props) + Opacity pruning (α < 0.005) -> Compressed PLY (SH-2)',
        icon: Minimize2,
      },
      {
        num: '06',
        title: 'WEB DEPLOYMENT',
        detail: 'PlayCanvas WebXR / SuperSplat · Mobile AR (< 80 MB)',
        icon: Globe,
      },
    ];

    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner
          slide={slide}
          onOpenProof={onOpenProof}
          secondaryProof={{ label: 'SEC. IV-B/C FILTERS', targetIndex: 1 }}
          rightSlot={
            <button
              type="button"
              onClick={onTogglePipelineAuto}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[13.8px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                pipelineStagePinned
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-50'
              }`}
              title="Toggle automatic stage highlight cycling"
            >
              {pipelineStagePinned ? (
                <>
                  <Lock className="h-3 w-3" />
                  <span>Pinned Stage {interactive.pipelineStage + 1} · Auto</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Auto-cycle Stages</span>
                </>
              )}
            </button>
          }
        />

        {/* Bottom-docked 6 stage cards keeping upper PipelineTrack3D unobscured */}
        <div className="mt-auto space-y-2">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stages.map((st, idx) => {
              const Icon = st.icon;
              const active = interactive.pipelineStage === idx;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => onSelectPipelineStage(idx)}
                  className={`pointer-events-auto flex flex-col justify-between rounded-xl border p-2.5 text-left backdrop-blur-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'border-sky-400 bg-white shadow-studio shadow-sky-500/20 scale-[1.01]'
                      : 'border-slate-200 bg-white hover:border-slate-200 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#2563EB] px-1.5 py-0.5 font-mono text-[13.8px] font-bold text-slate-900">
                        {st.num}
                      </span>
                      <span className="font-display text-lg tracking-wide text-slate-900">
                        {st.title}
                      </span>
                    </div>
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        active ? 'text-sky-700' : 'text-blue-700/70'
                      }`}
                    />
                  </div>
                  <p className="mt-1 text-[13.8px] leading-snug text-slate-600/85">
                    {st.detail}
                  </p>
                </button>
              );
            })}
          </div>

          <TakeawayPill text={slide.takeaway} />
        </div>
      </div>
    );
  }

  // SLIDE 8: Controlled Capture Simplifies Reconstruction + Table III
  const steps = [
    'Video capture',
    'Frame extraction',
    'Quality filtering',
    'Background removal',
    'Dataset creation',
    'GLOMAP SfM',
  ];

  return (
    <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
      <TopBanner slide={slide} onOpenProof={onOpenProof} />

      <div className="my-auto ml-auto w-full max-w-[595px] space-y-2.5">
        <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3.5 shadow-studio backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-lg tracking-wide text-slate-900">
              AUTOMATED 300-FRAME CURATION SUITE
            </span>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[12.5px] font-bold text-emerald-800">
              100% REGISTRATION
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {steps.map((s, idx) => (
              <div
                key={s}
                className="flex flex-col items-center rounded-lg border border-slate-200 bg-slate-50 px-1 py-1.5 text-center"
              >
                <span className="font-mono text-[12.5px] font-bold text-blue-700">
                  0{idx + 1}
                </span>
                <span className="mt-0.5 text-[12.5px] font-semibold leading-tight text-slate-900">
                  {s}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-studio">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-1.5">
            <div>
              <span className="font-mono text-[12.5px] font-bold uppercase tracking-wider text-slate-500">
                Table III · Paper Verified
              </span>
              <h3 className="font-display text-lg tracking-wide text-slate-900">
                GLOMAP SfM QUALITY FOR TURNTABLE CAPTURES
              </h3>
            </div>
            <Layers className="h-4 w-4 text-blue-700" />
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-mono text-[12.5px] uppercase text-slate-500">
                <th className="px-3.5 py-1.5">Dish</th>
                <th className="px-2.5 py-1.5">Reg. Frames</th>
                <th className="px-2.5 py-1.5">3D Points</th>
                <th className="px-2.5 py-1.5">Reproj. Error (px)</th>
                <th className="px-3.5 py-1.5">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[13.8px]">
              {GLOMAP_TABLE.map((row) => (
                <tr key={row.dish} className="hover:bg-blue-500/10">
                  <td className="px-3.5 py-1.5 font-sans font-semibold text-slate-900">
                    {row.dish}
                  </td>
                  <td className="px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      {row.frames}
                    </span>
                  </td>
                  <td className="px-2.5 py-1.5 text-slate-900">{row.points}</td>
                  <td className="px-2.5 py-1.5 font-semibold text-blue-700">
                    {row.errorPx}
                  </td>
                  <td className="px-3.5 py-1.5 text-slate-600">{row.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TakeawayPill text={slide.takeaway} dark={false} />
    </div>
  );
};
