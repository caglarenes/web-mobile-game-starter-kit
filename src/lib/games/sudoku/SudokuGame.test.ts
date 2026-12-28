import { describe, expect, it } from 'vite-plus/test';
import { SudokuGame, type SudokuSave } from './SudokuGame.ts';

const cells = [...Array(81).keys()];
/** What the storage gives back: the same data, written and read as JSON. */
const stored = (game: SudokuGame): SudokuSave => JSON.parse(JSON.stringify(game.save()));

/** A new game, its solution, and a cell the player has to fill. */
function start() {
	const game = new SudokuGame();
	const { solution } = game.save()!;
	const empty = cells.filter((cell) => game.values[cell] === 0);
	return { game, solution, empty, cell: empty[0]! };
}

function solve({ game, solution, empty }: ReturnType<typeof start>): void {
	for (const cell of empty) game.write(cell, solution[cell]!);
}

describe('writing', () => {
	it('fills, replaces and erases a digit', () => {
		const { game, cell } = start();
		for (const digit of [5, 6, 0]) {
			expect(game.write(cell, digit)).toBe(true);
			expect(game.values[cell]).toBe(digit);
		}
	});

	it('refuses clues, cells outside the board and things that are no digit', () => {
		const { game, cell } = start();
		const before = [...game.values];
		const clue = cells.find((i) => game.isGiven(i))!;
		expect(game.write(clue, 0)).toBe(false);
		expect(game.write(-1, 5)).toBe(false);
		expect(game.write(81, 5)).toBe(false);
		for (const digit of [-1, 10, 1.5, NaN]) expect(game.write(cell, digit)).toBe(false);
		expect(game.values).toEqual(before);
	});

	it('marks a digit that repeats, until it is gone', () => {
		const { game, cell } = start();
		const row = cells.slice(cell - (cell % 9), cell - (cell % 9) + 9);
		game.write(cell, game.values[row.find((i) => game.isGiven(i))!]!);
		expect(game.conflicts[cell]).toBe(1);
		game.write(cell, 0);
		expect(game.conflicts).not.toContain(1);
	});
});

describe('winning', () => {
	it('is solved by the solution, then the board and the clock stand still', () => {
		const started = start();
		const { game, cell } = started;
		game.advance(1500);
		solve(started);
		expect(game.solved).toBe(true);
		game.advance(5000);
		expect(game.seconds).toBe(1);
		expect(game.write(cell, 0)).toBe(false);
		expect(game.hint()).toBeNull();
	});

	it('is not solved by a full board with a mistake', () => {
		const started = start();
		const { game, solution, cell } = started;
		game.write(cell, (solution[cell]! % 9) + 1);
		solve({ ...started, empty: started.empty.slice(1) });
		expect(game.values).not.toContain(0);
		expect(game.solved).toBe(false);
	});
});

describe('hints', () => {
	it('gives the chosen cell and locks it', () => {
		const { game, solution, empty } = start();
		const cell = empty[7]!;
		expect(game.hint(cell)).toBe(cell);
		expect(game.values[cell]).toBe(solution[cell]);
		expect(game.write(cell, 0)).toBe(false);
	});

	it('corrects the chosen cell when it is wrong', () => {
		const { game, solution, cell } = start();
		game.write(cell, (solution[cell]! % 9) + 1);
		expect(game.hint(cell)).toBe(cell);
		expect(game.values[cell]).toBe(solution[cell]);
	});

	it('fills empty cells before it corrects a wrong one, and solves the puzzle in the end', () => {
		const { game, solution, empty, cell } = start();
		game.write(cell, (solution[cell]! % 9) + 1);
		const given = empty.map(() => game.hint());
		expect(given.at(-1)).toBe(cell);
		expect(new Set(given).size).toBe(empty.length);
		expect(game.solved).toBe(true);
	});
});

describe('saving', () => {
	it('goes on where the player stopped', () => {
		const { game, cell, empty } = start();
		game.write(cell, 5);
		game.hint(empty[3]);
		game.advance(65_400);
		const next = new SudokuGame(stored(game));
		expect(next.values).toEqual(game.values);
		expect(next.seconds).toBe(65);
		expect(cells.map((i) => next.isGiven(i))).toEqual(cells.map((i) => game.isGiven(i)));
		next.write(cell, 6);
		expect(game.values[cell]).toBe(5);
	});

	it('keeps no solved puzzle', () => {
		const started = start();
		solve(started);
		expect(started.game.save()).toBeNull();
	});

	it('starts a new puzzle when the save is damaged', () => {
		const good = stored(start().game);
		const clue = good.givens.indexOf(true);
		const bad: unknown[] = [
			null,
			'text',
			[],
			{},
			{ ...good, values: good.values.slice(1) },
			{ ...good, values: good.values.map(String) },
			{ ...good, values: good.values.with(clue, 0) },
			{ ...good, solution: good.solution.with(0, good.solution[1]!) },
			{ ...good, givens: undefined },
			{ ...good, elapsedMs: null },
			{ ...good, elapsedMs: -1 }
		];
		for (const save of bad) {
			const game = new SudokuGame(save);
			expect(game.seconds).toBe(0);
			expect(game.solved).toBe(false);
			expect(game.values.filter((digit) => digit === 0)).toHaveLength(46);
		}
	});
});
