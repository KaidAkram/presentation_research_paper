# Agent Context Guide — Resource-Aware 3DGS Interactive Presentation

This workspace hosts an interactive 3D research paper presentation built in the cinematic visual and interactive choreography style of `https://dexwm-talk.vercel.app/`, presenting the paper:

> **Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR**  
> Akram KAID, Nouar Mohammed ELHAFNAOUI, Belkacem KHALDI — ESI-SBA, Sidi Bel Abbès, Algeria (ISNIB 2026)

## Key Context Files for Agents

1. **[`docs/DEXWM_REFERENCE_ANALYSIS.md`](docs/DEXWM_REFERENCE_ANALYSIS.md)**  
   Complete breakdown of the `dexwm-talk.vercel.app` creative system derived from the user's screen recording (`research paper.mp4`): 4-act storytelling arc, typography, color transitions, boxing-ring / particle-cloud / balance-scale / physical-paper-proof visual metaphors, broadcast ticker, HUD controls, and beat choreography.

2. **[`docs/PAPER_AND_SLIDE_INVENTORY.md`](docs/PAPER_AND_SLIDE_INVENTORY.md)**  
   Ground-truth mapping of all **18 slides** in `Research Paper presentation-2.pdf` aligned against the **6-page IEEE paper** (`Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf`), including exact equations, Tables I–IX, Figures 1–2, fixed typos, and metric alignments.

3. **[`docs/PRESENTATION_ARCHITECTURE.md`](docs/PRESENTATION_ARCHITECTURE.md)**  
   Codebase structure, React + Three.js (`@react-three/fiber` + `@react-three/drei`) 3D scene switcher, per-slide beat clock, keyboard/mouse controls, and instructions for extending or customizing any of the 18 slides.

## Source Assets in Workspace
- `Research Paper presentation-2.pdf` — Original 18-slide PDF deck (slide order & core structure)
- `Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf` — Full 6-page IEEE research paper
- `public/assets/paper/` — Rendered high-DPI paper pages (`page_1.png`–`page_6.png`) and extracted figures (`fig1_pipeline.png`, `fig2_renders.png`) used directly in 3D Paper Proof scenes.

## Commands
- `npm run dev` — Start Vite local dev server
- `npm run build` — Type-check (`tsc -b`) and build production bundle (`dist/`)
- `npm run preview` — Preview built production bundle
