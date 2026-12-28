import { CubeModel, FACES, inverse, randomScramble } from './cubeLogic.ts';
import type { RubikMove, RubikSnapshot } from './events.ts';

export type MoveSource = 'player' | 'scramble' | 'solve';

export interface QueuedMove {
	move: RubikMove;
	source: MoveSource;
}

/** Everything needed to go on with a cube later. Plain data, so it can be stored as JSON. */
export interface RubikSave {
	history: RubikMove[];
	waiting: QueuedMove[];
	moves: number;
	scrambled: boolean;
}

const SCRAMBLE_LENGTH = 22;
/** How many turns a quick player can be ahead of the picture. */
const MAX_WAITING = 8;

/**
 * One game with the cube: its state, the moves that wait for their turn and what the player may do.
 * It knows nothing about the screen, so it can be tested, saved and restored without one.
 *
 * Moves are made one by one: `next()` takes the first that waits, `finish()` makes it count.
 * `RubikController` shows the turn in between, a test calls one right after the other.
 */
export class RubikGame {
	readonly cube = new CubeModel();
	/** The moves that lead from the solved cube to this one. Played backwards they solve it. */
	#history: RubikMove[] = [];
	#waiting: QueuedMove[] = [];
	#running: QueuedMove | null = null;
	#moves = 0;
	#scrambled = false;

	/** Goes on with `save` if it is usable, otherwise starts with a solved cube. */
	constructor(save: unknown = null) {
		if (!isSave(save)) return;
		this.#history = [...save.history];
		for (const move of save.history) this.cube.apply(move);
		this.#moves = save.moves;
		this.#scrambled = save.scrambled;
		// Turns the player did not wait for are made at once.
		this.#waiting = [...save.waiting];
		while (this.next()) this.finish();
	}

	/** A scramble or solve is running, or waits for the player's last turn to finish. */
	get busy(): boolean {
		return [this.#running, this.#waiting[0]].some((item) => item && item.source !== 'player');
	}

	snapshot(): RubikSnapshot {
		return {
			moves: this.#moves,
			solved: this.cube.isSolved(),
			scrambled: this.#scrambled,
			busy: this.busy,
			queued: this.#waiting.filter(({ source }) => source === 'player').length
		};
	}

	/** A turn by the player. False when it is refused. */
	turn(move: RubikMove): boolean {
		if (this.busy || this.#waiting.length + (this.#running ? 1 : 0) >= MAX_WAITING) return false;
		this.#waiting.push({ move, source: 'player' });
		return true;
	}

	scramble(random: () => number = Math.random): boolean {
		if (this.busy) return false;
		this.#waiting = randomScramble(SCRAMBLE_LENGTH, random).map((move) => ({
			move,
			source: 'scramble'
		}));
		return true;
	}

	/** Undoes everything since the cube was last solved, the scramble included. */
	solve(): boolean {
		if (this.busy) return false;
		// A turn that is still running will be part of the history before the first of these moves.
		const moves = this.#running ? [...this.#history, this.#running.move] : this.#history;
		if (moves.length === 0) return false;
		this.#waiting = [...moves].reverse().map((move) => ({ move: inverse(move), source: 'solve' }));
		return true;
	}

	/** Back to the solved cube at once. */
	reset(): void {
		this.#history = [];
		this.#waiting = [];
		this.#running = null;
		this.#moves = 0;
		this.#scrambled = false;
		this.cube.reset();
	}

	/** The move to make now, or null when none waits. It counts from `finish()` on. */
	next(): QueuedMove | null {
		this.#running ??= this.#waiting.shift() ?? null;
		return this.#running;
	}

	finish(): void {
		if (!this.#running) return;
		const { move, source } = this.#running;
		this.#running = null;
		this.cube.apply(move);

		if (source === 'solve') this.#history.pop();
		else this.#history.push(move);
		if (source === 'player') this.#moves++;

		if (this.#waiting.length > 0) return;
		// Nothing left to undo, however the cube got solved.
		if (this.cube.isSolved()) this.#history = [];
		if (source !== 'player') {
			this.#scrambled = source === 'scramble';
			this.#moves = 0;
		}
	}

	/** Null for a solved cube that nobody turns: there is nothing to go on with. */
	save(): RubikSave | null {
		const waiting = this.#running ? [this.#running, ...this.#waiting] : [...this.#waiting];
		if (this.#history.length === 0 && waiting.length === 0) return null;
		return {
			history: [...this.#history],
			waiting,
			moves: this.#moves,
			scrambled: this.#scrambled
		};
	}
}

const isMove = (data: unknown): data is RubikMove => {
	const move = data as Partial<RubikMove> | null;
	return FACES.includes(move?.face as RubikMove['face']) && typeof move?.prime === 'boolean';
};

const isQueuedMove = (data: unknown): data is QueuedMove => {
	const item = data as Partial<QueuedMove> | null;
	return ['player', 'scramble', 'solve'].includes(item?.source as string) && isMove(item?.move);
};

/** What comes back from the device can be damaged, or written by an older version of the game. */
function isSave(data: unknown): data is RubikSave {
	if (typeof data !== 'object' || data === null) return false;
	const { history, waiting, moves, scrambled } = data as Partial<RubikSave>;
	return (
		Array.isArray(history) &&
		history.every(isMove) &&
		Array.isArray(waiting) &&
		waiting.every(isQueuedMove) &&
		Number.isInteger(moves) &&
		moves! >= 0 &&
		typeof scrambled === 'boolean'
	);
}
