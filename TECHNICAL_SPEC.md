# CHROMA CIRCUIT — Technical Specification, Implementation Roadmap & QA

**Versi:** 1.0 · 18 Desember 2026  
**Pendamping:** `GAME_DESIGN.md` (GDD) dan `AGENTS.md`. Dokumen ini adalah spesifikasi teknis, bukan source game yang telah diuji. Nilai gameplay bersumber dari GDD; semua angka performa adalah target, bukan hasil benchmark.

## 1. Platform dan dependency

| Komponen | Pilihan | Tujuan |
|---|---|---|
| Build | Vite + TypeScript strict + npm | Static bundling, dev HMR, lockfile |
| Render | Three.js WebGLRenderer, WebGL2 | 3D scene, camera, material, mesh, glTF |
| Physics | @dimforge/rapier3d-compat | WASM collision, kinematic capsule, shape/ray casts |
| UI | TypeScript + HTML/CSS, tanpa SPA dependency wajib | Semantic DOM, HUD overlay, menus, accessibility |
| Audio | Web Audio API + original audio assets | Mixing SFX/music, spatial effects |
| State | Typed domain model + command/event queue | Deterministic logic, testability |
| Tests | Vitest, Playwright Test, ESLint | Domain, integration, frontend flows |
| Persistence | localStorage versioned JSON | Settings, local stats; offline; no network dependency |
| Deploy | Vercel static frontend (atau hosting static pilihan user) | Build artifacts dist; tidak perlu backend offline |

Reasoning: Three.js cocok untuk arena 3D yang asetnya procedural/GLB dan shader cat custom. Rapier menghindari collision manual kompleks. Pure TS dengan DOM UI meminimalkan coupling antara simulasi dan framework; React boleh untuk UI jika repo sudah memakainya, tapi jangan letakkan transform tiap frame di React state. **Cek dokumentasi versi dependency yang terinstal; jangan memakai API lama tanpa verification.** 

Untuk repo baru:
```bash
npm create vite@latest . -- --template vanilla-ts
npm install
npm install three @dimforge/rapier3d-compat
npm install -D @types/three vitest @playwright/test eslint typescript-eslint
npx playwright install chromium
```
Gunakan scaffold hanya dalam repo kosong atau dengan izin, dan Node LTS yang memenuhi engines paket Vite yang dipilih. Commit lockfile. Scripts package.json target:
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  }
}
```
Tambahkan ESLint config, tsconfig, vite.config, playwright.config; pastikan script tidak diklaim tersedia sampai terkonfigurasi. Hindari copy package.json parsial menimpa dependencies. Bila repo existing pakai pnpm/yarn, pertahankan package manager tersebut dan sesuaikan command.

## 2. Struktur repository yang direkomendasikan

```text
chroma-circuit/
├── AGENTS.md
├── GAME_DESIGN.md
├── TECHNICAL_SPEC.md
├── README.md
├── ASSETS.md
├── CHANGELOG.md
├── package.json / lockfile
├── tsconfig.json
├── vite.config.ts
├── index.html
├── public/
│   ├── icon/                  # logo asli
│   └── assets/                # GLB, audio, textures berlisensi
├── src/
│   ├── main.ts                # init/menu/error boundary
│   ├── app/
│   │   ├── AppController.ts   # screen transitions / lifetime
│   │   ├── AppState.ts
│   │   └── SettingsStore.ts
│   ├── domain/
│   │   ├── types.ts
│   │   ├── commands.ts
│   │   ├── events.ts
│   │   ├── rng.ts
│   │   ├── config/
│   │   │   ├── tuning.ts
│   │   │   ├── weapons.ts
│   │   │   └── modes.ts
│   │   ├── Match.ts
│   │   ├── PaintGrid.ts
│   │   ├── PaintSurface.ts
│   │   ├── Score.ts
│   │   ├── Relay.ts
│   │   ├── Combat.ts
│   │   ├── Movement.ts
│   │   └── Spawn.ts
│   ├── simulation/
│   │   ├── FixedStep.ts
│   │   ├── GameSession.ts
│   │   ├── PhysicsAdapter.ts
│   │   ├── BotController.ts
│   │   ├── NavGraph.ts
│   │   ├── InputBuffer.ts
│   │   └── Systems.ts
│   ├── maps/
│   │   ├── spireGardens.ts
│   │   ├── reservoirArray.ts  # P1
│   │   ├── training.ts
│   │   ├── mapSchema.ts
│   │   └── buildMap.ts
│   ├── render/
│   │   ├── Renderer.ts
│   │   ├── ArenaView.ts
│   │   ├── CharacterView.ts
│   │   ├── CameraRig.ts
│   │   ├── PaintRenderer.ts
│   │   ├── ProjectileView.ts
│   │   ├── VfxPool.ts
│   │   ├── Minimap.ts
│   │   └── material/
│   ├── input/
│   │   ├── KeyboardMouse.ts
│   │   └── PointerLock.ts
│   ├── audio/
│   │   └── AudioManager.ts
│   ├── ui/
│   │   ├── screens/
│   │   ├── Hud.ts
│   │   ├── i18n.ts
│   │   └── styles.css
│   └── debug/                 # only dev/test builds
│       ├── DebugPanel.ts
│       └── E2EBridge.ts
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/
```
Tujuan modularitas bukan membuat semua file kosong. Mulai dari M0/M1, tambah file saat digunakan. Domain tidak import Three.js/DOM/Rapier concrete types; gunakan interfaces adaptasi. Simulasi bisa berjalan tanpa WebGL.

## 3. Arsitektur & contract

```mermaid
flowchart TD
    Human[Keyboard / Mouse] --> Commands[Input command buffer]
    AI[Bot decision] --> Commands
    Commands --> Sim[60Hz game simulation]
    Sim --> Phys[Rapier adapter / collisions]
    Phys --> Sim
    Sim --> Paint[PaintGrid: state & area counts]
    Sim --> Match[Match / combat / resources / relay]
    Paint --> Match
    Sim --> Events[Domain events]
    Paint --> View[Three.js scene / paint texture]
    Events --> View
    Events --> Audio[Audio cues]
    Match --> HUD[DOM HUD and minimap]
    Sim --> HUD
    Settings[Settings / local results] --> Sim
    Match --> Settings
```

Illustrative TypeScript interfaces (kontrak desain, bukan copy-paste final; sesuaikan strict type dan tests):
```ts
type Team = "flux" | "ember";
type Owner = 0 | 1 | 2; // neutral/flux/ember
type Vec3 = { x: number; y: number; z: number };
type Phase = "READY" | "PLAYING" | "PAUSED" | "ENDING" | "RESULT";
type WeaponId = "pulse" | "arc" | "prism";
type LifeState = "ACTIVE" | "GLIDE" | "TRANSPORT" | "REBOOTING";
type ModeId = "coverage" | "circuit" | "training";

interface PlayerCommand {
  actorId: number;
  tick: number;
  moveX: number; // -1..1
  moveZ: number; // -1..1
  yaw: number;
  pitch: number;
  fireHeld: boolean;
  aimHeld: boolean;
  glideHeld: boolean;
  jumpPressed: boolean;
  gadgetPressed: boolean;
  abilityPressed: boolean;
  interactPressed: boolean;
}

interface ActorState {
  id: number;
  team: Team;
  control: "human" | "bot";
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  pitch: number;
  grounded: boolean;
  groundSurfaceId: string | null;
  hp: number;
  gel: number;
  charge: number;
  weapon: WeaponId;
  life: LifeState;
  respawnTicks: number;
  protectedUntilTick: number;
  nextFireTick: number;
  nextGadgetTick: number;
  abilityUntilTick: number;
}
interface PaintSurfaceDef {
  id: string;
  // Orthonormal world-space local plane with sizes in meters
  origin: Vec3;
  u: Vec3;
  v: Vec3;
  normal: Vec3;
  widthMeters: number;
  heightMeters: number;
  cellSize: number; // 0.25 m nominal; edge cells may be clipped.
  scoreEnabled: boolean;
  gameplayEnabled: boolean; // true for walkable ground, incl. ramps
  validMask: Uint8Array; // 1=paintable, 0=blocked/hole
  worldLayer: string;
}
interface CoverageSnapshot {
  fluxArea: number;
  emberArea: number;
  neutralArea: number;
  totalArea: number;
  fluxPercent: number;
  emberPercent: number;
  neutralPercent: number;
}
interface MatchSnapshot {
  phase: Phase;
  tick: number;
  remainingTicks: number;
  mode: ModeId;
  seed: number;
  coverage: CoverageSnapshot;
  circuitPoints: Record<Team, number>;
  actors: readonly ActorState[];
}
```
Retain two runtime counters: session simulation tick (includes ready) dan elapsed playing tick (timer, points, respawn/gauge); pause tidak memajukan keduanya. Untuk training, no match timer (ModeId training). Aturan damage/reboot hanya saat playing/training; ready tidak menerima input fire.

**Adapter boundaries:**
- PhysicsAdapter: create/remove kinematic capsule, static colliders, castProjectileSegment, castCameraSphere, queryGroundSurface, computeCharacterMotion, step.
- PaintGrid: applyBrush(surfaceId, centerUv, radius, owner, seed, actorId), sampleOwner(surfaceId, worldPos), queryPadCoverage, getCoverageSnapshot, popDirtyTiles, reset.
- GameSession: start(config), enqueueCommand(), updateFixed(dt), renderSnapshot(), pause/resume(), dispose(). GameSession owns all per-match state, not global mutable singleton.
- Events: shotFired, paintChanged, damage, shutdown, respawn, relayCapture, relayNeutral, overdriveActivated, matchFinished – queue once per simulation tick, UI/audio consume. Event carries actorId/tick/source for de-dup.
- MatchResult immutable JSON: seed/map/mode/elapsedTicks, exact per-team area/points, result, statistics, end reason. Freeze at final tick, persistence once via matchId.
- All persistent settings/stats use separate Store; no renderer dependency.

## 4. Game loop and deterministic ordering

Use requestAnimationFrame for rendering; fixed dt=1/60 s. Wall-time clamp to 0.1 s; max 5 substeps per frame; if max reached discard excess backlog (game time may slow under overload, don't skip simulation or timer). On offline pause/hidden clear accumulator and reset clock (no time catch-up). HUD timer derives remainingTicks / 60, display ceil(seconds) in MM:SS, score data throttled up to 10 Hz. Always render current world projection (interpolation alpha between previous/current transforms; snap on teleport/reboot).

Tick order:
1. Snapshot commands (human and AI), validate/clamp, dedup by actor/tick. Consume one-shot edges once per tick.
2. Update phase/ready; if Ready ends, begin Playing on next tick. Evaluate timers for active mode; do not advance while paused.
3. Sample ground surface ownership, compute movement/resource state, gravity, collision correction, physics step.
4. Handle shooting/ability/gadget from eligible actor; spawn projectile and deduct resources once.
5. Integrate projectile/gadget with swept collision from previous position to next; nearest solid hit wins, apply damage, eligible paint.
6. Batch queued paint changes in stable order (tick, projectile ID, actor ID); update counts and dirty rects for that surface. Small impact events last-write-wins consistent across tests.
7. Resolve damage/health, shutdown/assist awards, respawn state, regen/clamp; newly dead cannot act next tick. For fairness allow shots already emitted in the same tick to resolve (simultaneous).
8. Update relays from paint changes and continuous capture timers. In Circuit Control accumulate 1 point/second per active owned pad (one accrual per complete 60-tick ownership interval, partial interval reset on neutral/change).
9. Advance elapsed tick; if 10800 playing ticks reached or Circuit point threshold, freeze match. At same tick both teams cross 200 → select higher points, then coverage/draw.
10. Publish events + render snapshot. Update dom/hud only when values or presentation timer change.

Use Xorshift32 or comparable seeded PRNG for gameplay spread/AI. Never use unseeded random in game state; keep cosmetics separate. Cross-browser floating point/physics determinism isn't guaranteed, so deterministic tests use same runtime/physics version. If online, server authoritative (P2).

## 5. Paint — implement this correctly FIRST

### 5.1 Logical surfaces, scoring and ownership

- Every paintable walkable planar piece (ground sector, ramp, balcony, pad atop continuous ground) gets a unique surface ID with local axes and extent from map data. Avoid coplanar overlapping scoring surfaces. **Relay pad is a logical mask of cells on a ground surface, not a second scoring surface.**
- Mesh and collider metadata identify surface ID or face mapping. For box geometry paint only designated top planes (optional wall cosmetic render: separate paintable non-score ID in P1). Ramps define plane u/v along true slope and are counted by actual surface area if marked scoreEnabled. Lifts/spawn/no-score walls excluded.
- Allocate Uint8Array per surface (0 neutral/1 Flux/2 Ember), validMask, score weights (Float64Array if partial cells), UV coordinates. Cell size 0.25 m; cells clipped at edges; footprint excluded when occupied by solid obstacle on surface (mask precomputed; use precise cut or mask at cell center consistently). P0 use boxes aligned to grid and fixed polygon bounds where possible. All valid scoring area denominator computed once at map init. 
- For render map, use palette texture representing owners and optional wetness. Score counters in weighted m²; owner change updates old & new counters; repaint same owner doesn't add area/credit. Recount periodically in debug to check drift. If all masks empty, reject map validation (except training which still has paintable plane).
- Collision and scoring are different: props might receive cosmetic splat, never grant area unless explicitly registered scoring. No floor paint accidentally grants points when hitting a wall.
- Floor ownership uses ray/shape ground detection to actual contacted surface, world point projection to u/v, clamped valid cell. Don't sample by XZ alone (vertical layers conflict). Isolated thin paint stripes must not enable glide in air. 

Cell mapping:
```text
local = hitPoint - origin
uMeters = dot(local, u)
vMeters = dot(local, v)
cx = floor(uMeters / cellSize)
cy = floor(vMeters / cellSize)
index = cy * cols + cx
```
Reject out of bounds except epsilon for exactly edge; use consistent row/texture flipY mapping. Use normalized local UV for GPU. For radius brush, bound min/max row and col to touched circle, test each valid center distance to center; allow a deterministic irregular edge mask seeded by shot ID (noise factor e.g. 0.85–1.10 near rim); update affected owner. Clip at surface edge. To paint across adjacent contiguous surfaces, query nearby paintable surfaces, only paint cells reachable to impact along plane/walls; do not paint through walls or upper/lower floors. Same-plane adjacency list per map; gap <epsilon and normal compatible. For Gel Pod, project to surfaces if within radius and line-of-sight (broadphase + deterministic sample tests), bound expensive raycasts. **No global world paint texture** across elevations.

### 5.2 Example reference pseudocode

```ts
function stamp(surface, centerU, centerV, radius, teamOwner, actorId) {
  const changed = [];
  for (const i of boundedBrushCells(surface, centerU, centerV, radius)) {
    if (!surface.validMask[i] || !withinBrush(i, centerU, centerV, radius)) continue;
    const prev = surface.owners[i];
    if (prev === teamOwner) continue;
    surface.owners[i] = teamOwner;
    if (surface.scoreEnabled) {
      const area = surface.cellAreas[i];
      areaCounts[prev] -= area;
      areaCounts[teamOwner] += area;
      creditPaint(actorId, prev, area);
    }
    changed.push(i);
    markTileDirty(surface.id, i);
  }
  return changed;
}
```
Do not call this per render frame. Radius expressed in meters not pixels; compare center positions including clipped edge cell centers. Account personal credits using area/0.25, keep fractional raw and round only displayed stats. GDD credit = +1 per 0.25 m² changed, i.e. +4 per m² (a full nominal cell is **0.0625 m²**; four nominal cells produce one credit); Overdrive gains 1.2 per m². This clarifies scoring granularity without conflating grid size with reward size. Use explicit neutral percentage; if UI rounds each individually, adjust largest remainder for bar labels to total 100.0%; winner compare unrounded integer/fixed-weight or invariant exact area, not displayed percentages. Floating comparisons epsilon 1e-6 m², treat as draw within epsilon.

### 5.3 GPU/render paint

Primary MVP technique: per-surface CanvasTexture/DataTexture ownership map, shader/material overlay blend paint color with existing material; use palette lookup and smooth edge/meniscus cosmetic without changing logical ownership. Use nearest owner sampling for classification and optional cosmetic edge smoothing limited to one cell. Maintain dirty flags; upload changed surfaces max 10–20 Hz, final render flush on result. Larger surfaces split into 64×64 cell chunks if profiling shows full texture uploads costly. Texture dimensions match grid resolution, not 4K. Use no per-splat permanent meshes. Mask holes by validMask if surface polygons cover them; mesh surface mapping correct on all ramps and edges. 
Optional polish: secondary procedural roughness/wetness effect, low freq normal noise, pooled particles, transient decal to show shot immediately before next upload. Cosmetic fading doesn't revert owner; resets only on match restart. Color patterns dynamic, logical owner untouched.
Minimap: render raster from same owners plus layer-specific toggles/ceiling outline, actor markers for own team and enemy only when visible/within reveal radius, relay state. Update max 10 Hz. For results, show ground/balcony tabs and exact totals across all layers. Not an invented image.

### 5.4 Required tests

- 10 m² surface all neutral; set 3 m² Flux, 2 Ember → 30/20/50. 
- Repaint 1 m² Flux→Ember → 20/30/50, and personal repaint credit once. Same team repeat → unchanged.
- Boundary clip, masked props, no-score spawn, wall-only splash, adjacent plane brush, two layers same x/z, ramp true area.
- For 10,000 random seeded brushes, compare incremental area with full recompute; sum invariant; no negative counts.
- Destroy/reset/recreate match → all surface grids reset, previous dirty tiles/credits absent.

## 6. Physics, movement, combat

- Init Rapier async, await before start. Map static collision shapes from same source data as rendering; box colliders for wall/props, convex ramp/polygon or trimesh static geometry as appropriate. Kinematic capsule body using character controller. Configure small offset (e.g. 0.02m), slide, snap-to-ground (0.15–0.25m), step height 0.25m, max climb slope ~35°. Test using installed compatible API. Compute controller displacement, then set next kinematic transform as intended by API. Add explicit gravity/jump, no ground snap while ascending. 
- Use collision groups for world, players, own spawn barrier, projectiles, sensors. Own spawn barrier accessible only to same team capsule; opposing team blocked. Projectile can't cross opponent safety barrier. Use two separate filtered barrier shapes/rules; same team shots must be allowed out of own spawn, not create loophole shooting in.
- Player actors solid or steer separation, but avoid player collision trapping teammates on spawn. If choose no ally collision, document and keep enemies valid hit targets. Spawn occupancy checks choose safe slot; fallback non-overlap location in base. 
- Movement input normalized and camera-relative; use accelerated velocity, not immediate displacement at high rate. Ground/slope normal projection, caps and jumps. Glide changes movement state, not collider dimensions wildly. Prevent leave map by collision/void kill. 
- Aim: cast camera ray from reticle, use hit or distant aim point. Cast muzzle segment toward aim target and only spawn if immediate obstruction correctly produces impact. Use muzzle world transform matching pose; avoid shooting self; never intersect shooter capsule.
- Projectiles: pooled simulation records (id, owner, team, damage, position, velocity, radius, rangeRemaining, expiresTick). Gravity integration, swept sphere cast per fixed step, earliest actor or terrain hit. Friendly actors ignored, world never ignored. If actor hit, apply damage once; if world paintable hit, stamp. Enemy hit protection checked at impact. No loop that damages actors each frame. On zero range expire. 
- Gel Pod: swept ballistic simulation + fuse, explosions check world LOS; one event, max once. Attack-area paint honors valid surfaces above. 
- Combat timeline: use cooldown as float accumulator or fixed-point so rates e.g. 7/s don't drift to 6.67 due to integer rounding. Cap emission per tick reasonably (at most one for rates listed). Deduct cost after successful fire command. Shot travel and damage are independent of FPS. 
- Health/gel/overdrive fixed step rates. Track damage ledger: recent actor damage ≤5s for assist; top contributor except killer gets +25 personal and +10 charge if dealt ≥20 HP. On shutdown award one killer and optional assist, then clear ledger after respawn. Fall/void no killer. Clear effects/shots on match finish.
- Camera smoothing exponential damping (dt-aware), sphere cast radius ~0.2m, target collision; avoid near plane intersection. On camera behind geometry render avatar opacity near distance; do not change collision or aiming logic.

## 7. AI, navigation, balance

Use declarative NavGraph per map with ground/ramp/balcony nodes and radius-safe edges in same physical geometry; lift edges conditional ownership in P1. A* Euclidean heuristic for walking edges; if lift speed makes overestimate, use admissible scaled heuristic or Dijkstra. Path planning max 4 Hz per bot staggered by actor ID; bot decision/perception per difficulty. Character motion uses same command+controller. 
- For paint target, partition scoring surface into 4–6 m bins, estimate neutral/enemy ownership with cell counts/samples. Score target = paintable ratio * role weight + relay urgency + threat/teammate separation - travel distance. Clamp/finite checks. 
- Role assignment balanced and reassessed every 8s (not every tick). Use visible threats via LOS FOV/distance ~22m; no protagonist-only targeting. Aim at walkable surface sampled from waypoints or enemy center with prediction based on visible velocity. Add seeded reaction latency/spread. 
- Bot regen retreat: path to nearest safe own-painted waypoint; if none, paint nearest unpainted surface and then glide. Ensure not idle forever when <cost and no own gel: passive regen then shoot.
- Stuck recovery: record last movement progress; if low progress >1.5s while attempting move, congested target penalized, recalc path; on multiple failures choose safe adjacent node. Void/invalid collision report debug.
- Balance playtest bot-v-bot with 30 seeds per map/weapon mix after base systems. Check side win rate excluding draws around 35–65% early (not evidence of statistical fairness); inspect extreme side differences, spawn-to-hub travel, paint coverage, bot idle/stuck metrics. Manual human playtests for fun (not automated alone).

## 8. Map format & validation

```ts
interface MapDefinition {
  id: string;
  titleKey: string;
  bounds: { min: Vec3; max: Vec3 };
  voidY: number;
  surfaces: PaintSurfaceDef[];
  colliders: ColliderDef[]; // box/ramp, faces, groups
  decor: DecorDef[]; // nonblocking unless collider registered
  spawns: Record<Team, { position: Vec3; yaw: number }[]>;
  nodes: NavNode[];
  edges: NavEdge[];
  relays: RelayDef[]; // pad mask (surfaceId, cells), affected transport ID
  transports: TransportDef[]; // P1
}
```
Generate masks/nav from authored parameters; serialize schema data and load deterministically. Validate unique IDs, exact reference links, non-empty score area, min 4 safe spawns/team, walkable connectivity spawn to all required objectives and balconies using ordinary edges, no isolated required surface, no duplicate overlap same layer, consistent masks/cell area, relay pad owner counts valid, no NaN. Map boundaries, sample route lengths, clearance capsule tests, spawn protection collision.
- Greybox geometry actual cover/ramps first; then procedural art built per map theme. Use instanced mesh for repeated planters/panels/bolts, merged static mesh per material where it makes sense.
- Build visual and physics geometry from same map. Debug overlay draw colliders/masks/nav surfaces and layer IDs; toggle only dev.
- GLB decorative models cannot replace collision blindly. Bounding boxes/convex colliders authored or derived under controlled rule, texture compress if needed. Never reuse existing proprietary game maps.

## 9. UI, input, audio, persistence

States: BOOT → MENU / ERROR → SETUP → LOADING → READY → PLAYING ↔ PAUSED → ENDING → RESULTS. Training entry uses same engine with training config. Distinct transitions should create or dispose session, not accumulate event listeners. Menu always works without gameplay GPU. 
- On renderer init exception (including WebGL2 unsupported), display accessible GPU compatibility panel, explain error, Retry, Settings/Help with hardware acceleration/browser tips. Low settings don't magically fix no WebGL; don't present fake 3D game. Optional 2D top-down fallback P2, not promised. On context lost preventDefault when restore intended, pause, rebuild GPU resources from domain on restoration or allow return menu. 
- Pointer Lock request in click handler, pointerlockchange/error listeners, fallback click-drag camera, clear changes on release. Tab/focus/blur and modal input rules. Use key code (physical) for WASD, remap P1; ignore key repeats edge press. Prevent default Space/Tab only battle when appropriate. 
- Menu touch usable, landscape battle touch explicitly P2; narrow/mobile screens show desktop control recommendation. Don't claim mobile battle supported until shipped. 
- UI subscribe to state projection ≤10 Hz, display HUD update events without flooding DOM. Crosshair/gauge/health labels icon+text. HUD no decorative stats or useless labels. 
- Game results immutable, "Again" creates fresh session. Use DOM `aria-live` sparingly for match lifecycle, not every score update. Settings retained, high-contrast/pattern preference independent of team color.
- Web Audio init/resume on Start or audio toggle. Separate master/music/sfx gain; positional panning, max simultaneous SFX, recycle nodes. Pause audio when paused/hidden. No sound asset downloaded from original game.
- Save versioned localStorage `chroma.settings.v1`, `chroma.stats.v1`, `chroma.tutorial.v1`; JSON schema validates values, fallback on error. Max 10 match summaries. Use storage try/catch, no PII, no auth. MatchResult persistence idempotent by unique matchId.
```ts
type Settings = {
  version: 1;
  master: number; music: number; sfx: number; // 0..1
  sensitivity: number;
  invertY: boolean;
  horizontalFov: number;
  quality: "low" | "medium" | "high";
  reducedMotion: boolean;
  teamPattern: boolean;
  language: "id" | "en";
};
```

## 10. Performance & resilience (measurement targets)

| Metric | Release target (P0/P1) |
|---|---|
| Desktop medium, 1080p, 4v4 | Median ≥60 FPS pada PC dengan GPU modern yang diuji, p95 frame ≤25 ms |
| Low preset, 720p GPU integrated | Stabil ≥30 FPS di perangkat uji yang dicatat |
| Cold load assets | <8 MB compressed target P0, <20 MB P1, ukur actual Network; Rapier WASM termasuk |
| Draw calls | ≤150 normal camera, ≤220 worst-case target |
| Triangles visible | ≤250k medium, ≤100k low |
| Projectiles live | Cap 256 (max emit × TTL + margin; log dropped shots, avoid reachable cap); pool |
| Cosmetic particles | 250 low / 600 medium / 1200 high, drop oldest cosmetic |
| Paint | ~55k cells untuk 3.456 m² full ground @0,25m + balcony/ramp, arrays compact; ≤20 uploads/s per dirty surface (target) |
| Persistence | <100KB settings+stats |
| Lifecycle | 10 rematches without growing active listeners/RAF/actors/disposed GPU objects |

*Target provisional; catat CPU/GPU, browser/version, DPR, resolution, preset, scene dan seed, actual min/median/p95*.
- Limit DPR Low 1.0, Medium 1.25, High 1.75 (cap via measured actual dpr); shadows 512/1024/2048; low disables cast shadows and postFX; medium no expensive bloom, high optional.
- Geometry instance+batch reuse, frustum culling, small textures, efficient color shader. Avoid allocating Vector3/maps each tick; prealloc temporary arrays and typed grids. Use requestIdleCallback only cosmetics/assets when available; critical simulation fixed step on main thread. 
- No full-grid scans each frame: incremental stats, dirty tiles, bin summaries, batch minimap. 
- Physics casts broadphase, actor cap, bot stagger. Cache map collisions. 
- Dispose all meshes/materials/textures you own, audio nodes, listeners, physics world/controllers, RAF. Shared asset cache refcounts or explicit App lifetime. 
- Use DevTools Performance, renderer.info, custom debug timing over 30s after warmup. Profile software GPU separately and do not label it representative. 
- Guard invalid dt, NaN transforms, null surface IDs, invalid asset URLs, storage corrupt. Recover UI and return menu; log useful error (no private data). Assets missing: procedural fallback if possible; if essential, fail specific error rather than endless loading.

## 11. Milestones — coding execution checklist

### M0 — project/toolchain & boot [P0]
- [ ] Inspect repo, package lock/runtime/docs, record initial assumptions and original asset scope.
- [ ] TypeScript strict, tooling scripts, minimal DOM menu + accessible loading/error panel. Vite preview production.
- [ ] Initialize Rapier + Three renderer; debug simple mesh + resize/dispose. Handle loss/unsupported context. Tests menu and forced GPU failure.
- [ ] Gate: build success, menu works even GPU unsupported, on GPU supported simple moving scene shows, no uncaught exception.

### M1 — vertical slice: arena + player + spray paint [P0]
- [ ] Build Spire Gardens greybox: ground, covers, spawns, distinct upper layers, ramp collision. Nav path data authored with map.
- [ ] Player capsule controller WASD/jump/ADS, mouse aim + fallback, camera collision, pause and clear inputs.
- [ ] PaintGrid + plane world-to-local mapping + render textures + true area counters.
- [ ] Pulse projectile hit and paint; gel depletion and recharge/glide; minimap.
- [ ] Test collision/walls, two-layer stamp, area repaint, own vs enemy movement; debug overlay performance.
- [ ] Gate: player can walk, jump, spray, visibly paint and overwrite, recover gel; no score fake; score test passes headlessly.

### M2 — combat + bots + match rules [P0]
- [ ] Implement health, damage, shutdown/reboot, protection, Gel Pod, Overdrive, stats.
- [ ] Seven bots, fair input, role/path, retreat/refill, difficulty Casual/Standard; no world clipping.
- [ ] Timer 180s, Ready, pause, End state, results from coverage, rematch, human join one stable slot.
- [ ] Integration tests for 4v4 complete matches with seeded AI; validate score invariant and no actors out of bounds.
- [ ] Gate: complete 3 consecutive real-time matches; result agrees domain; no bot stuck >5s without recovery; shutdown/reboot functioning.

### M3 — art, UX, tutorial [P0]
- [ ] Original procedural character models, animations, readable materials/lighting, greenhouse props, paint effects, custom HUD/menu/logo.
- [ ] Training tasks, settings, audio original assets, resize, accessible menu, reduced-motion and color patterns.
- [ ] Result minimap real paint snapshot, VFX/SFX tuning; no fake feature placeholders. 
- [ ] Gate: playtest 1280×720 and 1920×1080; core game polished not wireframe; read all labels, no major overlap.

### M4 — harden + P0 release candidate
- [ ] Unit/integration/E2E tests; 10 rematch/lifecycle tests and missed pointer lock/GPU cases.
- [ ] Profile medium/low real GPU, tune pools and paint updates. Check production preview; valid routes and assets.
- [ ] Run scripts, verify full match, docs README controls/deploy/troubleshooting and ASSETS licenses; limitations documented.
- [ ] Gate: all P0 acceptance gates satisfied or explicitly mark not release-ready; only ship dist after verify.

### M5 — relay + new content [P1]
- [ ] Relay pad masks, capture timer/hysteresis, center regen and lifts, animations/UI/bot strategy.
- [ ] Circuit Control scoring, draw conditions, timer, mode selection. 
- [ ] Add Arc Spitter/Prism Lance, difficulty Expert, map Reservoir Array. Test modes/map combinations.
- [ ] Gate: relay changes actual route access, is contested fairly; scoring mode verified; no mandatory route locked.

### M6 — polish & P1 release
- [ ] local progression/challenges (seeded), cosmetics non-power, detailed assets, localized UI id/en.
- [ ] Input rebinding, visual presets and detailed controls; routine performance regression, playtests.
- [ ] Repeat M4 gates on all modes/loadouts/maps and browser matrix; verify production deployment with permission.

### M7 — optional expansion [P2, separate scope]
- [ ] Mobile touch (dual stick bottom zones, separate fire/glide/gadget/ability, safe-area, landscape), gamepad.
- [ ] For online, add dedicated authoritative server (not static-only hosting); see §14. 
- [ ] Replay, map editor, cosmetics/events only after core stability.

## 12. QA test matrix

Add tests with fixtures that can drive simulation directly without DOM or GPU; debug/test-only hooks gated at build time; never ship debug commands.

| ID | Scenario | Expected / layer |
|---|---|---|
| PA-01 | All surfaces neutral | Score 0/0/100; unit |
| PA-02 | Same owner repaint | No score/credit increase; unit |
| PA-03 | Enemy overwrite | Counters transfer, invariant; unit |
| PA-04 | Two layers same x/z | Impact surface only; unit/integration |
| PA-05 | Invalid mask, spawn wall, no-score prop | No false score; unit |
| PA-06 | Edge stamp + ramp | Valid clipping and area weights; unit |
| MV-01 | Diagonal velocity | ≤normal speed (without modifiers); unit |
| MV-02 | Jump/ground/slope | No double jump, valid controller, grounded; integration |
| MV-03 | Wall, cover, fall | No tunneling or clip; appropriate reboot; integration/manual |
| MV-04 | Own/enemy gel | Speed + recharge only own; enemy slow/chip clamp; integration |
| CM-01 | Shot error/low gel | No projectile, no extra cost; unit |
| CM-02 | Fire 7/s at 60 vs variable render FPS | Same fixed step event count; unit |
| CM-03 | Cover intercept | Wall blocks damage/paint behind; integration |
| CM-04 | Friendly hit/protection | No damage; protection ends with attack; integration |
| CM-05 | Shutdown/assist | Event/credit once; correct respawn 4s; unit |
| CM-06 | Gel Pod | One explosion, LOS/falloff, correct cooldown; integration |
| CM-07 | Overdrive | Gauge, duration, modifiers, no charge during effect; unit |
| AI-01 | Navgraph | All required objectives reachable by both sides; integration |
| AI-02 | 4v4 seeded 3 min | Bots act, paint, fight/recover without cheat, match completes; integration |
| AI-03 | Stuck/empty gel | Replan, passive refill/retreat; integration |
| MA-01 | Pause across wall clock | Simulation/remaining ticks/regen frozen; integration/e2e |
| MA-02 | 10800 ticks | Freeze all state, exact area result, no post match paint; unit |
| MA-03 | True tie incl neutral | Draw (not tie based on rounded labels); unit |
| MA-04 | Rematch | All state cleared, settings retained, no event duplication; e2e |
| RE-01 | 65%, >65%, capture for 2.5s | Strict boundary/hysteresis as GDD; unit P1 |
| RE-02 | Pad contested/candidate change | Reset timers correctly, no phantom reward; unit P1 |
| RE-03 | Lift eligibility | Owner only, safe transit finish on switch, cooldown; integration P1 |
| RE-04 | Circuit point limits | Point threshold + tie/timeout conditions; unit P1 |
| UI-01 | Unsupported WebGL | Clear error + menu/retry; e2e |
| UI-02 | Pointer lock reject/release | Fallback/Pause works, no stuck keys, resume; e2e/manual |
| UI-03 | Menu → match → results | Real HUD, correct button transitions, no console errors; e2e |
| UI-04 | Resize/menu keyboard | No clip, readable, focus ring + labels; e2e/manual |
| UI-05 | Corrupt/blocked storage | Defaults, playable, status when unsaved; unit/e2e |
| PF-01 | 10 rematches | No accumulating resources/listeners/frames; integration/manual |
| PF-02 | 30s stress 4v4 | Report target metrics + actual evidence/device; manual |
| AS-01 | Resource provenance | Every distributable external asset documented; manual |
| AS-02 | Build production | Assets resolve, no external source game loads; e2e |

**Playwright strategy:** use local webServer config (Vite test or preview), assertions on accessible DOM roles/test IDs, screenshot capture on failure. Test short match via test config/tick advancement only in test builds; at least one manual full 180s production test. For GPU-capable run, validate scene snapshot and shot+paint ownership state via debug read-only bridge, not solely screenshots. Unit paint correctness is independent from rendering; visual smoke verifies paint visible on mesh. WebGL unavailable in CI: assert error handling, run domain integration, mark 3D render E2E blocked (not silently passed). Use WebGL-capable real browser for approval. 
**Browser matrix:** recent Chrome + Edge desktop, Firefox desktop; Safari macOS if available; note OS/version/device. Check portrait/touch menu and guidance even before P2. FPS targets tied to specific devices, not universal performance guarantee.

## 13. Deployment & handoff

Local:
```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
npm run test:e2e
```
For hosting Vercel static (after user approves deploy): framework preset Vite, install command npm ci, build `npm run build`, output `dist`, root project directory, Node compatible with dependencies. No serverless functions required for offline MVP. Relative/base asset paths correct (Vite base); ensure WASM and GLB/audio MIME types, cache hashed bundle, avoid long cache index.html; optional SPA fallback only if history routes used. HTTPS sensible for public host. Don't store API keys/client secrets; P0 no runtime secrets. No third-party source links used as runtime assets. 
Check public deployment URL after publishing: boot with GPU, menu, training and 180s match (or representative smoke plus local full), no console/network failure, refresh retains settings. If no deployment requested, provide local dist + commands rather than publishing.
Deliverables from coding agent:
- Source repo, lockfile, README (run, controls, modes, supported browsers, limitations/error recovery, deploy instructions).
- GDD and technical spec, CHANGELOG, ASSETS license manifest.
- Tests and test report: pass/fail/skipped, evidence incl actual performance device, screenshots of menu/match/results if available.
- Production build `dist/`, version tag only if requested. List any unimplemented feature, no unsupported multiplayer claims.

## 14. Optional multiplayer architecture — future P2 only

P0/P1 offline; do not implement networking first. When requested:
- Node TypeScript authoritative room server (e.g. WebSocket/Colyseus after official docs check), deployed separately on service supporting persistent WebSockets. Vercel static front-end alone is not room server.
- Shared pure domain rules (commands, match, paint, combat). Server simulation 30–60Hz (benchmark), clients send sequenced input validated for rate, team, tick window. Server computes health, gel, relay, position, score, win, stats; clients never submit scores.
- Snapshots 10–20Hz + reliable paint dirty chunks with surface ID, tile coordinate/version, RLE or similar compact deltas; join/reconnect receives baseline full owner arrays + tick and map hash. Cap message sizes and validate all fields. 
- Client prediction/interpolation for movement/projectile visuals, server reconciliation, no lag-dependent damage exploit. Build lag simulation tests varying RTT, jitter, packet loss/disconnect. Avoid claiming bit-identical client physics.
- Room lifecycle lobby → ready → match → result → destroy; random human session identifiers, game state ephemeral. Auth/room moderation/privacy and server deployment defined in separate approved scope. No real-money systems. Origin checks, rate limits, replay protection; public chat omitted initially.

## 15. Technical references & recommended skills

Official docs checked 18 Desember 2026 (API names/options verify against installed versions):
- Three.js docs: https://threejs.org/docs/ — Renderer, CanvasTexture/DataTexture, Raycaster, InstancedMesh, PerspectiveCamera, GLTFLoader.
- Rapier character controller: https://www.rapier.rs/docs/user_guides/javascript/character_controller/ — use kinematic movement and collision query.
- MDN Pointer Lock API: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API — browser gesture and lock lifecycle.
- Vite static deployment: https://vite.dev/guide/static-deploy.html — build output and preview.
- Playwright assertions: https://playwright.dev/docs/test-assertions — DOM-based E2E tests.
- Additional official references to consult at implementation: https://vitest.dev/guide/ ; https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API ; https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API ; https://vercel.com/docs/frameworks/frontend/vite .

**Skills/capabilities to use if coding environment provides them:** browser control for actual playtest/screenshots; Three.js/WebGL programming; TypeScript; game engine physics/nav; original imagegen/3D asset creation; Playwright/Vitest; profiling; git/version control and Vercel deployment. This project does not require third-party skill installation; the local `AGENTS.md` is the reusable coding-agent instruction. If adopting a skill from a public repo, inspect its content, license and install instructions before executing anything; avoid untrusted scripts or requests for tokens. Prefer official docs.

## 16. Release status template (fill after development)

```md
## Version / commit
- Version:
- Commit:
- Build:

## Verified
- Actual features:
- Tests passed:
- Tests blocked / not run and why:
- Browser/OS/GPU:
- Median / p95 frame time:
- Size:

## Known limitations
- P0 incomplete:
- P1/P2 deferred:
- Bugs:
- Asset/license notes:

## Next milestone
- Task:
- Acceptance:
```

**Do not mark any box done in this spec merely because this file exists.** Implement, test, fix and report evidence. This document captures planned engineering and original game design only.
