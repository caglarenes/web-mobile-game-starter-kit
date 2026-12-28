# Add a game

![The lobby with its two example games](lobby.jpg)

| Sudoku: 2D with PixiJS | Rubik's cube: 3D with @pixi/3d | Held sideways, in dark mode |
| --- | --- | --- |
| <img src="sudoku.png" width="240" alt="Sudoku on a phone"> | <img src="rubik.png" width="240" alt="Rubik's cube on a phone"> | <img src="sideways.png" width="420" alt="Rubik's cube on a phone held sideways, in dark mode"> |

A game is a folder in `src/lib/games`, a route, and one name in the lobby's list. As an example, here is a complete game in which a dot jumps away when you hit it.

**1. The events.** The game and its buttons only talk through these. `src/lib/games/dot/events.ts`

```ts
export interface DotEvents {
	// buttons -> game
	'dot:restart': void;
	// game -> buttons and labels
	'dot:score': { score: number };
}
```

**2. The game.** Extend `PixiController`. The constructor listens to the buttons, `onInit` builds the scene once, and `onLayout` places it whenever the available space changes. `src/lib/games/dot/DotController.ts`

```ts
import { Graphics, type Application } from 'pixi.js';
import type { EventBus } from '#lib/engine/EventBus.ts';
import { PixiController } from '#lib/engine/PixiController.ts';
import type { DotEvents } from './events.ts';

export class DotController extends PixiController {
	readonly #bus: EventBus<DotEvents>;
	#dot: Graphics | null = null;
	/** Position inside the playfield, 0..1, so it survives a resize. */
	#spot = { x: 0.5, y: 0.5 };
	#score = 0;

	constructor(bus: EventBus<DotEvents>) {
		super();
		this.#bus = bus;
		// `track` undoes the subscription when the player leaves the game.
		this.track(bus.on('dot:restart', () => this.#setScore(0)));
	}

	protected onInit(app: Application): void {
		const dot = new Graphics().circle(0, 0, 36).fill('#2fa36b');
		dot.eventMode = 'static';
		dot.cursor = 'pointer';
		dot.on('pointerdown', () => this.#hit());
		app.stage.addChild(dot);
		this.#dot = dot;
	}

	protected onLayout(): void {
		// `playfield` is the free area between the bars, already inside the safe area.
		const { x, y, width, height } = this.playfield;
		this.#dot?.position.set(x + width * this.#spot.x, y + height * this.#spot.y);
	}

	#hit(): void {
		this.#spot = { x: 0.1 + Math.random() * 0.8, y: 0.1 + Math.random() * 0.8 };
		this.onLayout();
		this.#setScore(this.#score + 1);
	}

	#setScore(score: number): void {
		this.#score = score;
		this.#bus.emit('dot:score', { score });
	}
}
```

**3. The texts.** English first, then every other language. `pnpm check` reports what a translation leaves out. `src/lib/games/dot/messages.ts`

```ts
import { messages } from '#lib/i18n.svelte.ts';

export const t = messages(
	{ title: 'Dot', description: 'Hit it before it gets away', score: 'Score', restart: 'Restart' },
	{
		tr: { title: 'Nokta', description: 'Kaçmadan yakala', score: 'Puan', restart: 'Baştan başla' }
	}
);
```

**4. The lobby tile.** The cover is any SVG or picture. Don't import Pixi in these two files, the lobby loads without it. `src/lib/games/dot/DotCover.svelte`

```svelte
<svg viewBox="0 0 100 70" aria-hidden="true">
	<circle cx="62" cy="34" r="24" fill="#15171c" />
</svg>
```

`src/lib/games/dot/info.ts`

```ts
import type { Game } from '../index.ts';
import DotCover from './DotCover.svelte';
import { t } from './messages.ts';

export const dot: Game = {
	path: '/dot',
	title: () => t().title,
	description: () => t().description,
	color: '#8fd9b6',
	cover: DotCover
};
```

**5. The page.** `GameStage` starts the game, stops it and gives it its space. You provide the bars around it. `src/routes/dot/+page.svelte`

```svelte
<script lang="ts">
	import { onDestroy } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import GameStage from '#lib/components/GameStage.svelte';
	import HudBar from '#lib/components/HudBar.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import { EventBus } from '#lib/engine/EventBus.ts';
	import { DotController } from '#lib/games/dot/DotController.ts';
	import type { DotEvents } from '#lib/games/dot/events.ts';
	import { dot } from '#lib/games/dot/info.ts';
	import { t } from '#lib/games/dot/messages.ts';

	const bus = new EventBus<DotEvents>();
	let score = $state(0);
	bus.on('dot:score', (event) => (score = event.score));
	onDestroy(() => bus.clear());

	// A plain constant, not $state: Pixi objects stay outside Svelte's reactivity.
	const controller = new DotController(bus);
</script>

<GameStage {controller} color={dot.color}>
	{#snippet header()}
		<HudBar title={t().title}><Stat label={t().score} value={score} /></HudBar>
	{/snippet}
	{#snippet footer()}
		<div class="grid px-3 pb-3">
			<Button kind="game" onclick={() => bus.emit('dot:restart')}>{t().restart}</Button>
		</div>
	{/snippet}
</GameStage>
```

**6. The list.** Import `dot` in `src/lib/games/index.ts` and add it to `games`:

```ts
export const games: Game[] = [sudoku, rubik, dot];
```

That's all. It now runs on the web and in both apps, in light and dark mode and in every language.

For something bigger, follow the examples:

- **The game apart from its picture.** `SudokuGame.ts` and `RubikGame.ts` hold the rules and the state, and know nothing about Pixi or the screen. That makes them easy to test, save and reuse. The controller gets such a game, passes the player's input on to it and draws the result. Their tests are in the same folder.
- **Going on later.** Let the game turn itself into plain data and back, and keep that after every move:

  ```svelte
  <script lang="ts">
  	const game = new SudokuGame(readSave('sudoku')); // a new puzzle if there is nothing to go on with
  	const keep = () => writeSave('sudoku', game.save());
  	bus.on('sudoku:state', keep);
  	const controller = new SudokuController(bus, game);
  </script>

  <GameStage {controller} onleave={keep} ...>
  ```

  `onleave` is only needed for what changes without a move, here the clock.

- **Many labels.** When the bars show more than a value or two, collect them in a `hud.svelte.ts` like Sudoku does.
- **Battery.** By default every frame is drawn. If your game stands still most of the time, set `drawOnDemand = true` and call `this.redraw()` after each change, like both examples do.
- **Movement and clocks.** Add a function with `app.ticker.add(...)` and remove it in `onDestroy`. Use `ticker.deltaMS` for movement and `ticker.elapsedMS` for real time.
- **Dark mode.** The canvas background follows by itself. Read `this.theme` when you draw, and recolour in `onTheme()`.
- **A win.** `GameStage` shows its `result` snippet in place of the footer while `won` is true. `WinBanner` is made for it.
- **Sharp lines.** Pass coordinates through `this.snap(...)` to land on whole screen pixels.
- **3D.** `RubikController` shows a `View3D`, lights, a soft shadow that follows the shape of the cube (`shadowMaterial.ts`), an object the player turns by hand (`HandControls.ts`), light motion blur (`MotionBlur.ts`), and how to clean them up.

## Remove an example game

For example Sudoku:

1. Delete `src/lib/games/sudoku` and `src/routes/sudoku`.
2. Remove its import and its name from `src/lib/games/index.ts`.
3. Run `pnpm check`.

`src/lib/games/projection.ts` only serves the two example covers, so it can go with the last of them. If you drop the cube and don't need 3D, also run `pnpm remove @pixi/3d`.
