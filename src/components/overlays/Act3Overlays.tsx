import { publicAsset } from '../../publicAsset';
import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Image as ImageIcon,
  Lock,
  Play,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sliders,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  ABLATION_TABLE,
  BASELINE_TABLE,
  EXP1_TABLE,
  HARDWARE_TABLE,
  PRODUCTION_TABLE,
  SH_TABLE,
  SlideMeta,
} from '../../data/slides';
import { PresentationInteractiveState } from '../Scene3D';
import { SplatBudgetReadout } from './SplatBudgetReadout';
import { MathTex } from '../MathTex';
import { TakeawayPill, TopBanner } from './SharedUI';

interface Act3Props {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
  setInteractive: React.Dispatch<React.SetStateAction<PresentationInteractiveState>>;
  activeDishPinned: boolean;
  onSelectDish: (dishIdx: number) => void;
  onToggleDishAuto: () => void;
  onOpenProof: (targetIndex?: number) => void;
}

export const Act3Overlays: React.FC<Act3Props> = ({
  slide,
  beatTime,
  interactive,
  setInteractive,
  activeDishPinned,
  onSelectDish,
  onToggleDishAuto,
  onOpenProof,
}) => {
  // SLIDE 9: Feasible Training on Consumer 8 GB GPU + Table IV
  if (slide.id === 9) {
    const uint8On = interactive.ablationToggles.uint8 !== false;
    const interventions = [
      { title: 'CPU uint8 Image Cache', desc: 'Host RAM uint8 storage (4× smaller); JIT de-normalize on GPU.' },
      { title: 'Alpha-Masked Loss', desc: 'Foreground mask A removes void gradients.' },
      { title: 'Spatial Bounding Controls', desc: <>Turntable isolation with <MathTex tex="r_{\mathrm{bb}}=-1" />.</> },
      { title: 'LPIPS Checkpointing', desc: 'LPIPS checkpointing with 32 px VGG-16 tiles.' },
    ];

    return (
      <div className="vram-slide flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner
          slide={slide}
          onOpenProof={onOpenProof}
          rightSlot={
            <button
              type="button"
              onClick={() =>
                setInteractive((prev) => ({
                  ...prev,
                  ablationToggles: { ...prev.ablationToggles, uint8: !uint8On },
                }))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                uint8On
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-red-600 text-white hover:bg-red-500'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>uint8 Cache: {uint8On ? 'ON (5.5 GB)' : 'OFF (12.1 GB OOM)'}</span>
            </button>
          }
        />

        <div className="vram-stack my-auto ml-auto w-full max-w-[595px] space-y-2">
          {/* Peak VRAM Bar Card */}
          <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-studio backdrop-blur-xl">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-display text-lg tracking-wide text-slate-900">
                GPU MEMORY USAGE (PEAK VRAM)
              </span>
              <span className="rounded border border-red-400/30 bg-red-500/15 px-2 py-0.5 font-mono text-[12.5px] font-bold text-red-700">
                8.0 GB GPU CEILING
              </span>
            </div>
            <div className="space-y-2 text-[13.8px]">
              <div>
                <div className="mb-0.5 flex justify-between font-mono">
                  <span className="font-semibold text-orange-700">Standard 3DGS</span>
                  <span className="font-bold text-red-700">12.1 GB (CUDA OOM)</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-50">
                  <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-orange-500 to-red-600" />
                </div>
              </div>
              <div>
                <div className="mb-0.5 flex justify-between font-mono">
                  <span className="text-emerald-700">Modified 3DGS</span>
                  <span className="font-bold text-emerald-700">
                    {uint8On ? '5.5 GB (2.5 GB headroom)' : '12.1 GB (OOM!)'}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-50">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      uint8On ? 'w-[43%] bg-emerald-500' : 'w-[94%] bg-red-600'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4 Engineering Interventions */}
          <div className="grid grid-cols-2 gap-2">
            {interventions.map((iv) => (
              <div
                key={iv.title}
                className="pointer-events-auto rounded-xl border border-slate-200 bg-white p-2 text-xs backdrop-blur-xl"
              >
                <div className="font-semibold text-sky-700">{iv.title}</div>
                <p className="mt-0.5 text-[12.5px] leading-snug text-slate-500">
                  {iv.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Table IV Hardware/Software */}
          <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-studio">
            <div className="border-b border-slate-200 bg-slate-50 px-3 py-1 font-display text-base tracking-wide text-slate-900">
              TABLE IV · SYSTEM HARDWARE AND SOFTWARE CONFIGURATION
            </div>
            <div className="hardware-grid divide-y divide-slate-100 text-[12.5px]">
              {HARDWARE_TABLE.map((row) => (
                <div
                  key={row.component}
                  className="flex items-start justify-between gap-2 border-b border-slate-100 px-3 py-1"
                >
                  <span className="font-semibold text-slate-600">
                    {row.component}
                  </span>
                  <span className="text-right font-mono text-[12.5px] text-slate-900">
                    {row.spec}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <TakeawayPill text={slide.takeaway} />
      </div>
    );
  }

  // SLIDE 10: Two-Stage Compression — LEFT column leaving Right 3D Sandwich & SH Lobes 100% clear
  if (slide.id === 10) {
    const shRow = SH_TABLE[interactive.shDegree];
    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner slide={slide} onOpenProof={onOpenProof} />

        <div className="my-auto mr-auto grid w-full max-w-[595px] grid-cols-1 gap-2.5 sm:grid-cols-2">
          {/* Stage 1 Card: SH Degree Interactive Selector */}
          <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-studio backdrop-blur-xl">
            <div className="flex items-center justify-between gap-1">
              <span className="font-display text-lg tracking-wide text-slate-900">
                STAGE 1 · SH DEGREE
              </span>
              <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[12.5px] font-bold text-emerald-800">
                SH 3→2 (-38.7%)
              </span>
            </div>
            <div className="mt-2 flex gap-1">
              {([0, 1, 2, 3] as const).map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() =>
                    setInteractive((prev) => ({ ...prev, shDegree: deg }))
                  }
                  className={`flex-1 rounded-lg py-1 font-mono text-[13.8px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    interactive.shDegree === deg
                      ? deg === 2
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-[#2563EB] text-white shadow'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  SH-{deg}
                </button>
              ))}
            </div>
            <div className="mt-2 rounded-xl bg-slate-50 p-2 text-[13.8px]">
              <div className="flex justify-between font-mono font-bold text-slate-900">
                <span>{shRow.coeffs} coeffs/ch</span>
                <span>{shRow.props} props/pt</span>
              </div>
              <p className="mt-0.5 leading-snug text-slate-600">{shRow.effect}</p>
            </div>
          </div>

          {/* Stage 2 Card: Opacity Pruning Interactive Slider */}
          <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-studio backdrop-blur-xl">
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1 font-display text-lg tracking-wide text-slate-900">
                <Scissors className="h-3.5 w-3.5 text-blue-700" />
                STAGE 2 · PRUNING
              </span>
              <span className="font-mono text-xs font-bold text-blue-700">
                α = {interactive.opacityThreshold.toFixed(3)}
              </span>
            </div>
            <div className="mt-1.5 overflow-hidden rounded-lg bg-slate-50 px-1.5 py-1 text-center text-[11px]">
              <MathTex tex="\sigma(o_i) < 0.005 \;\Rightarrow\; \Delta E_{ab} < 1" />
            </div>
            <div className="mt-2">
              <label
                htmlFor="opacity-threshold-slider"
                className="flex items-center justify-between text-[12.5px] font-medium text-slate-500"
              >
                <span className="flex items-center gap-1">
                  <Sliders className="h-3 w-3" /> Interactive 3D Threshold
                </span>
                <span className="font-mono">0.000 → 0.025</span>
              </label>
              <input
                id="opacity-threshold-slider"
                type="range"
                aria-label="Opacity pruning threshold alpha"
                min={0}
                max={0.025}
                step={0.001}
                value={interactive.opacityThreshold}
                onChange={(e) =>
                  setInteractive((prev) => ({
                    ...prev,
                    opacityThreshold: parseFloat(e.target.value),
                  }))
                }
                className="mt-1 w-full accent-[#2563EB]"
              />
              <SplatBudgetReadout threshold={interactive.opacityThreshold} degree={interactive.shDegree} />
            </div>
          </div>

          {/* Table I Full Span */}
          <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-studio sm:col-span-2">
            <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-1 font-display text-base tracking-wide text-slate-900">
              TABLE I · SPHERICAL HARMONICS DEGREES (CLICK OR ENTER TO PREVIEW)
            </div>
            <table className="w-full text-left text-[13.8px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-mono text-[12.5px] uppercase text-slate-500">
                  <th className="px-3 py-1">Degree L</th>
                  <th className="px-2 py-1">Coeffs</th>
                  <th className="px-2 py-1">Props/Pt</th>
                  <th className="px-3 py-1">Visual Effect on Food Assets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SH_TABLE.map((row) => {
                  const selected = interactive.shDegree === row.degree;
                  const selectRow = () =>
                    setInteractive((prev) => ({
                      ...prev,
                      shDegree: row.degree as 0 | 1 | 2 | 3,
                    }));
                  return (
                    <tr
                      key={row.degree}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selected}
                      onClick={selectRow}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectRow();
                        }
                      }}
                      className={`cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] ${
                        selected
                          ? 'bg-emerald-500/10 font-semibold'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-1 font-mono font-bold">
                        {row.degree} {row.optimal && '★'}
                      </td>
                      <td className="px-2 py-1 font-mono">{row.coeffs}</td>
                      <td className="px-2 py-1 font-mono">{row.props}</td>
                      <td className="px-3 py-1">{row.effect}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <TakeawayPill text={slide.takeaway} dark={false} />
      </div>
    );
  }

  // SLIDE 11: More Iterations Did Not Mean Better Reconstruction (Self-drawing PSNR + Unoccluded Table V + Corner Stamp)
  if (slide.id === 11) {
    const showStamp = beatTime >= 2.0;
    const pts = EXP1_TABLE.map((r, i) => {
      const x = 40 + i * 68;
      const y = 128 - ((r.psnr - 33.5) / 1.0) * 96;
      return { x, y, ...r };
    });
    const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner slide={slide} onOpenProof={onOpenProof} />

        <div className="my-auto w-full max-w-[595px] space-y-2">
          {/* Self-drawing SVG PSNR Progression + Corner Stamp */}
          <div className="pointer-events-auto relative rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-studio">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-lg tracking-wide text-slate-900">
                PSNR PROGRESSION DURING TRAINING (DISH 1 · 300K)
              </span>
              <span className="rounded bg-blue-500/10 px-2 py-0.5 font-mono text-[12.5px] font-bold text-blue-700">
                Diminishing gains after 30K
              </span>
            </div>

            <svg viewBox="0 0 430 150" className="mt-1 h-28 w-full">
              <line x1="35" y1="20" x2="35" y2="130" stroke="#CBD5E1" strokeWidth="1.5" />
              <line x1="35" y1="130" x2="405" y2="130" stroke="#CBD5E1" strokeWidth="1.5" />
              <line
                x1={pts[2].x}
                y1="20"
                x2={pts[2].x}
                y2="130"
                stroke="#2563EB"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <path
                d={pathD}
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="3"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1-Math.min(1,beatTime/6)}
                style={{transition:'stroke-dashoffset 100ms linear'}}
              />
              {pts.map((p) => (
                <g key={p.iter} opacity={beatTime >= pts.indexOf(p)*1.2 ? 1 : .15}>
                  <circle cx={p.x} cy={p.y} r="4.2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.5" />
                  <text x={p.x} y={p.y - 9} textAnchor="middle" className="fill-slate-800 font-mono text-[11.2px] font-bold">
                    {p.psnr.toFixed(2)}
                  </text>
                  <text x={p.x} y="144" textAnchor="middle" className="fill-slate-500 font-mono text-[11.2px]">
                    {p.iter.replace(',000', 'K')}
                  </text>
                </g>
              ))}
            </svg>

            <p className="mt-1 text-center font-mono text-[11.2px] text-slate-500">Training iterations (non-linear scale)</p>
            <div className="flex h-12 justify-end pt-2" aria-live="polite">
              <svg width="0" height="0" aria-hidden="true"><defs>
                <filter id="stamp-distress"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="12" result="noise" />
                  <feComponentTransfer in="noise" result="threshold"><feFuncR type="discrete" tableValues="0 0 0 1 1" /></feComponentTransfer>
                  <feColorMatrix in="threshold" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="wear" />
                  <feComposite in="SourceGraphic" in2="wear" operator="out" />
                </filter>
              </defs></svg>
              {beatTime>=6.06&&<div className="artifact-ink" style={{filter:'url(#stamp-distress)'}}>HEDGEHOG ARTIFACT</div>}
            </div>
          </div>

          {/* Table V — 100% unobstructed numbers */}
          <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-studio">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-1">
              <span className="font-display text-base tracking-wide text-slate-900">
                TABLE V · EXPERIMENT 1 PROGRESSION
              </span>
              <span className="flex items-center gap-1 font-mono text-[12.5px] font-bold text-red-700">
                <AlertTriangle className="h-3 w-3" /> Peak 34.41 dB · SSIM 0.958 · LPIPS 0.057
              </span>
            </div>
            <table className="w-full text-left font-mono text-[13.8px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[12.5px] text-slate-500">
                  <th className="px-3 py-1">Iteration</th>
                  <th className="px-2 py-1">PSNR</th>
                  <th className="px-2 py-1">SSIM</th>
                  <th className="px-2 py-1">LPIPS</th>
                  <th className="px-2 py-1">PLY Size</th>
                  <th className="px-3 py-1">Speed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {EXP1_TABLE.map((r) => (
                  <tr key={r.iter} className={r.iter === '30,000' ? 'bg-blue-500/10 font-semibold' : ''}>
                    <td className="px-3 py-1">{r.iter}</td>
                    <td className="px-2 py-1">{r.psnr.toFixed(2)} dB</td>
                    <td className="px-2 py-1">{r.ssim.toFixed(3)}</td>
                    <td className="px-2 py-1">{r.lpips.toFixed(3)}</td>
                    <td className="px-2 py-1">{r.size}</td>
                    <td className="px-3 py-1">{r.speed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <TakeawayPill text={slide.takeaway} dark={false} />
      </div>
    );
  }

  // SLIDE 12: Final Production Results Meet Defined Thresholds
  if (slide.id === 12) {
    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner
          slide={slide}
          onOpenProof={onOpenProof}
          secondaryProof={{ label: 'FIG. 2 (PAGE 5)', targetIndex: 1 }}
          rightSlot={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleDishAuto}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[13.8px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  activeDishPinned
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-50'
                }`}
                title="Toggle automatic dish spotlight cycling"
              >
                {activeDishPinned ? (
                  <>
                    <Lock className="h-3 w-3" />
                    <span>Pinned</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />
                    <span>Auto</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  setInteractive((prev) => ({
                    ...prev,
                    showFig2Modal: !prev.showFig2Modal,
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-mono text-xs font-semibold text-white shadow hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>
                  {interactive.showFig2Modal ? 'Show 3D Dishes' : 'Compare Paper Fig. 2'}
                </span>
              </button>
            </div>
          }
        />

        {interactive.showFig2Modal ? (
          <div className="pointer-events-auto my-auto mx-auto w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-studio">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-2xl text-slate-900">
                PAPER FIG. 2 · REAL WEBAR RENDERING RESULTS ACROSS EXPERIMENTS
              </span>
              <button
                type="button"
                onClick={() =>
                  setInteractive((prev) => ({ ...prev, showFig2Modal: false }))
                }
                className="rounded bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-800"
              >
                Back to 3D Stage (Esc)
              </button>
            </div>
            <img
              src={publicAsset('/assets/paper/fig2_renders.png')}
              alt="Paper Figure 2 WebAR rendering comparisons"
              className="mx-auto max-h-[54vh] rounded-lg object-contain"
            />
          </div>
        ) : (
          /* Bottom-docked 3-Dish Cards leaving ThreeDishTrophies3D upper band crystal clear */
          <div className="mt-auto mx-auto flex w-full max-w-6xl flex-col gap-2">
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {PRODUCTION_TABLE.map((d, idx) => {
                const active = interactive.activeDish === idx;
                return (
                  <button
                    key={d.dish}
                    type="button"
                    onClick={() => onSelectDish(idx)}
                    aria-pressed={active}
                    className={`pointer-events-auto rounded-2xl border p-3 text-left backdrop-blur-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      active
                        ? 'border-sky-400 bg-white shadow-studio shadow-sky-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xl text-slate-900">
                        {d.dish}
                      </span>
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[13.8px] font-bold text-emerald-700">
                        -{d.reduction}%
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono text-[12.5px]">
                      <div className="rounded bg-slate-50 p-1 text-center">
                        <div className="text-[11.2px] text-blue-700">PSNR</div>
                        <div className="font-bold text-slate-900">{d.psnr}</div>
                      </div>
                      <div className="rounded bg-slate-50 p-1 text-center">
                        <div className="text-[11.2px] text-blue-700">SSIM</div>
                        <div className="font-bold text-slate-900">{d.ssim}</div>
                      </div>
                      <div className="rounded bg-slate-50 p-1 text-center">
                        <div className="text-[11.2px] text-blue-700">LPIPS</div>
                        <div className="font-bold text-slate-900">{d.lpips}</div>
                      </div>
                    </div>
                    <div className="mt-2 space-y-1 font-mono text-[12.5px]">
                      <div className="flex justify-between text-blue-700">
                        <span>Raw PLY: {d.rawMb} MB</span>
                        <span className="font-bold text-sky-700">
                          WebAR (SH-2): {d.webarMb} MB
                        </span>
                      </div>
                      <div className="relative h-1.5 w-full rounded-full bg-slate-50">
                        <div
                          className="h-full rounded-full bg-sky-400"
                          style={{ width: `${(d.webarMb / 140) * 100}%` }}
                        />
                        <div
                          className="absolute top-0 h-1.5 w-0.5 bg-red-400"
                          style={{ left: `${(80 / 140) * 100}%` }}
                          title="80 MB Mobile Browser Ceiling"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 font-mono text-[13.8px] text-slate-900 backdrop-blur-xl">
              <span className="font-bold text-emerald-700">
                <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                Target &gt; 28.0 dB: <strong className="text-slate-900">31.43–34.34 dB</strong>
              </span>
              <span className="opacity-40">|</span>
              <span className="font-bold text-emerald-700">
                SSIM &gt; 0.85: <strong className="text-slate-900">0.924–0.961</strong>
              </span>
              <span className="opacity-40">|</span>
              <span className="font-bold text-emerald-700">
                LPIPS &lt; 0.100: <strong className="text-slate-900">0.056–0.091</strong>
              </span>
              <span className="opacity-40">|</span>
              <span className="font-bold text-emerald-700">
                WebAR &lt; 80.0 MB: <strong className="text-slate-900">57.2–76.3 MB</strong>
              </span>
            </div>

            <TakeawayPill text={slide.takeaway} />
          </div>
        )}
      </div>
    );
  }

  // SLIDE 13: Where Our Pipeline Sits Among Prior Approaches (Proof 3 + Giant Callout Cards)
  if (slide.id === 13) {
    return (
      <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
        <TopBanner
          slide={slide}
          onOpenProof={onOpenProof}
          secondaryProof={{ label: 'TABLE VII [P.5]', targetIndex: 1 }}
        />

        <div className="my-auto ml-auto w-full max-w-[595px] space-y-2.5">
          {/* Table VIII */}
          <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-studio">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-1.5">
              <span className="font-display text-lg tracking-wide text-slate-900">
                TABLE VIII · BASELINE ANALYSIS VS PUBLISHED 3DGS METHODS
              </span>
              <span className="rounded bg-[#DC2626] px-2 py-0.5 font-mono text-[12.5px] font-bold text-slate-900">
                PROOF 3
              </span>
            </div>
            <table className="baseline-table w-full text-left text-xs"><colgroup>{[27,11,13,16,15,18].map((w,i)=><col key={i} style={{width:`${w}%`}} />)}</colgroup>
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-mono text-[12.5px] uppercase text-slate-500">
                  <th className="px-3 py-1.5">Method</th>
                  <th className="px-2 py-1.5">VRAM</th>
                  <th className="px-2 py-1.5">Size</th>
                  <th className="px-2 py-1.5">PSNR</th>
                  <th className="px-2 py-1.5">WebAR</th>
                  <th className="px-3 py-1.5">Limitation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[13.8px]">
                {BASELINE_TABLE.map((row) => (
                  <tr
                    key={row.method}
                    className={
                      row.ours
                        ? 'bg-emerald-500/10 font-bold text-slate-900'
                        : 'text-slate-600'
                    }
                  >
                    <td className="px-3 py-1.5 font-sans font-bold">{row.method}</td>
                    <td className="px-2 py-1.5">{row.vram}</td>
                    <td className="px-2 py-1.5">{row.size}</td>
                    <td className="px-2 py-1.5">{row.psnr}</td>
                    <td className="px-2 py-1.5">{row.webar}</td>
                    <td className="px-3 py-1.5 font-sans">{row.limitation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-studio">
              <div className="font-mono text-[12.5px] font-bold uppercase tracking-widest text-slate-500">
                TRAINING MEMORY (OUR PIPELINE)
              </div>
              <div className="mt-0.5 font-mono text-4xl text-blue-700 sm:text-5xl">
                5.5 GB
              </div>
              <div className="text-[13.8px] font-medium text-slate-500">
                vs 16–24 GB required by prior methods
              </div>
            </div>
            <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-studio">
              <div className="font-mono text-[12.5px] font-bold uppercase tracking-widest text-slate-500">
                STOCK WEBAR ASSETS
              </div>
              <div className="mt-0.5 font-mono text-4xl text-blue-700 sm:text-5xl">
                57–76 MB
              </div>
              <div className="text-[13.8px] font-medium text-slate-500">
                Standard PLY · zero custom runtime decoders
              </div>
            </div>
          </div>
        </div>

        <TakeawayPill text={slide.takeaway} dark={false} />
      </div>
    );
  }

  // SLIDE 14: What Each Intervention Changes (Interactive Live Ablation Matrix + Restore All ON button)
  const anyDisabled = Object.values(interactive.ablationToggles).some((v) => v === false);

  return (
    <div className="flex h-full flex-col justify-between pb-[68px] pt-4">
      <TopBanner slide={slide} onOpenProof={onOpenProof} />

      <div className="my-auto mr-auto w-full max-w-[595px] space-y-2">
        <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-studio backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2">
            <span className="flex items-center gap-2 font-display text-lg tracking-wide text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              TABLE IX · SYSTEMATIC ABLATION (TOGGLE IN 3D)
            </span>
            {anyDisabled && (
              <button
                type="button"
                onClick={() =>
                  setInteractive((prev) => ({
                    ...prev,
                    ablationToggles: {
                      uint8: true,
                      mask: true,
                      lpips: true,
                      compress: true,
                    },
                  }))
                }
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-0.5 font-mono text-[12.5px] font-bold text-white shadow transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Restore All ON</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-white/10">
            {ABLATION_TABLE.map((row) => {
              const enabled = interactive.ablationToggles[row.id] !== false;
              return (
                <button
                  key={row.id}
                  type="button"
                  aria-pressed={enabled}
                  onClick={() =>
                    setInteractive((prev) => ({
                      ...prev,
                      ablationToggles: {
                        ...prev.ablationToggles,
                        [row.id]: !enabled,
                      },
                    }))
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-700">
                        {row.intervention}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[12.5px] font-bold ${
                          enabled
                            ? 'bg-emerald-500/15 text-emerald-700'
                            : 'bg-red-500/15 text-red-700'
                        }`}
                      >
                        {enabled ? row.withFix : row.without}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13.8px] leading-snug text-slate-600/75">
                      {row.detail}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {enabled ? (
                      <ToggleRight className="h-7 w-7 text-emerald-700" />
                    ) : (
                      <ToggleLeft className="h-7 w-7 text-red-700" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <TakeawayPill text={slide.takeaway} />
    </div>
  );
};
