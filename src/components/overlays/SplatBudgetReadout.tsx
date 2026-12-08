import { publicAsset } from '../../publicAsset';
import React, { useEffect, useMemo, useState } from 'react';
import { BakedSplatDataset, loadBakedSplatDataset } from '../scenes3d/GaussianSplatMaterial';
export function SplatBudgetReadout({ threshold, degree }: { threshold:number; degree:0|1|2|3 }) {
  const [data,setData]=useState<BakedSplatDataset|null>(null);
  useEffect(()=>{let active=true;loadBakedSplatDataset(publicAsset('/assets/splats/dish_sandwich.splatbin')).then(d=>{if(active)setData(d);});return()=>{active=false;};},[]);
  const budget=useMemo(()=>{if(!data)return null;let count=0;for(let i=0;i<data.totalCount;i++)if(data.data[i*16+13]>=threshold)count++;
    return {count,total:data.totalCount,mb:count*[14,23,38,62][degree]*4/1e6};
  },[data,threshold,degree]);
  useEffect(()=>{(window as unknown as Record<string,unknown>).__SPLAT_STATS__=budget;},[budget]);
  return <div className="mt-2 rounded-lg border border-slate-200 bg-white/[.025] px-2 py-1.5 font-mono text-[11.2px] text-slate-500" aria-live="polite">
    <div className="flex justify-between"><span>Live preview subset</span><span className="text-emerald-700">{budget?`${budget.count.toLocaleString()} / ${budget.total.toLocaleString()} splats`:'Loading…'}</span></div>
    <div className="mt-0.5 flex justify-between text-slate-500"><span>Estimated raw float payload</span><span>{budget?.mb.toFixed(3) ?? '—'} MB</span></div>
  </div>;
}
