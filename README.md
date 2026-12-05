# Semi Platoon

Speculative top-down visualization of autonomous electric semi trucks platooning across the United States. The sim covers platoon join and split, charging, energy use, and a 3D chase camera.

**Live demo:** https://mm-semi-platoon.vercel.app  
**Tiny Worlds hub:** https://simulaciones-hub.vercel.app

Part of Tiny Worlds by Magical Realism.

## Tech stack

JavaScript, esbuild, three.js (3D chase view), Canvas2D map, and geo builds from US / world atlas data (`src/geodata.json`, `src/roads.json`).

## Run

```bash
npm install
node build.mjs          # output in dist/
# optional: node tools/build-geo.mjs
```

URL parameters include `?lang=es|en`, `?mega=1`, `?density=N`, `?seed=N`, and `?hub=` for the Tiny Worlds menu button.
