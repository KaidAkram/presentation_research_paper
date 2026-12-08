import React from 'react';
import { FileText, Target } from 'lucide-react';
import { SlideMeta } from '../../data/slides';
import { ProofButton } from './PaperProofModal';

export const TopBanner: React.FC<{
  slide: SlideMeta;
  onOpenProof?: (targetIndex?: number) => void;
  secondaryProof?: { label: string; targetIndex: number };
  rightSlot?: React.ReactNode;
}> = ({ slide, onOpenProof, secondaryProof, rightSlot }) => {
  const isLight = slide.theme === 'studio' || slide.theme === 'white';
  return (
    <div className="flex flex-wrap items-start justify-between gap-2.5">
      <div className="min-w-0 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded px-2 py-0.5 font-mono text-[12.5px] font-bold uppercase tracking-widest ${
              isLight
                ? 'border border-blue-200 bg-blue-50 text-blue-700'
                : 'border border-slate-200 bg-slate-50 text-blue-700'
            }`}
          >
            {slide.actLabel} · {String(slide.id).padStart(2, '0')}/18
          </span>
          <span
            className={`font-mono text-[13.8px] font-medium ${
              isLight ? 'text-slate-500' : 'text-blue-700/80'
            }`}
          >
            {slide.subtitle}
          </span>
        </div>
        <h1
          className={`mt-1 font-display text-2xl leading-none tracking-wide sm:text-3xl lg:text-[47.5px] ${
            isLight ? 'text-slate-900' : 'text-slate-900'
          }`}
        >
          {slide.title}
        </h1>
      </div>

      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        {rightSlot}
        {slide.paperProof && onOpenProof && (
          <ProofButton
            label={slide.paperProof.label}
            onClick={() => onOpenProof(0)}
          />
        )}
        {secondaryProof && onOpenProof && (
          <button
            type="button"
            onClick={() => onOpenProof(secondaryProof.targetIndex)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-display text-base tracking-wider text-slate-900 shadow-studio transition hover:bg-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <FileText className="h-3.5 w-3.5 text-sky-700" />
            <span>{secondaryProof.label}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const TakeawayPill: React.FC<{
  text: string;
  dark?: boolean;
}> = ({ text, dark = true }) => (
  <div className="flex justify-center">
    <div
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[13.8px] font-medium shadow-studio backdrop-blur-xl ${
        dark
          ? 'border border-slate-200 bg-white text-slate-900'
          : 'border border-slate-200 bg-white text-slate-900'
      }`}
    >
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-slate-900">
        <Target className="h-2.5 w-2.5" />
      </span>
      <span>{text}</span>
    </div>
  </div>
);

export const DarkPillBanner: React.FC<{
  text: string;
  accent?: string;
}> = ({ text, accent }) => (
  <div className="flex justify-center">
    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-1 font-display text-lg tracking-wider text-slate-900 shadow-studio sm:text-xl">
      <span>{text}</span>
      {accent && <span className="text-blue-700">{accent}</span>}
    </div>
  </div>
);
