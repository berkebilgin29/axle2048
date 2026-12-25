# Axle 2048 · Faz 2–4 architecture

Stage A defines the contracts and build settings. The modules and behavior below are the implementation plan for Stages B and C. Phase 1 remains playable during the transition.

## Ownership

| Owner | Paths | Responsibility |
| --- | --- | --- |
| A · Architecture | `src/contracts/`, `package.json`, `vite.config.ts`, this document | Pure TypeScript contracts, test discovery, relative assets, ES2020 build and ES module workers |
| B · Rules | `src/game/rules/`, `tests/rules/` | Deterministic slide, spawn, undo, restart, BFS and level validation |
| B · Matches | `src/game/matches/`, `tests/matches/` | Match identity and lifecycle, mode mapping, daily selection, difficulty policy and terminal facts |
| B · Progression | `src/game/progression/`, `tests/progression/` | Profile parsing and migration, settings defaults, star grading, reward ledger, cosmetic catalog, chests and match settlement |
| B · Solver | `src/game/solver/`, `src/workers/solver.worker.ts`, `tests/solver/` | Pure request handler, search limits and worker entry point |
| C · Integration | `src/main.ts`, `src/platform/`, `tests/platform/` | Application lifecycle, storage adapter, worker client, input, pause, teardown and haptics |
| C · Presentation | `src/ui/`, `src/style.css`, `index.html`, `src/audio/`, `src/scene/`, `tests/ui/`, `qa/visual/` | HUD, settings, results, accessible controls, feedback, rendering and frame measurements |

Import new contracts from `src/contracts/index.ts`. Its `GameMode` is exactly `puzzle | daily | ranked | practice`. Existing callers import `types.ts` directly and still pass `'endless'` to the engine, HUD, app and scene. That file keeps the compatible `GameMode` and names the four-mode subset `ActiveGameMode`. Do not expose a fifth mode in new menus or summaries.

Keep the active mode on the match. Map puzzle and daily to the puzzle engine, ranked and practice to the seeded endless engine. This preserves the existing exit, spawn and restart branches. Use the match mode for policy and display, and the engine state for moves and events. Never infer ranked eligibility from an endless board. The rules, matches, progression and solver core take plain data and do no storage, clock, DOM, WebGL or native I/O.

## Match and solver protocol

1. The app supplies a unique string `matchId` for each new match, including restart, retry, level change and mode change. Keep it through moves and undo. Capture the UTC `YYYY-MM-DD` date once at daily start. Stage B derives the seed, board, title and solver-verified par from that key offline. Midnight never changes an active board or its reward key.
2. Stage C creates one module worker with `new Worker(new URL('../workers/solver.worker.ts', import.meta.url), { type: 'module' })` from `src/platform/solverClient.ts`. Use a monotonically increasing numeric `requestId` per client. Replace the pending request before posting. Send only the two IDs, current assist profile and a snapshot of the playing puzzle or daily board with blocks, grid size, exit column and mode.
3. Stage B validates the board, maps daily to puzzle for BFS and echoes both IDs and the profile on every reply. Return the explored count. On `ok`, return the first direction and shortest path length **including** that swipe, with null reason. On `capped`, `unsolvable` or `error`, return null direction and remaining moves plus a reason. Only an exhausted search proves unsolvability. A cap or failure must leave play available.
4. Accept a reply only while playing and while the client has a pending request. Its `matchId` must match both the pending request and the current match. Its `requestId` must match the pending request, and its profile must still be active. Drop all other replies, including errors, without clearing a newer spinner or hint. Clear the pending request before updating the HUD so each reply is consumed once.
5. Invalidate pending and displayed hints on a changed board, undo, profile change, pause, match replacement, terminal transition or disposal. A second request supersedes the first even on the same board. On worker failure retire the affected client, clear its pending state and allow retry. Remove listeners and terminate the worker on disposal. No synchronous BFS fallback on the UI thread.

## ProfileV2 storage and migration

Stage C owns one writer for `axle_2048_profile`. Keep the key stable across schema versions so an older app can detect a newer save. Stage B supplies a pure decoder, defaults and reducers. Treat parsed JSON as untrusted data.

- **Missing profile.** Start at version 2 with zero counters, empty progress and claims, and both default cosmetics unlocked. Default to sound on, haptics on, reduced motion off, standard assistance, Nordic Oak and Matte Ceramic. Import `axle_2048_muted_v1` as muted only for `'1'`. Preserve the finite positive integer part of `axle_2048_best_endless_v1` in `stats.legacyBestEndlessScore`. Phase 1 allowed undo, so this score grants no ranked record, tile, trophies or claims. Save once after validation and leave both legacy keys intact. A valid profile always takes precedence.
- **Version 2.** Validate counters, enum values, known IDs, date keys and claim payloads. Deduplicate collections by stable ID or key. Keep the best 1–3 stars per level ID. Fall back to an unlocked default for an invalid selection. Never replay grants while loading claims.
- **Higher version.** Inspect the version before normalizing any fields. Leave the original bytes untouched and expose safe in-memory defaults with `readOnlyLock: true`. Block all writes, migration, reset, removal, autosave and reward commits for the session. Show that progress cannot be saved. Keep the lock in the adapter as well as the runtime view. Recheck the stored version before each write to catch an upgrade by another tab.
- **Unreadable or unsupported data.** Preserve the original, use a locked session and surface the save failure. A read exception is distinct from a missing key. If a write fails, keep the last committed profile and allow retry of the same operation. Never persist the runtime lock or report an uncommitted reward as saved.

## Settlement and anti-farming

Stage B settles a match once from authoritative terminal facts. Stage C passes the result to the HUD and never computes grants from animations, screen openings or button taps. A restart or early exit before completion sets `abandoned: true`. Pausing alone never settles a match.

| Mode | Eligibility and durable identity |
| --- | --- |
| Puzzle | On a win, store the maximum stars by stable level ID and record completion once. Award only newly reached star tiers using `puzzle:<levelId>:star:<tier>` for each tier. A jump from one to three earns tiers two and three only. |
| Daily | On the first win for the captured date, record the date and claim `daily:<dateKey>`. Replays, changed seeds and date rollback cannot repeat that grant. |
| Ranked | Require a natural deadlock after at least one changed move, without hints, undo or restarts within the run. Count the completed match once and update score and tile maxima. Award only first crossings of configured score thresholds using `ranked:<threshold>`. |
| Practice | Allow experimentation and undo. Never grant progress, ranked records, stars, trophies or chests. |

Abandoned, invalid and duplicate settlements have `antiFarmEligible: false` and zero deltas. A replay with no new grant also pays zero. `starsEarned` is the increase in stored puzzle stars. `trophiesDelta` is the sum of newly accepted claims. Keep thresholds and amounts in Stage B policy. Match IDs guard against duplicate callbacks, while durable claim keys guard against replay across matches.

For a chest, require the trophy threshold and an unclaimed `chest:<id>` key matching the item's unlock condition. Grant the cosmetic once with zero trophy delta. Themes and finishes change appearance only. They never alter rules, RNG, solver priority, assistance or rewards.

Check each key against `claimedRewards` and the pending batch before applying it. Persist the updated ledger, progress, settings, stats and unlocks together in one profile replacement. Repeating a claim is a no-op. Keep reward state outside undo snapshots. These checks prevent accidental repeat payouts offline and do not authenticate a device clock or edited storage.

## Implementation checklist

### Stage B

- [ ] Exercise all four mode mappings, daily determinism across UTC midnight, seeded undo and restart, and BFS par for every shipped puzzle.
- [ ] Test worker success, cap, exhausted search and invalid input with echoed IDs, profile and explored counts.
- [ ] Test fresh and repeated migration, malformed data, higher versions, duplicate claims, star improvements, repeated dates, ranked thresholds, abandonment, practice and chest eligibility.

### Stage C

- [ ] Replace boot-time and interactive main-thread BFS with prevalidated par data and worker hints. Test out-of-order replies, identical request IDs across matches, undo, pause, worker failure and disposal.
- [ ] Wire the single storage writer. Verify zero writes or removals under lock, a version change before save, quota failure and retry. Keep the full game usable offline.
- [ ] Connect settings, accessible 44 CSS px minimum touch targets, safe-area layout, pause on backgrounding, reduced motion, mute and haptics. Dispose listeners, timers, audio, scene resources and worker.
- [ ] Measure the busiest merge frame across all passes against `DRAW_CALL_BUDGET` with at most 80 draws, 150,000 triangles and pixel ratio 2. Keep shadows off and instance repeated geometry.
- [ ] Run `npm test` and `npm run build`. Serve the production build under a relative subpath and verify the module worker loads and returns hints offline.
