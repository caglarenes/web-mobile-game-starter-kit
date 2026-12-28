# Instructions for AI assistants

A starter kit for games on the web, Android and iOS. Svelte draws the menus and buttons, PixiJS draws the game, and Capacitor wraps the same build into apps. [docs/how-it-works.md](docs/how-it-works.md) explains the folders and the design.

## Commands

- `pnpm dev`: development server on http://localhost:5173
- `pnpm ready`: format, lint, types, tests and build. Run it before you say that something is done
- `pnpm format`: fixes the format
- `pnpm cap:sync`: copies a new build into `android/` and `ios/`

Look at visible changes in a browser, in a narrow and a wide window, in light and dark mode.

## Read before you write

These match the installed versions, your memory may not:

- PixiJS: `node_modules/pixi.js/skills/pixijs/SKILL.md`
- PixiJS 3D: `node_modules/@pixi/3d/skills/pixijs-3d/SKILL.md`. It is not Three.js and not the older `pixi3d` package
- Svelte and SvelteKit: https://svelte.dev/llms.txt
- Vite+ (`vp`): https://viteplus.dev/llms.txt
- [docs/add-a-game.md](docs/add-a-game.md) before you add or remove a game

## Rules

- Never put Pixi objects in `$state`. Only plain data crosses the `EventBus`, between the game's controller and its Svelte buttons.
- `src/lib/engine` knows neither Svelte nor Capacitor, ads or any game.
- The lobby loads no graphics code: don't import Pixi in a game's `info.ts`, `messages.ts` or cover.
- Keep a game's rules in a class without Pixi, like `SudokuGame.ts`, and test them there.
- Every text goes into a `messages.ts`, in every language of `src/lib/i18n.svelte.ts`. `pnpm check` reports missing ones.
- Use colour names such as `bg-paper` and `text-ink`, not values, so that dark mode works.
- Call native plugins only behind the checks in `src/lib/platform`, and import them there on demand.
- Free what you create: listeners through `track()`, the rest in `onDestroy`.
- The build loads `info.ts` and `messages.ts` without a browser to write the page texts, so don't use `window` or `document` at their top level.
- SvelteKit 3 has no `svelte.config.js`: its options are in `vite.config.ts`. The alias is `#lib`, not `$lib`.
