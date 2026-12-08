import { publicAsset } from '../../publicAsset';
import React from 'react';
import { SlideMeta } from '../../data/slides';
import { PresentationInteractiveState } from '../Scene3D';

interface FallbackProps {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
}

export const FallbackStage25D: React.FC<FallbackProps> = ({
  slide,
  beatTime,
  interactive,
}) => {
  const id = slide.id;
  const isLight = slide.theme === 'studio' || slide.theme === 'white';

  const badge = (
    <div
      className={`pointer-events-none fixed left-1/2 top-3 z-[12] -translate-x-1/2 rounded-full border px-3 py-0.5 font-mono text-[12.5px] font-semibold backdrop-blur-md ${
        isLight
          ? 'border-slate-900/20 bg-white/85 text-slate-700'
          : 'border-white/20 bg-slate-950/75 text-sky-700'
      }`}
    >
      2.5D VECTOR FALLBACK ACTIVE (WEBGL UNAVAILABLE)
    </div>
  );

  // Bookend 1 & 18: 2.5D Opposing Hardware + Hologram Dish
  if (id === 1 || id === 18) {
    return (
      <>
        {badge}
        <div className="pointer-events-none fixed inset-0 z-[10] flex items-center justify-between px-4 sm:px-10">
          <svg viewBox="0 0 260 150" className="w-40 drop-shadow-2xl sm:w-64">
            <defs>
              <linearGradient id="gpuGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1E2433" />
                <stop offset="100%" stopColor="#090D16" />
              </linearGradient>
            </defs>
            <rect x="10" y="25" width="230" height="95" rx="12" fill="url(#gpuGrad)" stroke="#38BDF8" strokeWidth="2" />
            <rect x="65" y="18" width="120" height="6" rx="3" fill="#38BDF8" />
            <circle cx="80" cy="72" r="32" fill="#0B0F1A" stroke="#475569" strokeWidth="3" />
            <circle cx="170" cy="72" r="32" fill="#0B0F1A" stroke="#475569" strokeWidth="3" />
            <circle cx="80" cy="72" r="8" fill="#38BDF8" />
            <circle cx="170" cy="72" r="8" fill="#38BDF8" />
            <rect x="45" y="120" width="110" height="10" rx="2" fill="#D9A441" />
          </svg>

          <svg viewBox="0 0 220 260" className="w-36 drop-shadow-2xl sm:w-56">
            <rect x="70" y="30" width="110" height="200" rx="16" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="3" />
            <rect x="80" y="42" width="90" height="176" rx="10" fill="#0F172A" />
            <polygon points="125,130 50,50 200,50" fill="#38BDF8" opacity="0.22" />
            <ellipse cx="125" cy="75" rx="52" ry="18" fill="#D98A3A" stroke="#F5D06B" strokeWidth="4" />
            <ellipse cx="125" cy="73" rx="40" ry="13" fill="#D43C24" />
            <circle cx="110" cy="71" r="6" fill="#B92B27" />
            <circle cx="138" cy="74" r="6" fill="#B92B27" />
            <circle cx="125" cy="68" r="4" fill="#2E8B47" />
          </svg>
        </div>
      </>
    );
  }

  // Slide 7: Paper Fig. 1 Pipeline Architecture preview
  if (id === 7) {
    return (
      <>
        {badge}
        <div className="pointer-events-none fixed inset-x-0 top-24 z-[10] flex justify-center px-6">
          <div className="max-w-4xl overflow-hidden rounded-xl border border-white/25 bg-white p-2 shadow-2xl">
            <img
              src={publicAsset('/assets/paper/fig1_pipeline.png')}
              alt="Paper Figure 1 Pipeline Architecture"
              className="max-h-[26vh] rounded object-contain"
            />
          </div>
        </div>
      </>
    );
  }

  // Slide 12: Paper Fig. 2 Production Renders preview
  if (id === 12) {
    return (
      <>
        {badge}
        <div className="pointer-events-none fixed inset-x-0 top-24 z-[10] flex justify-center px-6">
          <div className="max-w-3xl overflow-hidden rounded-xl border border-white/25 bg-white p-2 shadow-2xl">
            <img
              src={publicAsset('/assets/paper/fig2_renders.png')}
              alt="Paper Figure 2 WebAR Dish Renders"
              className="max-h-[28vh] rounded object-contain"
            />
          </div>
        </div>
      </>
    );
  }

  // Slide 13: Paper Proof Sheet Preview
  if (id === 13) {
    return (
      <>
        {badge}
        <div className="pointer-events-none fixed inset-y-0 left-8 z-[10] hidden items-center lg:flex">
          <div className="relative w-[340px] rotate-[-2deg] rounded-xl border-2 border-slate-300 bg-white p-2 shadow-2xl">
            <img src={publicAsset('/assets/paper/page_5.png')} alt="Paper page 5 proof" className="w-full rounded" />
            <div className="absolute inset-x-4 top-[44%] h-10 rounded bg-emerald-400/35 ring-2 ring-emerald-500" />
          </div>
        </div>
      </>
    );
  }

  // Slide 16: 2.5D Golden Balance Scale
  if (id === 16) {
    const rotDeg = interactive.scaleTilt * -35;
    return (
      <>
        {badge}
        <div className="pointer-events-none fixed inset-0 z-[10] flex items-center justify-center">
          <svg viewBox="0 0 360 280" className="h-72 w-80 drop-shadow-xl">
            <rect x="125" y="248" width="110" height="16" rx="6" fill="#C89B3C" />
            <rect x="174" y="42" width="12" height="208" fill="#D4AF37" />
            <polygon points="180,18 194,40 166,40" fill="#EAB308" />
            <g transform={`rotate(${rotDeg} 180 65)`}>
              <rect x="65" y="61" width="230" height="8" rx="4" fill="#D4AF37" />
              <line x1="75" y1="68" x2="55" y2="175" stroke="#E5C158" strokeWidth="2.5" />
              <line x1="75" y1="68" x2="95" y2="175" stroke="#E5C158" strokeWidth="2.5" />
              <ellipse cx="75" cy="180" rx="38" ry="10" fill="#C89B3C" />
              <circle cx="66" cy="170" r="7" fill="#10B981" />
              <circle cx="82" cy="170" r="7" fill="#10B981" />

              <line x1="285" y1="68" x2="265" y2="175" stroke="#E5C158" strokeWidth="2.5" />
              <line x1="285" y1="68" x2="305" y2="175" stroke="#E5C158" strokeWidth="2.5" />
              <ellipse cx="285" cy="180" rx="38" ry="10" fill="#C89B3C" />
              <circle cx="276" cy="170" r="7" fill="#F59E0B" />
              <circle cx="292" cy="170" r="7" fill="#F59E0B" />
            </g>
          </svg>
        </div>
      </>
    );
  }

  // Default Ambient 2.5D Gaussian Splat Constellation for all other slides if WebGL is off
  const points = Array.from({ length: 28 }, (_, i) => {
    const ang = (i / 28) * Math.PI * 2 + beatTime * 0.2;
    return {
      cx: 200 + Math.cos(ang) * (70 + (i % 4) * 28),
      cy: 140 + Math.sin(ang * 1.3) * (45 + (i % 3) * 22),
      r: 5 + (i % 4) * 3,
      color: i % 3 === 0 ? '#38BDF8' : i % 3 === 1 ? '#F59E0B' : '#34D399',
    };
  });

  return (
    <>
      {badge}
      <div className="pointer-events-none fixed inset-0 z-[10] flex items-center justify-center opacity-75">
        <svg viewBox="0 0 400 280" className="h-[60vh] w-[60vw]">
          {points.map((p, idx) => (
            <circle key={idx} cx={p.cx} cy={p.cy} r={p.r} fill={p.color} opacity="0.55" />
          ))}
        </svg>
      </div>
    </>
  );
};
