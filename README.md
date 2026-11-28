# Arena — HeroUI Gaming Lounge Console

A light-first, professional management console for a gaming café / LAN centre, built entirely with **HeroUI v3** components.
A new design variant of the Esports Gaming Lounge platform.

> Everything is **simulated**: stations, telemetry, payments and update pushes run in your browser (state is kept in `localStorage`). No PC is controlled and no file is copied.

```
npm install
npm run dev
npm run build
```

## Pages
Overview (live floor map) · Café / POS · Stock · Finance · Members · Monitoring · **Games & Updates** · Events · Settings · UI Showcase · Appearance Studio

### Games & Updates
- **Games list** — game library shown with the *Halo Ring Hero* (Three.js) fed by generated key-art, plus a sortable table with coverage per game, "Push" and "Simulate publisher build" actions.
- **Updates** — roll out builds with **robocopy** through a **Kestrel** update server:
  - choose games, target PCs (needing update / all online / pick), rollout (all at once / batches / one by one)
  - **side editor** for the robocopy profile: source, destination, `/MIR /Z /MT /R /W /NP /NFL /NDL`, `/XD`, `/XF`, `/LOG+`, extra arguments and the `.bat` path, with live **command**, **.bat** and **Kestrel API** previews
  - live job list with per-PC progress, exit codes and log
- **Right-click (or long-press) any PC** on the floor map or Monitoring page → *Push game update* (one game, all outdated, or choose games & options).

### Appearance Studio
Edits the real HeroUI v3 CSS variables. Light and dark palettes are stored separately; includes the full HeroUI colour palette (accent, default, success, warning, danger, background, foreground, surface, overlay, segment, border, separator, field…), contrast checks, presets, type, radius, density, motion, saved themes, and JSON export/import.

## Wiring it to production
The simulation lives in `src/store/useStore.ts` (`pushUpdate` / `tick`). Replace it with calls to your Kestrel server, e.g. `POST /api/updates/push` with the plan shown in the editor's *Kestrel API* tab; the client agent runs the configured robocopy `.bat` and reports the exit code.

## Credits
- UI: [HeroUI v3](https://heroui.com) · charts: Recharts · icons: lucide-react
- `src/components/halo-ring-hero.tsx`: *Halo Ring Hero* by Kedhareswer Naidu (21st.dev, MIT License), included unmodified. Game covers are generated at runtime; no third-party artwork is bundled.
