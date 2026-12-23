<!--
	Tile illustration, 4 phases: instants on a UTC axis; a second axis of naive ghost marks; the second axis
	shifts by a fixed offset (tz_convert); in the later part of the week the offset grows (daylight saving).
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const xs = [24, 56, 88, 120, 152, 184];
	const off = (i: number) => (p < 2 ? 0 : p === 2 ? 20 : i < 3 ? 20 : 32);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M14,34H226" />
	<path class="axis" d="M14,84H226" />
	{#each xs as x, i (x)}
		<circle class="dot" cx={x} cy="34" r="4.5" />
		<g class="t" style:opacity={p >= 1 ? 1 : 0}>
			<circle
				class="t dot"
				class:c3={p < 3 || i < 3}
				class:hot={p >= 3 && i >= 3}
				cx={x + off(i)}
				cy="84"
				r="4.5"
			/>
			<path class="t guide" d="M{x},40L{x + off(i)},78" style:opacity={p >= 2 ? 1 : 0} />
		</g>
	{/each}
	<rect class="fill" x="14" y="8" width="26" height="9" rx="3" />
	<rect class="fill c3" x="14" y="100" width="26" height="9" rx="3" />
	<rect
		class="t soft c3"
		x="136"
		y="94"
		width="76"
		height="10"
		rx="3"
		style:opacity={p >= 3 ? 1 : 0}
	/>
</svg>
