<!--
	Tile illustration, 4 phases: a column and a derived view tied to it by a dashed link; a write hits the
	view; the view gets its own copy (link gone, one cell changed); the original stays untouched (tick).
-->
<script lang="ts">
	import { ART_H, ART_W, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const ys = [24, 41, 58];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="36" y="8" width="52" height="9" rx="3" />
	<rect class="fill c3" x="152" y="8" width="52" height="9" rx="3" />
	{#each ys as y, i (y)}
		<rect class="cell" x="36" {y} width="52" height="14" rx="3" />
		<rect
			class="t cell c3"
			class:hot={i === 1}
			x="152"
			{y}
			width="52"
			height="14"
			rx="3"
			style:opacity={p >= 2 ? 1 : 0}
			style:transform={tr(0, 0)}
		/>
	{/each}
	<rect
		class="t ghost c3"
		x="152"
		y="24"
		width="52"
		height="48"
		rx="4"
		style:opacity={p >= 2 ? 0 : 1}
	/>
	<path class="t guide" d="M90,48H150" style:opacity={p >= 2 ? 0 : 1} />
	<g class="t" style:opacity={p === 1 ? 1 : 0}>
		<rect class="t cell hot" x="152" y="41" width="52" height="14" rx="3" />
		<path class="line bad" d="M110,24L122,36M122,24L110,36" />
	</g>
	<g class="t" style:opacity={p >= 3 ? 1 : 0}>
		<path class="line" style="--c: var(--good)" d="M50,84L60,94L78,72" />
	</g>
	<path
		class="t line c2 wire"
		d="M100,70H140"
		pathLength="1"
		style:stroke-dashoffset={p >= 2 ? 0 : 1}
	/>
</svg>
