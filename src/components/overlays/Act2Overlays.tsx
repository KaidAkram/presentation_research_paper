import React from 'react';
import { SlideMeta } from '../../data/slides';
import { PresentationInteractiveState } from '../Scene3D';
import { MathTex } from '../MathTex';
import { PipelineSlideOverlay } from './PipelineSlideOverlay';
import { CaptureEvidencePanel } from './CaptureEvidencePanel';
import { TakeawayPill, TopBanner } from './SharedUI';

interface Act2Props {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
  setInteractive: React.Dispatch<React.SetStateAction<PresentationInteractiveState>>;
  onOpenProof: (targetIndex?: number) => void;
}

export const Act2Overlays: React.FC<Act2Props> = ({
  slide,
  interactive,
  setInteractive,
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

  if (slide.id === 7) return <PipelineSlideOverlay slide={slide} onOpenProof={onOpenProof} />;

  // SLIDE 8: Controlled Capture Simplifies Reconstruction + Table III
  return (
    <div className="relative flex h-full flex-col justify-between pb-[68px] pt-4">
      <TopBanner slide={slide} onOpenProof={onOpenProof} />

      <CaptureEvidencePanel />

      <TakeawayPill text={slide.takeaway} dark={false} />
    </div>
  );
};
