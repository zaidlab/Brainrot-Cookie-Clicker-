# Brainrot Cookie Clicker — Technical Architecture

## Core Design

**Brainrot Cookie Clicker** is a classic Cookie Clicker game built on a modular Three.js + TypeScript + Android Portrait PWA foundation. The central experience revolves around one enormous sculpted 3D bakery-toy chocolate chip cookie, backed by passive buildings, clicking and building upgrades, Golden Cookie events, achievements, Prestige/Ascension, offline cookie production, and persistent local saving.

## Directory Structure

```text
public/
  icon.svg, pwa-192x192.png, pwa-512x512.png, pwa-maskable-512x512.png, apple-touch-icon.png
src/
  App.tsx                     # Portrait shell composing 3D cookie stage, HUD, tab bar, drawers
  config/
    gameConfig.ts             # Pricing curves, golden cookie tuning, prestige divisor, offline cap
  data/
    schemas.ts                # Data-driven schemas for buildings, upgrades, achievements, buffs
    buildings.ts              # 8 classic-tier brainrot buildings (Doomscroll Cursor -> Mewing Wizard Tower)
    upgrades.ts               # Clicking, building 2x, and global flavor upgrades
    achievements.ts           # Milestone achievements (+2% global milk CPS each)
    goldenCookies.ts          # Weighted Frenzy, Click Frenzy, and Lucky effects
  core/
    eventBus.ts               # Typed pub/sub bus decoupling systems, 3D scene, and UI
    gameStore.ts              # Central observable state + deterministic economy/prestige selectors
    gameKernel.ts             # System coordinator and action facade
    system.ts                 # GameSystem lifecycle interface (init, update, dispose)
  systems/
    inputSystem.ts            # Tap dispatch, keyboard Space support, Android haptics
    clickSystem.ts            # CPC calculation and tap crediting
    economySystem.ts          # 1x / 10x / Max building purchases and upgrade unlocks
    idleSystem.ts             # Continuous CPS accumulation and active buff pruning
    goldenCookieSystem.ts     # Timed Golden Cookie spawns, expiry, and buff/payout resolution
    achievementSystem.ts      # Reactive milestone evaluation
    prestigeSystem.ts         # Aura Shard calculation and Ascension reset flow
    audioSystem.ts            # Procedural Web Audio crunch, chimes, and fanfares
    persistenceSystem.ts      # Versioned localStorage save/load + offline production calculator
  assets/ & resources/
    modelFactory.ts           # Sculpted 3D giant cookie, glossy chunks, orbiting 3D cursors
    textureFactory.ts         # Procedural baked dough albedo, bump map, and contact shadow
    animationRecipes.ts       # Second-order spring squash-and-stretch physics
    audioRecipes.ts           # Procedural Web Audio synthesis recipes
  scene/
    BrainrotSceneController.ts# Isolated Three.js WebGL stage, raycasting, tilt/squash, software-GL guard
    PopParticles.ts           # Zero-GC InstancedMesh tumbling cookie crumb bursts
  ui/
    components/               # Reusable accessible 48px+ primitives (ActionButton, IconButton, BottomSheet, PWAInstallButton)
    shell/                    # GameViewport, GameHUD, TapPopups, GoldenCookieOverlay, BottomTabBar, ShopDrawer, OfflineEarningsBanner, SettingsSheet
```

## Component Communication

All state lives inside `GameKernel.store`, and independent systems interact strictly via `EventBus` and `GameStore`:

- **Cookie Tap**: 3D raycast in `BrainrotSceneController` → `GameKernel.triggerTap()` → `InputSystem` emits `input:cookie_tapped` → `ClickSystem` calculates CPC (base + flat + `% CPS` upgrades × multipliers × prestige × Click Frenzy), updates `GameStore`, and emits `economy:cookies_earned` → 3D cookie tilts & bursts crumbs, `AudioSystem` plays crunch, `AchievementSystem` checks milestones, `TapPopups` spawns `+N`.
- **Shop Purchases**: `ShopDrawer` dispatches `GameKernel.purchaseBuilding(id, mode)` or `purchaseUpgrade(id)` → `EconomySystem` validates balance & unlocks, updates `GameStore`, emits purchase event → `BrainrotSceneController` updates orbiting Doomscroll Cursors, `AchievementSystem` evaluates unlocks, `PersistenceSystem` schedules auto-save.
- **Golden Cookies & Prestige**: `GoldenCookieSystem` manages spawn/expiry timers and timed buffs; `PrestigeSystem` computes Aura Shards from `lifetimeCookiesBaked` and performs Ascension resets while retaining achievements and permanent multipliers.
- **Offline Production**: On boot, `PersistenceSystem` loads versioned save data, computes elapsed offline time (capped at 8 hours) against base CPS, credits offline cookies, and populates `offlineReport` for `OfflineEarningsBanner`.
