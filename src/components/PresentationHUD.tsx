import React from 'react';
import { ChevronLeft, ChevronRight, Grid, HelpCircle, Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import { SLIDES, SlideMeta } from '../data/slides';
interface PresentationHUDProps {
  currentSlide: SlideMeta; currentIndex: number; isPlaying: boolean; elapsedSec: number; isFullscreen: boolean;
  onPrev: () => void; onNext: () => void; onTogglePlay: () => void; onReplay: () => void; onJump: (index: number) => void;
  onToggleOverview: () => void; onToggleShortcuts: () => void; onToggleFullscreen: () => void;
}
export const PresentationHUD: React.FC<PresentationHUDProps> = (p) => (
  <nav aria-label="Presentation navigation controls" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
    <div className="studio-dock pointer-events-auto flex max-w-full items-center gap-2 rounded-2xl px-2.5">
      <div className="flex min-w-0 items-center gap-2 px-2 font-mono text-[12.5px]">
        <span className="text-slate-500">ACT {p.currentSlide.act}</span>
        <span className="text-slate-900">{String(p.currentIndex + 1).padStart(2, '0')}<span className="text-slate-600"> / 18</span></span>
        <span className="hidden max-w-[135px] truncate font-sans text-slate-500 xl:block">{p.currentSlide.shortTitle}</span>
      </div>
      <span className="h-4 w-px bg-slate-50" />
      <div className="flex items-center gap-0.5">
        <button className="dock-button" aria-label={p.currentSlide.id===7?"Previous pipeline stage":"Previous slide"} title="Previous slide (←)" onClick={p.onPrev} disabled={p.currentIndex === 0}><ChevronLeft size={16} /></button>
        <button className="dock-button" aria-label={p.isPlaying ? 'Pause animation' : 'Play animation'} title="Play / Pause (K)" onClick={p.onTogglePlay}>{p.isPlaying ? <Pause size={14} /> : <Play size={14} />}</button>
        <button className="dock-button" aria-label={p.currentSlide.id===7?"Next pipeline stage":"Next slide"} title="Next slide (→ / Space)" onClick={p.onNext} disabled={p.currentIndex === 17}><ChevronRight size={16} /></button>
      </div>
      <span className="hidden px-2 font-mono text-[12.5px] tabular-nums text-slate-500 sm:block">{String(Math.floor(p.elapsedSec / 60)).padStart(2, '0')}:{String(Math.floor(p.elapsedSec % 60)).padStart(2, '0')}</span>
      <div className="hidden items-center gap-[5px] px-2 md:flex">
        {SLIDES.map((s, i) => <button key={s.id} aria-label={`Go to slide ${s.id}: ${s.shortTitle}`} aria-current={i === p.currentIndex ? 'step' : undefined} title={`${s.id} · ${s.shortTitle}`} onClick={() => p.onJump(i)} className={`h-[5px] rounded-full transition-all ${i === p.currentIndex ? 'w-4 bg-blue-400' : i < p.currentIndex ? 'w-[5px] bg-slate-500 hover:bg-slate-200' : 'w-[5px] bg-slate-700 hover:bg-slate-400'}`} />)}
      </div>
      <span className="h-4 w-px bg-slate-50" />
      <div className="flex items-center gap-0.5">
        <button className="dock-button" aria-label="Open 18-slide overview grid" title="Overview (G)" onClick={p.onToggleOverview}><Grid size={14} /></button>
        <button className="dock-button" aria-label="Reset camera" title="Reset camera (R)" onClick={p.onReplay}><RotateCcw size={14} /></button>
        <button className="dock-button hidden sm:flex" aria-label="Open keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={p.onToggleShortcuts}><HelpCircle size={14} /></button>
        <button className="dock-button" aria-label={p.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title="Fullscreen (F)" onClick={p.onToggleFullscreen}>{p.isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
      </div>
    </div>
  </nav>
);
