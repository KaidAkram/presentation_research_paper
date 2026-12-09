export const PIPELINE_STAGES = [
  {title:'ACQUISITION', subtitle:'Video capture · 360° motorized turntable, locked 4K MP4/MOV'},
  {title:'PREPROCESSING', subtitle:'Laplacian–Sobel blur detection · Exposure / Flow · U2-Net masking → 300 frames'},
  {title:'GLOMAP (Global SfM)', subtitle:'Global rotation averaging · Sparse point cloud (23k–27k pts) → 3D initialization'},
  {title:'3DGS TRAINING', subtitle:'Memory-aware PyTorch · uint8 host cache · Alpha-masked loss on an 8 GB GPU'},
  {title:'COMPRESSION', subtitle:'SH-3 → SH-2 (−38.7% props) + opacity pruning (α < 0.005) → Compressed PLY'},
  {title:'WEB DEPLOYMENT', subtitle:'PlayCanvas WebXR / SuperSplat · Mobile AR (< 80 MB)'},
] as const;

export interface PipelineMotion {
  phase:'rest'|'enter'|'exit'|'arrival';
  startedAt:number;
  fromSlide:number;
  handoffAt?:number;
}
export const PIPELINE_ENTER_MS=1550;
export const PIPELINE_EXIT_MS=1100;
export const clamp01=(x:number)=>Math.max(0,Math.min(1,x));
export const cubicOut=(x:number)=>1-Math.pow(1-clamp01(x),3);
export const wrappedOffset=(index:number,focus:number)=>((index-focus+3)%6+6)%6-3;
