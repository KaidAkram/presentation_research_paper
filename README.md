# Resource-Aware 3D Gaussian Splatting

An interactive 18-slide presentation of **Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR**, ISNIB 2026.

## Local development

Use Node.js 22 and run:

```powershell
npm ci
npm run dev
```

Arrow keys or Space navigate. P opens paper proofs, Esc closes them, G opens the slide overview, R resets the camera, and F toggles fullscreen.

## GitHub Pages

The Actions workflow in `.github/workflows/deploy.yml` builds the application and publishes `dist/`. Configure the repository's Pages source as **GitHub Actions**. Pushes to main/master deploy automatically, and the workflow also supports manual runs.

The expected public address after successful deployment is https://kaidakram.github.io/presentation_research_paper/.

Production builds use `/presentation_research_paper/` as their base path. Runtime model, texture, PDF and decoder URLs follow this base. The dev server uses `/`.

For a Windows checkout with authenticated GitHub CLI and network access, `tools/publish-github.ps1` clones the target repository into a fresh temporary checkout, copies this project, commits and pushes while retaining remote history, enables Pages, and watches deployment.

## Assets

Current food GLB sources and SHA-256 hashes are in `public/models/PROVENANCE.json`. Additional model attribution is in `public/assets/models/CREDITS.md`. The actual IEEE PDF and page textures are included. The runtime dishes use the supplied Pasta Bowl ? Polycam, pizza and bacon-sandwich GLBs. Full attribution for all six supplied models is in public/models/ATTRIBUTION.md.

Build the production site with `npm run build`. Source files, public assets, dependency lockfile and the two vendored dependency archives are required. Local caches, generated builds, temporary files and verification captures are excluded from Git.
