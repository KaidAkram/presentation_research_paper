import React from 'react';
import { CheckCircle2, Layers } from 'lucide-react';
import { GLOMAP_TABLE } from '../../data/slides';
export function CaptureEvidencePanel(){
  const steps = [
    'Video capture',
    'Frame extraction',
    'Quality filtering',
    'Background removal',
    'Dataset creation',
    'GLOMAP SfM',
  ];

  return (
      <div className="capture-evidence-zone">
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
  );
}
