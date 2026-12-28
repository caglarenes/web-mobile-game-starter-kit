import { CELLS, findConflicts, generatePuzzle, type Grid } from './sudokuLogic.ts';

/** Everything needed to go on with a puzzle later. Plain data, so it can be stored as JSON. */
export interface SudokuSave {
	values: Grid;
	solution: Grid;
	/** Cells the player cannot change: the clues and the hints. */
	givens: boolean[];
	elapsedMs: number;
}

/**
 * One game of Sudoku: the board, the clock and what the player may do. It knows nothing about the
 * screen, so it can be tested, saved and restored without one. `SudokuController` draws it.
 */
export class SudokuGame {
	readonly #holes: number;
	#values: Grid = [];
	#solution: Grid = [];
	#givens: boolean[] = [];
	#conflicts: Uint8Array = new Uint8Array(CELLS);
	#solved = false;
	#elapsedMs = 0;

	/** Goes on with `save` if it is usable, otherwise starts a new puzzle. */
	constructor(save: unknown = null, options: { holes?: number } = {}) {
		this.#holes = options.holes ?? 46;
		if (isSave(save)) this.#start(save);
		else this.newGame();
	}

	/** 81 digits, 0 = empty. */
	get values(): Readonly<Grid> {
		return this.#values;
	}

	/** 1 for every cell whose digit repeats in its row, column or box. */
	get conflicts(): Readonly<Uint8Array> {
		return this.#conflicts;
	}

	get solved(): boolean {
		return this.#solved;
	}

	get seconds(): number {
		return Math.floor(this.#elapsedMs / 1000);
	}

	isGiven(cell: number): boolean {
		return this.#givens[cell] ?? false;
	}

	newGame(): void {
		const { puzzle, solution } = generatePuzzle(this.#holes);
		this.#start({ values: puzzle, solution, givens: puzzle.map((v) => v !== 0), elapsedMs: 0 });
	}

	/** Writes 1..9 or erases with 0. False when the cell cannot be changed or already reads so. */
	write(cell: number, digit: number): boolean {
		if (this.#solved || !(cell in this.#values) || this.#givens[cell]) return false;
		if (!isDigit(digit) || this.#values[cell] === digit) return false;
		this.#values[cell] = digit;
		this.#check();
		return true;
	}

	/**
	 * Writes one correct digit, locks it like a clue and returns its cell. `preferred` comes first
	 * if it needs one, then any empty cell, then a wrong one. Null when nothing is left to give.
	 */
	hint(preferred = -1, random: () => number = Math.random): number | null {
		if (this.#solved) return null;
		const wrong = [...this.#values.keys()].filter((i) => this.#values[i] !== this.#solution[i]);
		const empty = wrong.filter((i) => this.#values[i] === 0);
		const pool = empty.length > 0 ? empty : wrong;
		const cell = wrong.includes(preferred) ? preferred : pool[Math.floor(random() * pool.length)];
		if (cell === undefined) return null;
		this.#values[cell] = this.#solution[cell]!;
		this.#givens[cell] = true;
		this.#check();
		return cell;
	}

	/** Moves the clock, which stops when the puzzle is solved. */
	advance(ms: number): void {
		if (!this.#solved) this.#elapsedMs += ms;
	}

	/** Null once the puzzle is solved: there is nothing left to go on with. */
	save(): SudokuSave | null {
		if (this.#solved) return null;
		return {
			values: [...this.#values],
			solution: [...this.#solution],
			givens: [...this.#givens],
			elapsedMs: Math.round(this.#elapsedMs)
		};
	}

	#start({ values, solution, givens, elapsedMs }: SudokuSave): void {
		this.#values = [...values];
		this.#solution = [...solution];
		this.#givens = [...givens];
		this.#elapsedMs = elapsedMs;
		this.#check();
	}

	#check(): void {
		this.#conflicts = findConflicts(this.#values);
		this.#solved = !this.#values.includes(0) && !this.#conflicts.includes(1);
	}
}

const isDigit = (value: unknown): boolean =>
	Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 9;

/** What comes back from the device can be damaged, or written by an older version of the game. */
function isSave(data: unknown): data is SudokuSave {
	if (typeof data !== 'object' || data === null) return false;
	const { values, solution, givens, elapsedMs } = data as Partial<SudokuSave>;
	return (
		[values, solution, givens].every((list) => Array.isArray(list) && list.length === CELLS) &&
		values!.every(isDigit) &&
		solution!.every((digit) => isDigit(digit) && digit !== 0) &&
		!findConflicts(solution!).includes(1) &&
		givens!.every(
			(given, i) => typeof given === 'boolean' && (!given || values![i] === solution![i])
		) &&
		Number.isFinite(elapsedMs) &&
		elapsedMs! >= 0
	);
}
