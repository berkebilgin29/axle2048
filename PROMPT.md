# Axle 2048 — Multi-Agent Studio Prompt (Faz 1 Stop Boundary)

## Project Identity
- **Title:** Axle 2048 (Rush Hour × 2048)
- **Workspace:** `prototypes/axle-2048/`
- **Stack:** Three.js r187 + Vite + TypeScript (strict) + Offline Web Audio + Pure TS Rules & BFS Solver
- **Platform Target:** Portrait-first mobile WebView (Capacitor-ready) & desktop browser
- **Current Sprint Boundary:** **Faz 1 — Playable Vertical-Slice Prototype** (stop here; Faz 2–5 roadmap below)

## Agent Roster
| Role | Model | Responsibility |
| --- | --- | --- |
| **Game Director & Systems Architect** | `GPT-6.3-Astra` | Core mechanic fusion, `SPEC.md`, `BRIEF.md`, state/event contracts, scope discipline |
| **Rules Engine & Solver Lead** | `GPT-6.2-Sol` | Pure TS `src/game/rules/` (axis-locked sliding, single-merge invariant, `mulberry32`, snapshot undo, real BFS solver, 5 curated puzzles, `node:test` suite) |
| **UI, Audio & Ergonomics Engineer** | `GPT-6.1-Terra` | `src/ui/Hud.ts` (safe-area, `>=44px` buttons, Hint/Mode/Undo/Restart/Mute), `src/audio/AudioManager.ts` (procedural Web Audio, lazy unlock, `dispose()`), touch swipe & keyboard input |
| **3D Scene & Visual Craft Lead** | `Gemini Neon` | `src/scene/AxleScene.ts` & `textures.ts` (Scandinavian-modern pale oak `5×5` frame, cream ceramic `InstancedMesh` tiles, matte rounded `1×2` blocks with directional chevrons, glowing amber exit gate, merge spark `InstancedMesh`, smooth animations) |
| **QA & Performance Verifier** | `Gemini Carbon (High)` | BFS solvability audit, 1,000-step undo hash fuzz, deadlock accuracy, `npm test && npm run build`, red-line audit (`base: './'`, pixelRatio cap, no shadows, clean `dispose()`, zero offline CDN) |

## 6-Phase Pipeline
1. **Phase 0 — Framing & Contracts (Faz 1 Scope):** Write `PROMPT.md`, `SPEC.md`, `BRIEF.md`, shared config (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`), and active-only `src/contracts/types.ts`.
2. **Phase 1 — Playable Vertical-Slice Prototype *(STOP BOUNDARY FOR THIS SPRINT)*:**
   - Pure TS rules engine + `mulberry32` + snapshot undo/restart + Endless spawn & deadlock detection.
   - Real BFS solver validating all 5 curated Rush Hour × 2048 puzzles and powering the HUD `Hint` button.
   - Scandinavian-modern Three.js r187 scene with `InstancedMesh` grid tiles & merge sparks, canvas-textured ceramic tops, glowing top-center exit gate, clamped `dt`, visibility pause, full `dispose()`.
   - Procedural offline Web Audio SFX + safe-area minimal HUD + swipe/keyboard controls.
   - Automated `node:test` verification + clean `tsc && vite build`.
3. **Phase 2 — Core Feel & Level Expansion (Roadmap):** Uncoached playtest tuning (slide easing, micro-hitstop on merge, trail dust, wood resonance), 30+ solver-graded puzzle levels, daily seeded Endless board, par move medals (1–3 stars).
4. **Phase 3 — Production Polish & Art Direction (Roadmap):** Custom beveled GLB frame & ambient baked AO, tactile haptic mapping (`@capacitor/haptics`), subtle daylight gradient sky dome, accessibility colorblind glyph mode, animated tutorial ghost hand on Level 1.
5. **Phase 4 — Native Packaging & Optimization (Roadmap):** Promote into Capacitor 7 shell, verify offline-first compliance (App Store Guideline 4.2), `appStateChange` pause integration, iOS/Android safe-area device matrix, draw-call/bundle audit.
6. **Phase 5 — Soft Launch & Telemetry (Roadmap):** Store metadata, level drop-off balancing, optional rewarded hint / remove-ads IAP integration (`capacitor-in-app-purchases`), final QA gate.

## Non-Negotiable Red-Lines
1. `vite.config.ts` keeps `base: './'`; zero absolute `/assets/...` paths; zero external CDNs or web fonts (100% offline-first).
2. `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` and `renderer.shadowMap.enabled = false`.
3. Every Three.js geometry, material, texture, renderer, timer, and DOM listener has explicit `dispose()`.
4. `src/game/rules/` has zero DOM, Window, or WebGL imports and is 100% deterministic via seeded `mulberry32`.
5. Undo restores the exact serialized state hash (blocks, score, moves, status, RNG state, nextBlockId).
6. All HUD interactive buttons are `>= 44×44 CSS px` inside `env(safe-area-inset-*)` margins on `100dvh` with `touch-action: none`.
7. Do not modify files outside `prototypes/axle-2048/`; do not run `npm install`.
