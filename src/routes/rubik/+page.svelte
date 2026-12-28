<script lang="ts">
	import { onDestroy } from 'svelte';
	import { APP_NAME } from '#lib/app.ts';
	import GameStage from '#lib/components/GameStage.svelte';
	import HudBar from '#lib/components/HudBar.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import WinBanner from '#lib/components/WinBanner.svelte';
	import { EventBus } from '#lib/engine/EventBus.ts';
	import RubikControls from '#lib/games/rubik/RubikControls.svelte';
	import { RubikController } from '#lib/games/rubik/RubikController.ts';
	import { RubikGame } from '#lib/games/rubik/RubikGame.ts';
	import type { Face, RubikEvents } from '#lib/games/rubik/events.ts';
	import { bindRubikHud, rubikHud } from '#lib/games/rubik/hud.svelte.ts';
	import { rubik } from '#lib/games/rubik/info.ts';
	import { t } from '#lib/games/rubik/messages.ts';
	import { ads, showInterstitialAd } from '#lib/platform/ads.svelte.ts';
	import { haptic } from '#lib/platform/native.ts';
	import { readSave, writeSave } from '#lib/storage.ts';

	// Goes on with the cube the player left. Plain constants, not $state: the game, the controller
	// and its Pixi/3D scene stay outside Svelte's reactivity.
	const game = new RubikGame(readSave('rubik'));
	const bus = new EventBus<RubikEvents>();
	const unbindHud = bindRubikHud(bus);
	// After every turn, because a phone may end the app without a word.
	bus.on('rubik:state', () => writeSave('rubik', game.save()));
	const controller = new RubikController(bus, game);
	bus.on('rubik:turned', ({ byPlayer }) => {
		if (byPlayer) void haptic('turn');
	});

	onDestroy(() => {
		unbindHud();
		bus.clear();
	});

	// Only a player solve of a scrambled cube celebrates ("Solve" and "Reset" clear `scrambled`).
	const celebrate = $derived(
		rubikHud.solved && rubikHud.scrambled && rubikHud.moves > 0 && !rubikHud.busy
	);
	$effect(() => {
		if (celebrate) void haptic('success');
	});

	/** An ad may only come after the player solved the cube. */
	async function scramble() {
		if (ads.showing) return;
		if (celebrate) await showInterstitialAd();
		bus.emit('rubik:scramble');
	}

	const status = $derived(
		rubikHud.busy ? t().stateBusy : rubikHud.solved ? t().stateSolved : t().stateMixed
	);

	// Keyboard: U D L R F B, Shift = prime (counter-clockwise).
	const faceKeys = new Set<string>(['U', 'D', 'L', 'R', 'F', 'B']);
	function onKeydown(event: KeyboardEvent) {
		if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
		const key = event.key.toUpperCase();
		if (!faceKeys.has(key)) return;
		bus.emit('rubik:turn', { face: key as Face, prime: event.shiftKey });
		event.preventDefault();
	}
</script>

<svelte:head>
	<title>{t().title} · {APP_NAME}</title>
</svelte:head>

<svelte:window onkeydown={onKeydown} />

<GameStage {controller} color={rubik.color} won={celebrate} hint={t().controls}>
	{#snippet header()}
		<HudBar title={t().title}>
			<Stat label={t().moves} value={rubikHud.moves} />
			<Stat label={t().state} value={status} />
		</HudBar>
	{/snippet}

	{#snippet footer()}
		<RubikControls {bus} onscramble={scramble} />
	{/snippet}

	{#snippet result()}
		<WinBanner
			title={t().solved}
			detail={t().solvedIn(rubikHud.moves)}
			actionLabel={t().again}
			onaction={scramble}
		/>
	{/snippet}
</GameStage>
