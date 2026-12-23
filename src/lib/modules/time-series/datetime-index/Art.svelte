<!--
	Tile illustration, 4 phases: a time axis with timestamp ticks; a wide band selects a whole day; the band
	narrows to a slice; one timestamp is picked out.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const ticks = range(24);
	const tx = (i: number) => 18 + i * 9;
	// band start / width per phase
	const band = $derived(p === 1 ? [tx(0) - 4, 9 * 24 - 2] : [tx(9) - 4, 9 * 6 - 2]);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="18" y="14" width="204" height="9" rx="3" />
	<path class="axis" d="M14,70H226" />
	<rect
		class="t soft c3"
		x={band[0]}
		y="34"
		width={band[1]}
		height="50"
		rx="4"
		style:opacity={p >= 1 ? 1 : 0}
	/>
	<rect
		class="t guide"
		x={band[0]}
		y="34"
		width={band[1]}
		height="50"
		rx="4"
		style:opacity={p >= 1 ? 1 : 0}
	/>
	{#each ticks as i (i)}
		<path class="axis" d="M{tx(i)},64V76" />
		<circle
			class="t dot"
			class:c2={p === 3 && i === 12}
			cx={tx(i)}
			cy={70 - 14 * Math.sin(i / 3.2) - 8}
			r={p === 3 && i === 12 ? 5 : 3}
			style:opacity={p === 3 && i !== 12 ? 0.35 : 1}
		/>
	{/each}
	{#each [0, 6, 12, 18] as i (i)}
		<rect class="fill c3" x={tx(i) - 7} y="88" width="14" height="6" rx="2" />
	{/each}
</svg>
