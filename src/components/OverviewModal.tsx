import React, { useEffect, useRef } from 'react';
import { X, Keyboard } from 'lucide-react';
import { SLIDES, PAPER_META } from '../data/slides';

interface OverviewModalProps {
  mode: 'overview' | 'shortcuts' | null;
  currentIndex: number;
  onClose: () => void;
  onJump: (idx: number) => void;
}

export const OverviewModal: React.FC<OverviewModalProps> = ({
  mode,
  currentIndex,
  onClose,
  onJump,
}) => {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (mode) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      const id = window.setTimeout(() => closeBtnRef.current?.focus(), 30);
      return () => window.clearTimeout(id);
    } else {
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        prev.focus();
      }
      previousFocusRef.current = null;
    }
  }, [mode]);

  if (!mode) return null;

  if (mode === 'shortcuts') {
    const shortcuts = [
      ['Right Arrow / PageDown / D', 'Next slide / pipeline stage'],
      ['Left Arrow / PageUp / A', 'Previous slide / pipeline stage'],
      ['Space / Right Arrow', 'Advance; press again to skip the pipeline exit'],
      ['K', 'Pause / Play beat choreography'],
      ['P', 'Toggle paper proof zoom'],
      ['R', 'Reset camera'],
      ['G / O', 'Open / close 18-slide overview grid'],
      ['1 – 4', 'Jump to Act 1, Act 2, Act 3, or Act 4'],
      ['F', 'Toggle fullscreen presentation'],
      ['Click a 3D model', 'Open model viewer: rotate, zoom, reset, Escape to close'],
      ['Drag on 3D Canvas', 'Subtle camera orbit; full orbit in the model viewer'],
      ['Esc', 'Close proof view / modals'],
    ];
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Presentation Keyboard Shortcuts"
        className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-xl"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-studio"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Keyboard className="h-5 w-5 text-blue-700" />
              <h2 className="font-display text-2xl tracking-wider">
                PRESENTATION CONTROLS
              </h2>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close keyboard shortcuts"
              className="rounded-lg p-1.5 text-slate-900 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-2">
            {shortcuts.map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <span className="text-slate-900">{desc}</span>
                <kbd className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[13.8px] font-semibold text-blue-700">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const acts = [1, 2, 3, 4] as const;
  const actTitles: Record<1 | 2 | 3 | 4, string> = {
    1: 'Act 1 · Vision, Constraints & Representation',
    2: 'Act 2 · Mathematical Mechanics & Capture Pipeline',
    3: 'Act 3 · Memory Engineering, Compression & Evaluation',
    4: 'Act 4 · Failure Modes, Scientific Rigor & Closing',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="18-Slide Storyboard Overview"
      className="fixed inset-0 z-[70] flex flex-col bg-white p-6 text-slate-900 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        className="mx-auto flex h-full w-full max-w-6xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="font-display text-3xl tracking-wider text-slate-900">
              STORYBOARD NAVIGATOR · 18 SCENES
            </div>
            <p className="text-xs text-slate-900">{PAPER_META.fullTitle}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close slide overview"
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-900 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto pr-2">
          {acts.map((act) => (
            <div key={act}>
              <div className="mb-2.5 flex items-center gap-2">
                <span className="rounded bg-[#2563EB] px-2 py-0.5 font-mono text-[13.8px] font-bold uppercase tracking-wider">
                  Act {act}
                </span>
                <h3 className="text-sm font-semibold text-slate-900">
                  {actTitles[act]}
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {SLIDES.map((s, idx) => {
                  if (s.act !== act) return null;
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onJump(idx);
                        onClose();
                      }}
                      className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                        active
                          ? 'border-blue-400 bg-[#2563EB]/35 shadow-studio shadow-blue-500/20'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[13.8px] font-bold text-blue-700">
                          {String(s.id).padStart(2, '0')}/18
                        </span>
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-slate-200"
                          style={{ backgroundColor: s.bgHex }}
                        />
                      </div>
                      <div className="mt-2 font-display text-lg leading-tight tracking-wide text-slate-900 group-hover:text-blue-700">
                        {s.shortTitle}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[13.8px] text-slate-900">
                        {s.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
