import React, { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardCheck,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  PAPER_META,
  SlideMeta,
} from '../../data/slides';
import { PresentationInteractiveState } from '../Scene3D';
import { MathTex } from '../MathTex';
import { TakeawayPill, TopBanner } from './SharedUI';

interface Act4Props {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
  setInteractive: React.Dispatch<React.SetStateAction<PresentationInteractiveState>>;
  onOpenProof: (targetIndex?: number) => void;
}

export const Act4Overlays: React.FC<Act4Props> = ({
  slide,
  beatTime,
  interactive,
  setInteractive,
  onOpenProof,
}) => {


  // SLIDE 15: Three Failure Modes Reveal Why the Pipeline Matters
  if (slide.id === 15) {
    const failures = [
      {
        num: '01',
        title: 'DYNAMIC-CAMERA VRAM THRASHING',
        stat: '~588× slowdown (~600×)',
        bullets: [
          'Walking camera (~105,879 pts) vs Turntable (27,176 pts)',
          'Training speed collapses: ~0.17 it/s vs up to 100 it/s (~480 hr ETA)',
        ],
        remedy: 'Remedy: turntable capture isolates foreground geometry.',
      },
      {
        num: '02',
        title: 'BOUNDING BOX PARADOX',
        stat: 'PSNR 16.69 dB · LPIPS 0.707',
        bullets: [
          'Background 3D geometry clipped (r_bb = 0.35) while photo keeps kitchen bg',
          'Maximal boundary gradient stretches food splats outward',
        ],
        remedy: 'Remedy: aligned foreground alpha masks.',
        tex: 'A \\in \\{0, 1\\}',
      },
      {
        num: '03',
        title: 'HEDGEHOG OVERFITTING',
        stat: 'eccentricity(Σ_i) > 10³',
        bullets: [
          'Aggressive densification to 300K yields thin spikes (s1, s2 -> 0)',
          'Training PSNR stays high (34.41 dB) despite geometric artifacts',
        ],
        remedy: 'Remedy: conservative training & 28K LPIPS checkpoint.',
        tex: '\\operatorname{ecc}(\\Sigma_i) > 10^3',
      },
    ];

    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner
          slide={slide}
          onOpenProof={onOpenProof}
          secondaryProof={{ label: 'SEC. VI-A THRASHING', targetIndex: 1 }}
        />

        {/* Bottom-docked interactive failure buttons leaving upper 3 failure dioramas clear */}
        <div className="mt-auto space-y-2">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-2.5 md:grid-cols-3">
            {failures.map((f, idx) => {
              const selected = interactive.activeFailureMode === idx;
              return (
                <button
                  key={f.num}
                  type="button"
                  onMouseEnter={() =>
                    setInteractive((prev) => ({
                      ...prev,
                      activeFailureMode: idx as 0 | 1 | 2,
                    }))
                  }
                  onFocus={() =>
                    setInteractive((prev) => ({
                      ...prev,
                      activeFailureMode: idx as 0 | 1 | 2,
                    }))
                  }
                  onClick={() =>
                    setInteractive((prev) => ({
                      ...prev,
                      activeFailureMode: selected ? null : (idx as 0 | 1 | 2),
                    }))
                  }
                  aria-pressed={selected}
                  className={`pointer-events-auto flex flex-col justify-between rounded-2xl border bg-white p-3 text-left text-slate-900 shadow-studio backdrop-blur-xl transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    selected ? 'border-[#DC2626] ring-2 ring-[#DC2626]/30' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                        {f.num}
                      </span>
                      <span className="rounded bg-red-500/10 px-2 py-0.5 font-mono text-[12.5px] font-bold text-[#DC2626]">
                        {f.num==='03'?<MathTex tex="\operatorname{ecc}(\Sigma_i)>10^3" />:f.stat}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg tracking-wide text-slate-900">
                      {f.title}
                    </h3>
                    <ul className="mt-1 space-y-1 text-[13.8px] leading-snug text-slate-600">
                      {f.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-1.5">
                          <AlertOctagon className="mt-0.5 h-3 w-3 shrink-0 text-[#DC2626]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-500/10 px-2.5 py-1 text-[13.8px] font-semibold text-emerald-900">
                    <span>
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                      {f.remedy}
                    </span>
                    {'tex' in f && f.tex && <MathTex tex={f.tex} className="text-[12.5px]" />}
                  </div>
                </button>
              );
            })}
          </div>

          <TakeawayPill text={slide.takeaway} dark={false} />
        </div>
      </div>
    );
  }

  if (slide.id === 16) {
    const sections = [
      { kicker: '01 / Evaluated regime', title: 'Validated Scope', color: '#059669', points: [
        'Three turntable-captured dishes: Pasta, Pizza, and Sandwich.',
        'Training on an 8 GB RTX 3070 Ti with 5.5 GB peak VRAM.',
        'Sub-80 MB SH-2 PLY assets pass PSNR > 28 dB, SSIM > 0.85, and LPIPS < 0.100.'
      ] },
      { kicker: '02 / Boundary conditions', title: 'Current Limitations', color: '#D97706', points: [
        'Controlled diffuse lighting and a motorized turntable capture protocol.',
        'Benchmarking on a single consumer GPU configuration.',
        'Device-specific mobile browser RAM and FPS telemetry across iOS and Android remains future work.'
      ] },
      { kicker: '03 / Research agenda', title: 'Future Directions', color: '#2563EB', points: [
        'Dynamic SLAM table-plane anchoring and neural relighting.',
        'Sort-free mobile rasterization: Mobile-GS and SortFreeGS.',
        'Feed-forward reconstruction: PF3plat and Zpressor.'
      ] }
    ];
    return <div className="flex h-full flex-col justify-between pb-[76px] pt-4">
      <TopBanner slide={slide} />
      <div className="scope-grid">{sections.map(s=><section className="editorial-card" key={s.title} style={{borderTop:`3px solid ${s.color}`}}>
        <div className="editorial-kicker" style={{color:s.color}}>{s.kicker}</div><h2>{s.title}</h2>
        <ul className="mt-5 space-y-5">{s.points.map(p=><li key={p} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{background:s.color}}/><span>{p}</span></li>)}</ul>
      </section>)}</div>
      <TakeawayPill text={slide.takeaway} dark={false} />
    </div>;
  }

  if (slide.id === 17) return <div className="flex h-full flex-col justify-between gap-5 pb-[76px] pt-4">
    <TopBanner slide={slide} />
    <div className="transfer-grid">
      <section className="editorial-card" style={{borderTop:'3px solid #059669'}}>
        <div className="editorial-kicker text-emerald-700">01 / Computational Reproducibility</div>
        <h2>Guaranteed Within Evaluated Regime</h2>
        <div className="mt-6 space-y-5">
          <div><h3 className="mb-1 font-semibold text-slate-900">Condition</h3><p>The same benchmark dataset, released pipeline, capture protocol, and hyperparameter configuration.</p>
          <a className="pointer-events-auto mt-3 inline-block break-all font-mono text-[13.8px] text-blue-700 underline decoration-blue-200 underline-offset-4" href={PAPER_META.repo} target="_blank" rel="noreferrer">github.com/KaidAkram/WebAR-Menu-Pipeline</a></div>
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4"><h3 className="mb-1 font-semibold text-emerald-900">Outcome</h3><p>Reproducibly converges within the 8 GB VRAM envelope (<strong>5.5 GB peak</strong>), a <strong>sub-80 MB SH-2 PLY footprint</strong>, and the reported photometric bounds.</p></div>
        </div>
      </section>
      <section className="editorial-card" style={{borderTop:'3px solid #D97706'}}>
        <div className="editorial-kicker text-amber-700">02 / Cross-Domain Generalizability</div>
        <h2>Not Unconditionally Guaranteed</h2>
        <div className="mt-6 space-y-5">
          <div><h3 className="mb-1 font-semibold text-slate-900">Data Shift</h3><p>New dishes with extreme specularity, transparency (glassware or broths), steam, or uncontrolled restaurant lighting can shift point counts and visual fidelity.</p></div>
          <div><h3 className="mb-1 font-semibold text-slate-900">Pipeline Perturbation</h3><p>Changing a coupled stage—walking capture instead of a turntable, unmasked loss, a different SfM solver, or different SH/pruning thresholds—breaks the coupled memory–quality equilibrium and requires re-calibration.</p></div>
        </div>
      </section>
    </div>
    <div className="transfer-takeaway">Our contribution is a reproducible, tightly coupled systems recipe—not a hyperparameter-invariant black box.</div>
  </div>;

  const kpis = [
    { val:'5.5 GB', label:'Peak Training VRAM', sub:'8 GB RTX 3070 Ti' },
    { val:'< 6 min', label:'3DGS Training Time / Dish', sub:'GLOMAP reconstruction runs separately' },
    { val:'57.2–76.3 MB', label:'WebAR SH-2 PLY Assets', sub:'Every dish below 80.0 MB' },
    { val:'31.4–34.3 dB', label:'Reconstruction PSNR', sub:'SSIM 0.924–0.961' }
  ];
  return <div className="flex h-full flex-col justify-between pb-[76px] pt-5">
    <div><div className="editorial-kicker">ISNIB 2026 / From Capture to Mobile WebAR</div>
      <h1 className="max-w-5xl font-display text-slate-900">{slide.title}</h1>
      <p className="mt-2 text-base text-slate-600">A resource-aware recipe for mobile photorealism</p>
    </div>
    <div className="closing-metrics">{kpis.map(k=><section className="editorial-card" key={k.label}>
      <strong className="block font-mono font-semibold tracking-tight text-[#174b45]">{k.val}</strong>
      <div className="mt-3 text-base font-semibold text-slate-900">{k.label}</div>
      <div className="mt-2 text-sm text-slate-600">{k.sub}</div>
    </section>)}</div>
    <div className="closing-bottom">
      <div className="closing-pipeline">GLOMAP → 8 GB 3DGS → SH-2 PLY → Mobile WebAR</div>
      <a href={PAPER_META.repo} target="_blank" rel="noreferrer" className="pointer-events-auto font-mono text-sm text-[#174b45] underline underline-offset-4">github.com/KaidAkram/WebAR-Menu-Pipeline</a>
      <div className="font-display text-3xl text-slate-900">Thank You — Questions &amp; Discussion</div>
    </div>
  </div>;
};
