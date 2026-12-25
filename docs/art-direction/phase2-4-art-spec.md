# Axle 2048 — Phase 2–4 art direction / Stage C handoff

Status: proposed implementation target, not a claim that Phase 1 already passes. Reference: `qa/visual/captures/phase1/gameplay-390x844.png`. All measurements are CSS pixels unless marked world units (wu). The game remains offline, portrait-first and playable with existing rules.

## Phase 1 visual audit

- **Composition / ergonomics — critical:** at 390×844, the right side of the mode selector, counters, right block and Sound control is cut off. The board is zoomed beyond the viewport. The target bottom and crown meet the dock; subtitle overlays the target. Frame the *entire* playable board and gate inside a reserved rectangle between HUD and dock; do not fix only the HUD overflow.
- **Oak:** frame reads as a flat tan bar; edge breaks and wood direction are not discernible at play size. The existing side rails use box geometry, not a visible chamfer. Give rails a broad, continuous bevel and restrained long grain; avoid high-frequency noise.
- **Recessed track:** large beige grid lines dominate; near-equal tile and grout values and absent contact cues make the board read as flat printed squares. Show a darker inner lip and soft baked contact occlusion, while keeping cell boundaries secondary.
- **Blocks / numerals:** central “2” and “32” are legible and weighty, but the 2 face is pale and indistinct from the board; its bevel is muddy. Size and contrast must survive every value, finish, theme and projection, including 1024+. Preserve text hierarchy over material decoration.
- **Axis indicators:** horizontal arrows are faint; target has an upward double chevron but its downward axis indication is replaced by a crown. Show both ends for every axis-locked block, including target; mark the exit separately so direction of winning is not confused with legal movement.
- **Target / gate:** gold is distinctive, but the small dark crown is close to the bottom dock, and the large flat yellow gateway reads as a solid barrier. Make a visible opening with two slim posts and a small notched threshold; echo the target crown at the gate. Keep the path visible through it.
- **Lighting / polish:** the scene is evenly beige with broad washed-out faces, and the near block feels oversized relative to the top rail. Introduce soft cool/warm light separation, a stable orthographic-like perspective, consistent edge highlights and restrained contact shading. The intended finish is tactile, calm Scandinavian toy design, not glossy casino gold.

## Composition, geometry and lighting

- Fit board **outer frame and gate** in the usable rectangle between top HUD and bottom instruction/dock, with 12 px clear space to each edge. Calculate projected bounds after every resize and safe-area change, including narrow 360×780; fit the existing perspective camera by distance/FOV and target, never crop gameplay to preserve size. Reserve layout first; no interactive HUD, instruction or banner may cover a tile, crown or gate. Maintain >= 8 px gaps between HUD groups.
- Reference geometry: `CELL_SIZE = 1 wu`, block height `0.48`, frame thickness `0.34`. Replace boxy rails with rounded/beveled shared geometry: bevel width **0.055 wu**, depth **0.045 wu**, 3 bevel segments; external corner radius **0.12 wu**. Align grain along each rail, including rotated side UVs. Reuse geometries/materials and merge static frame parts where material permits.
- Track tile top is **0.10 wu below** rail top; define this from actual top-surface coordinates rather than shifting an already recessed tile by a further 0.10. Inner lip darker than tile, 0.04–0.06 wu wide; baked gradient contact edge 0.025–0.04 wu wide, 12–18% opacity. Keep grout 0.035–0.05 wu wide. Grooves are subtle surface markings, not navigational rails or obstacles.
- Keep `renderer.shadowMap.enabled = false`, DPR `Math.min(devicePixelRatio, 2)`, existing ACES filmic tone mapping, exposure **1.00**. Starting light rig: hemisphere sky `#FFF8EC`, ground `#B7A897`, intensity **1.10**; key directional `#FFF3DE`, intensity **1.15**, position `(4.8, 10.5, 5.6)`; fill directional `#DBE9F2`, intensity **0.35**, position `(-5.5, 6.2, -3.0)`. No shadow-casting lights, post-processing bloom, network fonts or environment downloads. Tune on device only while retaining contrast acceptance below.
- **Budget:** <= 80 WebGL draw calls for a complete rendered frame in menu, dense gameplay and peak effects, measured after rendering with `renderer.info.render.calls` (sum passes if more than one; no hidden extra passes). Theme/finish swaps add **0 calls** relative to the same board and VFX state; effect pools fit inside the overall 80. Avoid new meshes per tile, particle or swap. Cache and dispose owned textures, materials, geometry and listeners on teardown; pause when hidden.

## Board themes — exact palette tokens

Hex colors are sRGB inputs; apply lighting consistently. Each row is a full palette. All themes share block value colors, target and icon colors below so gameplay identity does not change. Use a single parameterized grain/track canvas per theme; change maps and existing material colors/instance colors, never mesh/material-group count. On change regenerate or retrieve cached textures, set `needsUpdate`, update existing `instanceColor` and dispose superseded non-cached textures.

| Theme ID | Background | Frame base | Frame grain dark / light | Track A / B | Grout | Inner lip | UI surface / ink |
|---|---|---|---|---|---|---|---|
| `nordic_oak` | `#F6F2EA` | `#D6B793` | `#A77E56` / `#F3DEC2` | `#F4EFE6` / `#ECE5D9` | `#C9BBA8` | `#A98F70` | `#FFFCF6` / `#2C241C` |
| `kyoto_slate` | `#E9EEEA` | `#586761` | `#354540` / `#8C9D92` | `#DCE4DF` / `#CDD8D1` | `#A5B5AC` | `#485B52` | `#F6FAF7` / `#20332B` |
| `terracotta_sun` | `#FAEEE2` | `#B9694D` | `#88432F` / `#E7A080` | `#F4DFCC` / `#EBD0BA` | `#CC9D82` | `#97573F` | `#FFF8F0` / `#42271E` |

Target face `#E3BE55`, body `#A97918`, crown and number `#3C2905`; gate posts `#A97918`, inset `#F3D77F`, notch core `#FFE6A1`. Gate and crown are identifiable by shape in grayscale. Gate is open, 1.04 wu wide, with two 0.07 wu posts and a 0.04 wu threshold; crown glyph above the opening, clear of the travel lane. In endless mode retain existing closed/hidden gate behavior.

## Procedural canvases (`src/scene/textures.ts`)

- Use seeded deterministic drawing and offline system font stack. Generate wood at **512×512**: 18–26 longitudinal, gently varying fibers, 0.7–2 canvas px wide, 8–16% opacity; 2–4 broader streaks at 4–6%. No obvious repeat seam, random knots or strong stripes. Orient UVs with the rail; normal/bump maps are optional only if reused, low amplitude and within budget.
- Reuse existing H **512×256** and V **256×512** top textures. Subtle engraved sliding grooves: two lines along the long axis, inset 9% of short dimension, each a 2 px dark line at 12% followed by a 1 px light line at 12%. Keep clear of numerals, arrows and crown; engravings never imply a second axis.
- Numerals: centered, 800 weight rounded system sans, horizontal/vertical center of face; sizes **116/96/74 canvas px** for 1–2/3/4+ digits as starting values; use `measureText` to shrink until width <= 48% of long axis and <= 70% of short axis. Support values beyond 1024 without overflow. Render after grain/grooves and maintain a mostly uniform patch behind glyphs. Calculate WCAG relative luminance against the *lightest/darkest local rendered face*, including gradient, tint, tone mapping and finish: **>= 4.5:1 for every numeral**, even though large text has a lower permitted WCAG threshold. Adjust face or glyph colors per value when necessary; do not assume existing white-on-blue or gradient palettes pass. Screenshot sampling is a practical check, with pixel colors converted from sRGB to linear before ratio calculation.
- Draw **both** axis-end chevrons `< >` or `^ v`, centered at 12%/88% of the long axis, stroke **10 canvas px**, rounded joins, 3:1 minimum contrast against adjacent face at final render. Keep >= 12 canvas px clear from number and crown. Target has both `^` and `v`; place a recognizable three-point crown as a compact 40×28 px glyph offset to one side of the number, without obscuring arrows. Crown and number each >= 4.5:1; do not use color alone to mark target.
- Target shimmer: a narrow clipped highlight across the crown only, warm `#FFF2BA`, opacity 0→0.38→0 over **700 ms**, once every **4 s**; pause when hidden. Repaint only the cached target canvas at <= 15 Hz while active, set texture `needsUpdate`, no new texture/material/mesh per frame. Preserve dark crown silhouette and text contrast throughout. With reduced motion, use a static highlight.
- Gate notch glow: paint a warm `#FFE6A1` inner highlight on existing gate material/texture, with emissive `#E5A02E`, intensity **0.20–0.32** over a **2.4 s** sine cycle; no bloom or extra light. Stop animation when hidden; static midpoint under reduced motion. Distinguish notch edges from the open path at all times.

## Tile finishes — cosmetic, zero P2W

Apply the following `MeshStandardMaterial` settings to existing block face/body materials, with shared cached canvases or a canvas variant as required; no geometry/group/mesh additions or draw-call changes. These finishes affect appearance only: same size, collision, value, controls, timings, hints and rewards. Target crown, axis marks and value remain unchanged. No cosmetic is required to progress.

| Finish ID | roughness | metalness | map treatment |
|---|---:|---:|---|
| `matte_ceramic` | 0.82 | 0.00 | Even base; deterministic fine speckle <= 4% opacity |
| `brushed_porcelain` | 0.52 | 0.00 | Fine aligned brush streaks 1 px, <= 5% opacity, below glyphs |
| `glazed_stone` | 0.30 | 0.00 | Broad, static diffuse highlight <= 8% opacity; no mirror or animated sparkle |

Check rendered label contrast after applying finish, not merely source hex values. Selection persists locally and remains available offline. Switching theme/finish must not reset board state, move count or selection; actual unlock and pricing are outside this art spec.

## Motion and VFX

All time values are wall-clock visual durations. Pool effects, cap active particles and reuse materials; effects must not block input or alter rules. Under reduced motion replace shake, hit-stop and pulsing with a static 100 ms highlight; preserve game outcomes.

| Event | Specification |
|---|---|
| Pointer micro-pull | On pointer down on a valid block, within **50 ms** visually offset along its permitted axis by `min(pointerDelta × 0.12, 0.06 wu)`; no perpendicular displacement. On release/cancel or rejected input return in **120 ms** ease-out. This is render-only; no state changes before validated move; honor existing swipe threshold. |
| Collision | At a visual collision, squash along travel axis to **0.94**, stretch perpendicular in plane to **1.03**, then return to 1.0 over **140 ms** ease-out; keep block centered and constrained inside board. A blocked move gets a smaller **0.97** squash and **100 ms** return. |
| Merge | Freeze **visual movement only** for **35 ms** once at merge contact; input may queue per existing behavior, and rule state, event ordering and real-time clock must not duplicate or stall. Resume and animate merge scale 1→1.08→1 over **180 ms**. Emit **12** pooled instanced golden sparks `#F2C85B` / `#FFF0B0`, life **350–550 ms**, initial radial speed **0.7–1.2 wu/s**, gravity **2.0 wu/s²**. Reuse existing `sparkInstanced`, cap global particles at 96. |
| Slide dust | At movement start/end, emit **4** instanced low-opacity puffs `#D6C5AC`, 0.05–0.11 wu, opacity max **0.22**, life **220–320 ms**. Pool separately if needed; 1 instanced draw call maximum, never one mesh per puff. |
| Shockwave | One pooled horizontal ring at merge, `#F4D47C`, radius **0.12→0.65 wu** over **240 ms**, opacity **0.45→0**, depthWrite false; reuse one mesh/geometry, no bloom. |
| Camera | Merge only: seeded damped offset, peak **0.025 wu**, **180 ms**, exponential decay; return exactly to base pose and never disturb picking coordinates. No continuous camera movement during gameplay. |
| Hint | Existing hint arrow pulses opacity **0.60–1.00** and scale **1.00–1.08**, period **900 ms**; direction remains unambiguous and arrow never masks a number. Hide immediately when hint clears. |

## HUD and Meta Shell

- Full-height `100dvh`; apply `env(safe-area-inset-*)` plus **12 px** horizontal/top and **12 px** bottom clearance. Layout must recompute on orientation/inset/viewport changes. Each individual interactive control, including each mode segment and bottom tab, has an actual >= **44×44 px** hit box, not merely a 44 px parent. Minimum 8 px separation where possible. Disabled controls remain legible and have a disabled semantic state.
- At both target sizes, no clipping, horizontal scroll, overlap or labels over playfield. Move nonessential subtitle into a reserved strip above dock, max 2 lines, 12–14 px; counters >= 12 px labels and 16 px values, use tabular numerals. Button labels >= 11 px. Normal text >= 4.5:1 against its actual composite background, meaningful icons >= 3:1. Prefer opaque theme UI surfaces where changing 3D backgrounds would break contrast.
- Meta Shell bottom tabs: 56 px high plus safe-bottom inset, >= 44 px per tab, icon 20–24 px and label 11–12 px; selected tab uses filled ink icon plus label and a 2 px accent indicator, not color alone. Shell surface follows theme UI surface, radius 18 px, subtle 1 px border; show a single primary Play CTA. Keep gameplay action dock distinct from menu tabs and reserve layout for both rather than stacking them.
- Menu backdrop: living, existing 3D board rendered behind an opaque/readable content panel; idle camera orbit <= **2°** each direction over **12 s**, decorative tile bob <= **0.025 wu** over **3 s**. No auto-play, no change to saved board, no hit-test interception. Pause hidden and hold still with reduced motion. No extra render pass solely for backdrop; all menu effects remain within the 80-call cap.

## Engineering acceptance

Verify with `qa/visual/phase4-checklist.md`: both viewport captures, all nine theme/finish combinations, real touch and safe insets, contrast and draw-call measurements, reduced motion and lifecycle. Screenshot approval alone cannot establish motion, contrast under all states, touch size, or device performance. Respect `base: './'` and relative asset paths; no remote dependencies.
