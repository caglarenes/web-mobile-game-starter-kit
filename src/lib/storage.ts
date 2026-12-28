/**
 * Settings and unfinished games, kept between visits. Without storage (private mode) they last
 * until reload. A phone that runs out of space may clear this, so progress that must never get
 * lost needs another place. See "How it works" in README.
 */
const PREFIX = 'web-mobile-game-template:';

export function readSetting(key: string): string | null {
	try {
		return window.localStorage.getItem(PREFIX + key);
	} catch {
		return null;
	}
}

export function writeSetting(key: string, value: string): void {
	try {
		window.localStorage.setItem(PREFIX + key, value);
	} catch {
		/* storage unavailable */
	}
}

/** What `writeSave` kept of a game, or null. Check it: an older version may have written it. */
export function readSave(game: string): unknown {
	try {
		return JSON.parse(readSetting(`save:${game}`) ?? 'null');
	} catch {
		return null;
	}
}

/** Keeps a game as JSON. Null when there is nothing to go on with. */
export function writeSave(game: string, save: object | null): void {
	writeSetting(`save:${game}`, JSON.stringify(save));
}
