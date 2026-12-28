import {
	Container,
	Graphics,
	Rectangle,
	Text,
	TextStyle,
	type Application,
	type ApplicationOptions,
	type FederatedPointerEvent,
	type Ticker
} from 'pixi.js';
import type { EventBus } from '#lib/engine/EventBus.ts';
import { PixiController } from '#lib/engine/PixiController.ts';
import { PALETTES } from './colors.ts';
import type { SudokuEvents, SudokuSnapshot } from './events.ts';
import type { SudokuGame } from './SudokuGame.ts';
import { CELLS, SIZE, colOf, rowOf, sameUnit } from './sudokuLogic.ts';

type DigitStyle = 'given' | 'entered' | 'onSelected' | 'error';

const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MAX_BOARD = 720;
const MARGIN = 12;

/**
 * Draws a `SudokuGame` on the Pixi canvas and passes the player's taps on to it.
 * Input arrives from the Svelte HUD over the EventBus; state goes back as plain snapshots.
 */
export class SudokuController extends PixiController {
	/** Nothing on the board moves by itself. */
	protected override readonly drawOnDemand = true;
	readonly #bus: EventBus<SudokuEvents>;
	readonly #game: SudokuGame;
	/** The marked cell, -1 for none. Belongs to the picture, not to the game. */
	#selected = -1;
	#lastSecond = -1;

	// --- scene (Pixi objects, created in onInit, owned by this class only) ---
	#scene: {
		board: Container;
		cells: Graphics;
		grid: Graphics;
		digits: Text[];
		styles: Record<DigitStyle, TextStyle>;
	} | null = null;
	/** Cell boundaries 0..9 along each axis, in board-local CSS px, snapped to physical pixels. */
	#edges: number[] = Array.from({ length: SIZE + 1 }, (_, i) => i);
	#boardSize = 9;

	constructor(bus: EventBus<SudokuEvents>, game: SudokuGame) {
		super();
		this.#bus = bus;
		this.#game = game;

		this.track(bus.on('sudoku:input', ({ digit }) => this.#input(digit)));
		this.track(bus.on('sudoku:erase', () => this.#input(0)));
		this.track(bus.on('sudoku:hint', () => this.#hint()));
		this.track(bus.on('sudoku:new-game', () => this.#newGame()));
		this.track(
			bus.on('sudoku:move-selection', ({ dRow, dCol }) => this.#moveSelection(dRow, dCol))
		);
		this.#refresh();
		this.#emitTime();
	}

	protected override applicationOptions(): Partial<ApplicationOptions> {
		// Snap sprites (the digit textures) to whole physical pixels: no half-pixel blur on text.
		return { roundPixels: true };
	}

	protected onInit(app: Application): void {
		const colors = PALETTES[this.theme];
		const style = (fontWeight: '600' | '700', fill: string) =>
			new TextStyle({ fontFamily: FONT, fontWeight, fill });
		// Shared by all 81 digits: one fontSize or fill write updates every cell.
		const styles: Record<DigitStyle, TextStyle> = {
			given: style('700', colors.given),
			entered: style('600', colors.entered),
			onSelected: style('700', colors.onSelected),
			error: style('700', colors.error)
		};

		const board = new Container({ label: 'board', eventMode: 'static', cursor: 'pointer' });
		const cells = new Graphics();
		const grid = new Graphics();
		board.addChild(cells, grid);

		const digits: Text[] = [];
		for (let i = 0; i < CELLS; i++) {
			const text = new Text({ text: '', style: styles.given, anchor: 0.5, eventMode: 'none' });
			digits.push(text);
			board.addChild(text);
		}

		board.on('pointerdown', this.#onBoardPointerDown);
		app.stage.addChild(board);
		this.#scene = { board, cells, grid, digits, styles };

		// Tapping outside the board clears the selection.
		app.stage.eventMode = 'static';
		app.stage.hitArea = app.screen;
		app.stage.on('pointerdown', this.#onStagePointerDown);

		app.ticker.add(this.#tick);
	}

	protected override onDestroy(app: Application): void {
		app.ticker.remove(this.#tick);
		app.stage.off('pointerdown', this.#onStagePointerDown);
		const scene = this.#scene;
		this.#scene = null;
		if (!scene) return;
		// Texts first (they listen to the styles), then the shared styles nobody owns.
		scene.board.destroy({ children: true });
		for (const style of Object.values(scene.styles)) style.destroy();
	}

	#newGame(): void {
		this.#game.newGame();
		this.#selected = -1;
		this.#refresh();
		this.#emitTime();
	}

	// ------------------------------------------------------------------ input

	#onStagePointerDown = (e: FederatedPointerEvent): void => {
		if (e.target !== this.app?.stage) return;
		this.#select(-1);
	};

	#onBoardPointerDown = (e: FederatedPointerEvent): void => {
		if (!this.#scene) return;
		const p = this.#scene.board.toLocal(e.global);
		const col = this.#cellAt(p.x);
		const row = this.#cellAt(p.y);
		if (row < 0 || col < 0) return;
		this.#select(row * SIZE + col);
	};

	/** Row/column index under a board-local coordinate, using the snapped cell edges. */
	#cellAt(v: number): number {
		const edges = this.#edges;
		if (v < edges[0]! || v >= edges[SIZE]!) return -1;
		for (let i = 0; i < SIZE; i++) if (v < edges[i + 1]!) return i;
		return -1;
	}

	#select(index: number): void {
		if (this.#selected === index) return;
		this.#selected = index;
		this.#refresh();
	}

	#moveSelection(dRow: number, dCol: number): void {
		if (this.#selected < 0) {
			this.#select(40); // centre cell
			return;
		}
		const row = (rowOf(this.#selected) + dRow + SIZE) % SIZE;
		const col = (colOf(this.#selected) + dCol + SIZE) % SIZE;
		this.#select(row * SIZE + col);
	}

	#input(digit: number): void {
		if (this.#game.write(this.#selected, digit)) this.#refresh();
	}

	#hint(): void {
		const cell = this.#game.hint(this.#selected);
		if (cell === null) return;
		this.#selected = cell;
		this.#refresh();
	}

	// ------------------------------------------------------------------ state

	/** The game or the selection has changed: tells the HUD and draws the board. */
	#refresh(): void {
		const { values, conflicts, solved } = this.#game;
		const digitCounts = Array.from({ length: 9 }, () => 0);
		for (const v of values) if (v) digitCounts[v - 1]!++;

		const snapshot: SudokuSnapshot = {
			empty: values.filter((v) => v === 0).length,
			conflicts: conflicts.reduce((n, v) => n + v, 0),
			solved,
			hasSelection: this.#selected >= 0,
			selectedEditable: this.#selected >= 0 && !this.#game.isGiven(this.#selected),
			digitCounts
		};
		this.#bus.emit('sudoku:state', snapshot);
		this.#draw();
	}

	#tick = (ticker: Ticker): void => {
		// Real time: `deltaMS` is capped at 100 ms per frame, so the clock would lag at low frame rates.
		// The ticker is stopped while the page is hidden (PixiController), so background time is not counted.
		this.#game.advance(ticker.elapsedMS);
		if (this.#game.seconds !== this.#lastSecond) this.#emitTime();
	};

	#emitTime(): void {
		const { seconds } = this.#game;
		this.#lastSecond = seconds;
		this.#bus.emit('sudoku:time', { seconds });
	}

	// ------------------------------------------------------------------ rendering

	protected onLayout(): void {
		const scene = this.#scene;
		if (!scene) return;
		const { x, y, width, height } = this.playfield;
		const available = Math.min(width, height) - MARGIN * 2;
		// Everything is placed on the physical pixel grid (this.snap), so lines and cell edges
		// stay razor sharp at any DPR, including fractional ones like 2.8125.
		const size = this.snap(Math.max(SIZE * 18, Math.min(MAX_BOARD, available)));
		const cell = size / SIZE;

		this.#boardSize = size;
		this.#edges = Array.from({ length: SIZE + 1 }, (_, i) => this.snap(i * cell));
		scene.board.position.set(this.snap(x + (width - size) / 2), this.snap(y + (height - size) / 2));
		scene.board.hitArea = new Rectangle(0, 0, size, size);

		const fontSize = Math.round(cell * 0.58);
		for (const style of Object.values(scene.styles)) {
			if (style.fontSize !== fontSize) style.fontSize = fontSize;
		}

		const edges = this.#edges;
		for (let i = 0; i < CELLS; i++) {
			const c = colOf(i);
			const r = rowOf(i);
			scene.digits[i]?.position.set(
				(edges[c]! + edges[c + 1]!) / 2,
				(edges[r]! + edges[r + 1]!) / 2 + cell * 0.02
			);
		}

		this.#drawGrid(scene.grid);
		this.#draw();
	}

	protected override onTheme(): void {
		const scene = this.#scene;
		if (!scene) return;
		const colors = PALETTES[this.theme];
		for (const name of ['given', 'entered', 'onSelected', 'error'] as const) {
			scene.styles[name].fill = colors[name];
		}
		this.#drawGrid(scene.grid);
		this.#draw();
	}

	#drawGrid(grid: Graphics): void {
		const colors = PALETTES[this.theme];
		const g = grid.clear();
		const size = this.#boardSize;
		const edges = this.#edges;
		const cell = size / SIZE;
		// Whole physical pixels: ~1 CSS px thin lines, ~6% of a cell for box lines.
		const thin = Math.max(1, Math.round(1 / this.hairline)) * this.hairline;
		const thick = Math.max(2, Math.round((cell * 0.06) / this.hairline)) * this.hairline;

		for (let n = 1; n < SIZE; n++) {
			if (n % 3 === 0) continue;
			const p = this.snap(edges[n]! - thin / 2);
			g.rect(p, 0, thin, size).rect(0, p, size, thin);
		}
		g.fill(colors.thinLine);

		for (let n = 0; n <= SIZE; n += 3) {
			const p = n === 0 ? 0 : n === SIZE ? size - thick : this.snap(edges[n]! - thick / 2);
			g.rect(p, 0, thick, size).rect(0, p, size, thick);
		}
		g.fill(colors.thickLine);
	}

	#draw(): void {
		const scene = this.#scene;
		if (!scene) return;

		const colors = PALETTES[this.theme];
		const cells = scene.cells.clear();
		const edges = this.#edges;
		const { values, conflicts } = this.#game;
		const sel = this.#selected;
		const selValue = values[sel] ?? 0;

		cells.rect(0, 0, this.#boardSize, this.#boardSize).fill(colors.board);

		for (let i = 0; i < CELLS; i++) {
			const value = values[i] ?? 0;
			let color: string | null = null;

			if (sel >= 0) {
				if (sameUnit(i, sel)) color = colors.peer;
				if (selValue && value === selValue) color = colors.sameDigit;
			}
			if (conflicts[i] && !this.#game.isGiven(i)) color = colors.conflict;
			if (i === sel) color = conflicts[i] ? colors.selectedConflict : colors.selected;

			if (color !== null) {
				const c = colOf(i);
				const r = rowOf(i);
				cells
					.rect(edges[c]!, edges[r]!, edges[c + 1]! - edges[c]!, edges[r + 1]! - edges[r]!)
					.fill(color);
			}

			const { styles } = scene;
			const style =
				i === sel
					? styles.onSelected
					: conflicts[i]
						? styles.error
						: this.#game.isGiven(i)
							? styles.given
							: styles.entered;

			const text = scene.digits[i]!;
			text.text = value ? String(value) : ''; // no-op when unchanged
			if (text.style !== style) text.style = style; // re-render only on a real change
		}
		this.redraw();
	}
}
