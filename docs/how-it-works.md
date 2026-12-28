# How it works

```
.github/workflows/           checks on GitHub
AGENTS.md                    rules for AI assistants, CLAUDE.md points to it
src/
  hooks.server.ts            writes the texts for search engines into every page
  app.css                    colours for light and dark, safe-area helpers, the `sideways` variant
  routes/
    +page.svelte             lobby (loads no Pixi)
    sudoku/  rubik/          one page per game
  lib/
    app.ts                   the name shown in the lobby and page titles, the web address
    seo.ts                   page descriptions, sitemap.xml, robots.txt and llms.txt
    i18n.svelte.ts           the languages
    messages.ts              texts of the lobby and the shared components
    storage.ts               settings and unfinished games
    engine/                  the reusable part, plain TypeScript
      PixiController.ts      starts, resizes, pauses and destroys a Pixi app
      EventBus.ts            typed messages between a game and its buttons
      rendererPreference.ts  WebGL or WebGPU
      resolution.ts          the screen's pixel ratio
      theme.ts               background colour for light and dark
    games/
      index.ts               the list the lobby shows
      sudoku/  rubik/        everything that belongs to one game
    components/              GameStage, HudBar, Stat, WinBanner, Button, setting rows
    state/
      engine.svelte.ts       what the engine reports: open scenes, renderer, last error
      theme.svelte.ts        auto, light or dark
    platform/
      native.ts              vibration, back button, system bars
      ads.svelte.ts          AdMob
      purchases.svelte.ts    App Store and Google Play
android/  ios/               native projects
```

```
 Svelte buttons ── commands ('sudoku:input') ──►  EventBus  ──►  controller (Pixi)  ◄──►  game (rules, state)
 Svelte labels  ◄── snapshots ('sudoku:state') ──  EventBus  ◄──  controller (Pixi)
```

- **Two layers.** The canvas fills the whole screen. The bars lie above it and only their buttons take touches.
- **Pixi stays out of Svelte.** Only plain data crosses the bus. Pixi objects in `$state` would be wrapped in proxies, which is slow and breaks them.
- **The engine stands alone.** `engine/` knows neither Svelte nor Capacitor, ads or any game. `GameStage` is the one place that ties them together.
- **A game exists before its picture.** Its state and its buttons work at once, and it is drawn as soon as the GPU is ready. Nothing pressed in between is lost.
- **Layout is CSS.** `GameStage` measures the free area between the bars and hands it to the controller as `playfield`, so notches, bar heights and rotation need no code in the game. On a phone held sideways the bars move to the right of the game.
- **Leaving a game frees everything.** `destroy()` removes listeners, the scene and the GPU context. The lobby shows the number of open Pixi scenes, which should be 0.
- **Drawing on demand.** The two examples draw a frame only when something has changed, so a board nobody touches costs next to nothing.
- **3D costs what it shows.** The cube's blur is drawn only while a layer turns. It is skipped for players who ask their device for less motion, and switches itself off where it would cost frames.
- **Hidden means paused.** In a background tab, behind another app or under a full-screen ad, the ticker stops, and clocks and animations with it.
- **Sharp on every screen.** The canvas matches the screen's physical pixels exactly, even at fractional pixel ratios.
- **Unfinished games wait for the player.** Both examples store themselves with `storage.ts` after every move, because a phone may end an app without a word. `GameStage` calls `onleave` when the player leaves the game or the app, which keeps the clock too. A save is checked before use, so one that is damaged or comes from an older version starts a new game. It is kept in `localStorage`, which a phone may clear when it runs out of space. That is fine for a puzzle, but progress that must never get lost belongs in [`@capacitor/preferences`](https://capacitorjs.com/docs/apis/preferences) or on a server.
- **WebGL first.** WebGPU can be chosen in the lobby or with `?renderer=webgpu`, and falls back to WebGL where it is missing, for example in many Android WebViews.

## How light it is

| Opened first | Download, compressed |
| --- | --- |
| Lobby | 63 kB |
| Sudoku | 213 kB |
| Rubik's cube | 336 kB |

- **You load what you play.** The lobby contains no PixiJS, a 2D game loads no 3D code, and the web version never fetches the ad and purchase plugins.
- **Little code of its own.** The reusable engine is about 390 lines of TypeScript. Everything together, with both games and the tests, is about 5,000.
- **Small app.** The iPhone app takes about 11 MB on the device, Google's ad library included.
- **Quiet when nothing happens.** The examples draw a frame only when something has changed. For a Sudoku board nobody touches, that brought processor use down from 18% to 4% of a core.
- **Quick to work with.** `pnpm ready` runs every check, all tests and a full build in about three seconds, and in about one second when little has changed.

<sub>Measured in December 2026 with the production build. Processor use and times are from an Apple M5.</sub>

## Notes on the toolchain

Things that differ from older tutorials:

- **No `svelte.config.js`.** SvelteKit 3 is configured in `vite.config.ts`; the build stops if the old file exists.
- **`#lib`, not `$lib`.** The alias is defined under `imports` in `package.json`.
- **Strict TypeScript.** `tsconfig.json` adds the checks that `strict` leaves out. It has no `strict`, because that is the default since TypeScript 7.
- **Vite+.** `vp` is the command behind `pnpm dev`, `build` and `lint`. `pnpm-workspace.yaml` points every package that needs `vite` to the Vite+ core, so there is only one Vite.
- **Lint without type information.** Rules that need types can't read Svelte projects yet ([vite-plus#3476](https://github.com/voidzero-dev/vite-plus/issues/3476)). `pnpm check` finds type errors in all files.
- **New versions wait a day.** pnpm refuses packages younger than 24 hours, because most hacked releases are found by then. Exceptions are listed in `pnpm-workspace.yaml`.
- **"Packages awaiting approval"** after an install is about optional instructions for AI assistants that PixiJS ships. You can ignore it: `AGENTS.md` already points to them.
- **`@pixi/3d`** is the package for PixiJS 8. The older `pixi3d` stops at PixiJS 7.
- **Capacitor's `SystemBars`** replaces the status bar plugin. It also provides the safe-area sizes on Android, where `env()` is unreliable.
- **A Pixi workaround.** `PixiController` binds an empty texture to texture units 16 and up, which silences warnings on some Android GPUs in Pixi 8.24 ([pixijs#12499](https://github.com/pixijs/pixijs/issues/12499)).
