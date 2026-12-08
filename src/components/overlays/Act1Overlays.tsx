import React from 'react';
import {
  ArrowRight,
  Box,
  Cpu,
  Eye,
  Layers,
  MapPin,
  RotateCcw,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { PAPER_META, SlideMeta } from '../../data/slides';
import { PresentationInteractiveState } from '../Scene3D';
import { MathTex } from '../MathTex';
import { DarkPillBanner, TakeawayPill, TopBanner } from './SharedUI';

interface Act1Props {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
  setInteractive: React.Dispatch<React.SetStateAction<PresentationInteractiveState>>;
}

export const Act1Overlays: React.FC<Act1Props> = ({
  slide,
  beatTime,
  interactive,
  setInteractive,
}) => {
  // SLIDE 1: Bookend Cobalt Opening Shot (giant protected headline sits behind outer-third 3D props in App)
  if (slide.id === 1) {
    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-5">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-4 py-1 text-[13.8px] font-medium text-slate-600 backdrop-blur-xl">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{PAPER_META.venue}</span>
          </div>
        </div>

        <div className="mx-auto max-w-2xl px-4 text-center animate-fade-up">
          <p className="mt-1 text-xs font-medium text-slate-600/95 sm:text-sm">
            {PAPER_META.authors} · {PAPER_META.affiliation}
          </p>
          <p className="mt-1.5 font-mono text-[12.5px] uppercase tracking-widest text-blue-700/80">
            Click a model to explore · Space / → next · K pause · R reset
          </p>
        </div>
      </div>
    );
  }

  // SLIDE 2: From Static Menus to Spatial Food Experiences + Broadcast Ticker
  if (slide.id === 2) {
    const cards = [
      {
        tag: 'TODAY',
        icon: UtensilsCrossed,
        text: 'Food menus mainly rely on text and flat photographs',
        color: 'border-blue-400/35',
        badgeColor: 'bg-blue-600',
        delay: 0.2,
      },
      {
        tag: 'OPPORTUNITY',
        icon: Box,
        text: '3D reconstruction enables dishes to be explored from different viewpoints',
        color: 'border-sky-400/40',
        badgeColor: 'bg-sky-600',
        delay: 0.85,
      },
      {
        tag: 'CHALLENGE',
        icon: Smartphone,
        text: 'The experience must remain practical on consumer hardware and mobile devices',
        color: 'border-amber-400/40',
        badgeColor: 'bg-[#DC2626]',
        delay: 1.5,
      },
    ];

    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner slide={slide} />

        {/* Bottom-anchored strip keeping upper 48% crystal clear for Printed Menu + Pizza Plinth + WebAR Phone */}
        <div className="mt-auto space-y-2.5">
          <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-3 md:grid-cols-3">
            {cards.map((c, idx) => {
              const Icon = c.icon;
              const visible = beatTime >= c.delay;
              return (
                <div
                  key={c.tag}
                  className={`pointer-events-auto relative rounded-2xl border bg-white p-3.5 backdrop-blur-xl transition-all duration-500 ${
                    c.color
                  } ${visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-base tracking-wider text-slate-900 ${c.badgeColor}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {c.tag}
                    </span>
                    {idx < 2 && (
                      <ArrowRight className="hidden h-4 w-4 text-blue-700/70 md:block" />
                    )}
                  </div>
                  <p className="mt-2 text-xs font-medium leading-relaxed text-slate-600 sm:text-[16.2px]">
                    {c.text}
                  </p>
                </div>
              );
            })}
          </div>

          <TakeawayPill text={slide.takeaway} />


        </div>
      </div>
    );
  }

  // SLIDE 3: Photorealism Meets Resource Constraints (Boxing Ring Face-Off)
  if (slide.id === 3) {
    const showBars = beatTime > 0.55;
    const pillars = [
      {
        label: 'TRAINING',
        icon: Cpu,
        refVal: 'Reference: ≥ 24 GB VRAM',
        ourVal: 'Our Target: 8 GB GPU',
        accent: 'from-white/5 to-white/5',
      },
      {
        label: 'REPRESENTATION',
        icon: Layers,
        refVal: 'Conventional raw models: ~200–600 MB',
        ourVal: 'Our Target: < 80 MB',
        accent: 'from-white/5 to-white/5',
      },
      {
        label: 'DEPLOYMENT',
        icon: Smartphone,
        refVal: 'Limited browser / device memory',
        ourVal: 'Need: convincing novel-view appearance',
        accent: 'from-white/5 to-white/5',
      },
    ];

    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <div className="space-y-1.5">
          <TopBanner slide={slide} />
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4">
            <div className="font-display text-2xl tracking-wider text-blue-700  sm:text-4xl">
              24 GB WORKSTATION
            </div>
            <div className="font-display text-3xl italic tracking-widest text-slate-900 sm:text-5xl">
              VS
            </div>
            <div className="font-display text-2xl tracking-wider text-amber-800  sm:text-4xl">
              8 GB + MOBILE WEBAR
            </div>
          </div>
        </div>

        {/* Bottom-docked cards leaving boxing ring apron, GPU, Pizza, Phone cleanly framed */}
        <div className="mt-auto space-y-2">
          <div
            className={`mx-auto grid w-full max-w-5xl grid-cols-1 gap-2.5 transition-all duration-700 md:grid-cols-3 ${
              showBars ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
            }`}
          >
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.label}
                  className="pointer-events-auto overflow-hidden rounded-xl border border-slate-200 bg-white shadow-studio backdrop-blur-xl"
                >
                  <div
                    className={`flex items-center gap-2 bg-gradient-to-r ${p.accent} px-3.5 py-1.5`}
                  >
                    <Icon className="h-3.5 w-3.5 text-slate-900" />
                    <span className="font-display text-lg tracking-wider text-slate-900">
                      {p.label}
                    </span>
                  </div>
                  <div className="space-y-1.5 p-2.5 text-[13.8px]">
                    <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-600">
                      {p.refVal}
                    </div>
                    <div className="rounded-md bg-blue-500/10 px-2.5 py-1 font-semibold text-blue-700 shadow">
                      {p.ourVal}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <DarkPillBanner text="CAN ONE INTEGRATED PIPELINE ACHIEVE ALL THREE OBJECTIVES?" />
        </div>
      </div>
    );
  }

  // SLIDE 4: Why 3D Gaussian Splatting? (Interactive Primitive Anatomy + Mesh -> Sparse -> Splats morph)
  const params: Array<{
    key: 'mu' | 'sigma' | 'alpha' | 'sh';
    tex: string;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'mu',
      tex: '\\mu_i \\in \\mathbb{R}^3',
      label: '3D center',
      desc: 'Spatial position initialized by GLOMAP sparse points',
      icon: MapPin,
    },
    {
      key: 'sigma',
      tex: '\\Sigma_i \\in \\mathbb{R}^{3\\times 3}',
      label: 'Shape and orientation',
      desc: 'Anisotropic 3D covariance ellipsoid (quaternion + scale)',
      icon: Box,
    },
    {
      key: 'alpha',
      tex: '\\alpha_i = \\sigma(o_i)',
      label: 'Opacity',
      desc: 'Sigmoid transmittance contribution per splat',
      icon: Layers,
    },
    {
      key: 'sh',
      tex: 'c_i(d)',
      label: 'View-dependent color',
      desc: 'Spherical Harmonics capturing specular sauce & glaze',
      icon: Eye,
    },
  ];

  const morphLabel = ['Sparse GLOMAP points', 'Anisotropic covariance volumes', 'Full Gaussian splats'][interactive.gaussianStage];

  return (
    <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
      <TopBanner slide={slide} />

      <div className="my-auto ml-auto w-full max-w-[560px] space-y-2">
        <div className="pointer-events-auto grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {(['Sparse points','Covariance volumes','Gaussian splats'] as const).map((label,i)=><button key={label} aria-pressed={interactive.gaussianStage===i} onClick={()=>setInteractive(prev=>({...prev,gaussianStage:i as 0|1|2,activePrimitiveParam:'all'}))} className={`rounded-lg px-2 py-2 font-mono text-[11.2px] transition ${interactive.gaussianStage===i?'bg-blue-500/15 text-blue-700':'text-slate-500 hover:text-slate-700'}`}>0{i+1} / {label}</button>)}
        </div>
        {/* Formula Banner */}
        <div className="pointer-events-auto rounded-2xl border border-blue-400/30 bg-white p-3.5 shadow-studio backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-lg tracking-wider text-blue-700">
              GAUSSIAN PRIMITIVE
            </span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 font-mono text-[12.5px] font-semibold text-sky-700">
                <Sparkles className="h-3 w-3 text-sky-700" />
                {morphLabel}
              </span>
              <button
                type="button"
                onClick={() =>
                  setInteractive((prev) => ({ ...prev, activePrimitiveParam: 'all' }))
                }
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-mono text-[12.5px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  interactive.activePrimitiveParam === 'all'
                    ? 'bg-blue-600 text-slate-900'
                    : 'bg-slate-50 text-blue-700 hover:bg-slate-50'
                }`}
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Full Dish
              </button>
            </div>
          </div>
          <div className="mt-2 rounded-xl bg-white px-3 py-2 text-center text-base font-semibold text-slate-900 shadow-inner">
            <MathTex tex="G_i = (\mu_i,\; \Sigma_i,\; \alpha_i,\; c_i(d))" />
          </div>
        </div>

        {/* Interactive Parameter Rows */}
        <div className="space-y-1.5">
          {params.map((p) => {
            const Icon = p.icon;
            const active = interactive.activePrimitiveParam === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onMouseEnter={()=>setInteractive(prev=>({...prev,hoverPrimitiveParam:p.key}))}
                onMouseLeave={()=>setInteractive(prev=>({...prev,hoverPrimitiveParam:null}))}
                onFocus={()=>setInteractive(prev=>({...prev,hoverPrimitiveParam:p.key}))}
                onBlur={()=>setInteractive(prev=>({...prev,hoverPrimitiveParam:null}))}
                onClick={() =>
                  setInteractive((prev) => ({
                    ...prev,
                    activePrimitiveParam: active ? 'all' : p.key,
                  }))
                }
                className={`pointer-events-auto flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400 bg-white shadow-studio shadow-sky-500/20 scale-[1.01]'
                    : 'border-slate-200 bg-white hover:border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="min-w-[82px] rounded-lg bg-white px-2 py-1 text-center text-xs font-bold text-slate-900">
                    <MathTex tex={p.tex} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 sm:text-sm">
                      <Icon className="h-3.5 w-3.5 text-sky-700" />
                      <span>{p.label}</span>
                    </div>
                    <p className="text-[13.8px] text-slate-500">{p.desc}</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[12.5px] uppercase text-sky-700">
                  {active ? 'Inspecting 3D' : 'Inspect'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <TakeawayPill text={slide.takeaway} />
    </div>
  );
};
