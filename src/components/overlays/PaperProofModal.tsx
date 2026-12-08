import { publicAsset } from '../../publicAsset';
import { MathTex } from '../MathTex';

const PROOF_EQUATIONS: Record<string,string> = {
  's5-eq1': String.raw`\Sigma_i=R_iS_iS_i^\top R_i^\top`,
  's5-eq2': String.raw`\Sigma'_i=JW\Sigma_iW^\top J^\top`,
  's6-eq3-6': String.raw`0.8\mathcal L_1+0.2(1-\mathrm{SSIM})`,
  's15-sec6bc': String.raw`\operatorname{ecc}(\Sigma_i)>10^3`,
};
import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, FileText, Sparkles, X } from 'lucide-react';
import { SlideMeta } from '../../data/slides';
import { getProofTargetsForSlide, ProofTargetSpec } from '../../data/paperProofTargets';

interface PaperProofModalProps {
  slide: SlideMeta;
  open: boolean;
  activeTargetIndex: number;
  evidenceSettled: boolean;
  webglFallback?: boolean;
  onSelectTargetIndex: (index: number) => void;
  onClose: () => void;
}

export const PaperProofModal: React.FC<PaperProofModalProps> = ({
  slide,
  open,
  activeTargetIndex,
  evidenceSettled,
  webglFallback = false,
  onSelectTargetIndex,
  onClose,
}) => {
  const [readerOpen, setReaderOpen] = useState(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const readerCloseBtnRef = useRef<HTMLButtonElement>(null);

  const targets: ProofTargetSpec[] = getProofTargetsForSlide(slide.id);
  const activeTarget = targets[activeTargetIndex] ?? targets[0] ?? null;

  // Capture focus trigger on open and restore it cleanly on close
  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setReaderOpen(webglFallback);
      const id = window.setTimeout(() => {
        if (webglFallback) {
          readerCloseBtnRef.current?.focus();
        } else {
          closeBtnRef.current?.focus();
        }
      }, 40);
      return () => window.clearTimeout(id);
    } else {
      setReaderOpen(false);
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev) {
        const id = window.setTimeout(() => {
          if (typeof prev.focus === 'function' && document.contains(prev)) {
            prev.focus();
          }
        }, 25);
        return () => window.clearTimeout(id);
      }
    }
  }, [open, webglFallback]);

  // Move focus when toggling accessible 2D reader
  useEffect(() => {
    if (!open) return;
    if (readerOpen) {
      window.setTimeout(() => readerCloseBtnRef.current?.focus(), 20);
    } else if (!webglFallback) {
      window.setTimeout(() => closeBtnRef.current?.focus(), 20);
    }
  }, [readerOpen, open, webglFallback]);

  if (!open || (!slide.paperProof && !activeTarget)) return null;

  const displayPage = activeTarget?.page ?? slide.paperProof?.page ?? 1;
  const displayLabel = activeTarget?.label ?? slide.paperProof?.label ?? 'PAPER PROOF';
  const displayCaption =
    activeTarget?.calloutDetail ?? slide.paperProof?.caption ?? '';

  return (
    <>
      {/* In-Canvas 3D Proof HUD Bar & Post-Sweep Callout (does NOT obscure center 3D paper proof!) */}
      {!webglFallback && !readerOpen && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={`3D Physical Paper Proof: ${displayLabel}`}
          className="pointer-events-auto fixed inset-0 z-[58] flex flex-col justify-between px-4 pb-16 pt-4 sm:px-8"
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            const outside = e.clientX < window.innerWidth*.12 || e.clientX > window.innerWidth*.88 || e.clientY > window.innerHeight*.82;
            if (outside) onClose();
          }}
        >
          {/* Top Compact Proof Bar */}
          <div className="pointer-events-auto mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-slate-900 shadow-studio backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 font-display text-base tracking-wider text-slate-900">
                {displayLabel}
              </span>
              <span className="font-mono text-[13.8px] text-blue-700/90">
                Page {displayPage} {activeTarget ? `· ${activeTarget.sectionRef}` : ''}
              </span>

              {targets.length > 1 && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-50 p-0.5">
                  {targets.map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={idx === activeTargetIndex}
                      data-proof-target={t.id}
                      onClick={() => onSelectTargetIndex(idx)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[13.8px] font-semibold transition ${
                        idx === activeTargetIndex
                          ? 'bg-emerald-500 text-slate-900 shadow'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {t.shortLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReaderOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[13.8px] font-medium text-slate-900 transition hover:bg-slate-50"
                title="Open accessible 2D page image & PDF link"
              >
                <BookOpen className="h-3.5 w-3.5 text-sky-700" />
                <span>2D Reader</span>
              </button>
              <a
                href={publicAsset('/Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[13.8px] font-medium text-blue-700 transition hover:bg-slate-50"
              >
                <span>PDF</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close paper proof (Escape)"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-mono text-[13.8px] font-bold text-slate-900 transition hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close (Esc)</span>
              </button>
            </div>
          </div>

          {/* Post-Sweep Quantitative Callout Card — revealed cleanly after marker sweep reaches target */}
          {activeTarget && (
            <div
              className={`pointer-events-auto ml-auto w-full max-w-sm rounded-2xl border border-emerald-400/80 bg-white p-3.5 text-slate-900 shadow-studio backdrop-blur-xl transition-all duration-500 ${
                evidenceSettled
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none translate-y-4 opacity-0'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[12.5px] font-bold uppercase tracking-wider text-emerald-700">
                  <Sparkles className="h-3 w-3" />
                  {activeTarget.calloutHeadline}
                </span>
                <span className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[12.5px] text-blue-700">
                  Page {activeTarget.page}
                </span>
              </div>
              <div className="proof-math mt-2 text-2xl leading-snug text-emerald-700">
                {PROOF_EQUATIONS[activeTarget.id] ? <MathTex tex={PROOF_EQUATIONS[activeTarget.id]} /> : activeTarget.calloutStat}
              </div>
              <p className="mt-1.5 text-[13.8px] leading-snug text-slate-600">
                {activeTarget.calloutDetail}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Accessible 2D Document Reader & WebGL-Disabled Proof Dialog */}
      {(readerOpen || webglFallback) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Accessible 2D Paper Reader — ${displayLabel}`}
          className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-xl"
          onClick={() => (webglFallback ? onClose() : setReaderOpen(false))}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-studio"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded bg-blue-500/15 px-2.5 py-0.5 font-display text-lg tracking-wider text-slate-900">
                  {displayLabel}
                </span>
                <span className="text-xs font-medium text-slate-600">
                  Page {displayPage} · {displayCaption}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {targets.length > 1 && (
                  <div className="flex items-center gap-1 rounded-lg bg-slate-50 p-0.5">
                    {targets.map((t, idx) => (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={idx === activeTargetIndex}
                      data-proof-target={t.id}
                      onClick={() => onSelectTargetIndex(idx)}
                        className={`rounded-md px-2 py-0.5 font-mono text-[13.8px] font-semibold transition ${
                          idx === activeTargetIndex
                            ? 'bg-white text-slate-900'
                            : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        {t.shortLabel}
                      </button>
                    ))}
                  </div>
                )}
                <a
                  href={publicAsset('/Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[13.8px] font-semibold text-slate-900 hover:bg-slate-50"
                >
                  <span>Open Full PDF</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                {!webglFallback && (
                  <button
                    type="button"
                    onClick={() => setReaderOpen(false)}
                    className="rounded-lg bg-blue-500/15 px-2.5 py-1 font-mono text-[13.8px] font-semibold text-slate-900 hover:bg-blue-700"
                  >
                    Back to 3D Proof
                  </button>
                )}
                <button
                  ref={readerCloseBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close paper reader"
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-50 p-4">
              <div className="mx-auto max-w-3xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-studio">
                <img
                  src={publicAsset(`/assets/paper/page_${displayPage}.png`)}
                  alt={`IEEE Research Paper Page ${displayPage}`}
                  className="w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const ProofButton: React.FC<{
  label: string;
  onClick: () => void;
}> = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-blue-500/15 px-3 py-1.5 font-display text-base tracking-wider text-slate-900 shadow-studio transition hover:bg-[#991B1B] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
  >
    <FileText className="h-3.5 w-3.5" />
    <span>{label}</span>
  </button>
);
