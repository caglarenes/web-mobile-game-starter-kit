import { describe, expect, it } from 'vite-plus/test';
import type { RubikMove } from './events.ts';
import { RubikGame, type RubikSave } from './RubikGame.ts';

const U: RubikMove = { face: 'U', prime: false };
const R: RubikMove = { face: 'R', prime: false };
const back = (move: RubikMove): RubikMove => ({ ...move, prime: !move.prime });

/** Makes up to `count` of the waiting moves, as the picture would. */
function play(game: RubikGame, count = Infinity): RubikGame {
	while (count-- > 0 && game.next()) game.finish();
	return game;
}
const scrambled = () => {
	const game = new RubikGame();
	game.scramble();
	return play(game);
};
const picture = (game: RubikGame) =>
	game.cube.cubies.map(({ pos, rot }) => [...pos, ...rot].join());
/** What the storage gives back: the same data, written and read as JSON. */
const stored = (game: RubikGame): RubikSave => JSON.parse(JSON.stringify(game.save()));

describe('turning', () => {
	it('counts a turn when it is finished', () => {
		const game = new RubikGame();
		game.turn(R);
		expect(game.snapshot()).toMatchObject({ moves: 0, solved: true, queued: 1 });
		play(game);
		expect(game.snapshot()).toMatchObject({ moves: 1, solved: false, queued: 0, busy: false });
	});

	it('lets a quick player be eight turns ahead', () => {
		const game = new RubikGame();
		const taken = Array.from({ length: 10 }, () => game.turn(U));
		expect(taken.filter(Boolean)).toHaveLength(8);
		game.next(); // running now, but not finished
		expect(game.turn(U)).toBe(false);
		game.finish();
		expect(game.turn(U)).toBe(true);
	});

	it('hands out the same move until it is finished', () => {
		const game = new RubikGame();
		game.turn(U);
		game.turn(R);
		expect(game.next()).toBe(game.next());
		game.finish();
		expect(game.next()?.move).toEqual(R);
	});
});

describe('scrambling and solving', () => {
	it('locks the cube until the scramble is done, and starts the count at 0', () => {
		const game = new RubikGame();
		game.turn(R);
		play(game);
		game.scramble();
		expect(game.busy).toBe(true);
		expect(game.turn(U)).toBe(false);
		expect(game.scramble()).toBe(false);
		expect(game.solve()).toBe(false);
		play(game);
		expect(game.snapshot()).toMatchObject({
			moves: 0,
			scrambled: true,
			busy: false,
			solved: false
		});
	});

	it('solves the scramble and what the player did after it', () => {
		const game = scrambled();
		game.turn(U);
		play(game);
		game.turn(R);
		game.next(); // still turning when the player asks for the solution
		game.solve();
		game.finish();
		play(game);
		expect(game.snapshot()).toMatchObject({ solved: true, moves: 0, scrambled: false });
		expect(game.save()).toBeNull();
	});

	it('has nothing to solve on a solved cube, however it got there', () => {
		const game = new RubikGame();
		expect(game.solve()).toBe(false);
		game.turn(R);
		game.turn(back(R));
		play(game);
		expect(game.solve()).toBe(false);
	});

	it('knows a win: the player solved a scramble', () => {
		const game = scrambled();
		for (const move of stored(game).history.toReversed()) {
			game.turn(back(move));
			play(game);
		}
		expect(game.snapshot()).toMatchObject({ solved: true, scrambled: true, moves: 22 });
	});

	it('is solved at once by a reset, even in the middle of a scramble', () => {
		const game = new RubikGame();
		game.scramble();
		play(game, 5);
		game.next();
		game.reset();
		expect(game.next()).toBeNull();
		expect(game.snapshot()).toMatchObject({
			solved: true,
			moves: 0,
			scrambled: false,
			busy: false
		});
	});
});

describe('saving', () => {
	it('goes on where the player stopped', () => {
		const game = scrambled();
		game.turn(U);
		play(game);
		const next = new RubikGame(stored(game));
		expect(picture(next)).toEqual(picture(game));
		expect(next.snapshot()).toEqual(game.snapshot());
		next.solve();
		expect(play(next).snapshot().solved).toBe(true);
	});

	it.each([0, 1, 11, 21])('finishes a scramble the player left after %i turns', (count) => {
		const game = new RubikGame();
		game.scramble();
		play(game, count);
		game.next();
		const next = new RubikGame(stored(game));
		expect(next.snapshot()).toMatchObject({ scrambled: true, moves: 0, busy: false });
		game.finish();
		expect(picture(next)).toEqual(picture(play(game)));
	});

	it.each([0, 1, 11, 21])('finishes a solution the player left after %i turns', (count) => {
		const game = scrambled();
		game.solve();
		play(game, count);
		game.next();
		const next = new RubikGame(stored(game));
		expect(next.snapshot()).toMatchObject({ solved: true, scrambled: false, busy: false });
		expect(next.save()).toBeNull();
	});

	it('keeps nothing of a solved cube', () => {
		expect(new RubikGame().save()).toBeNull();
	});

	it('starts with a solved cube when the save is damaged', () => {
		const good = stored(scrambled());
		const bad: unknown[] = [
			null,
			7,
			[],
			{},
			{ ...good, history: 'R U' },
			{ ...good, history: [{ face: 'X', prime: false }] },
			{ ...good, history: [null] },
			{ ...good, waiting: [{ move: U, source: 'nobody' }] },
			{ ...good, waiting: [null] },
			{ ...good, moves: 1.5 },
			{ ...good, scrambled: 1 }
		];
		for (const save of bad) {
			expect(new RubikGame(save).snapshot()).toMatchObject({
				solved: true,
				scrambled: false,
				moves: 0
			});
		}
	});
});
