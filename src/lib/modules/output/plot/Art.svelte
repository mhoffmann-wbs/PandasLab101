<!--
	Tile illustration, 4 phases: axes with a light grid; one line draws itself; a second line draws; bars
	for a third series pop in under them.
-->
<script lang="ts">
	import { ART_H, ART_W, BASE, polyline } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const a = polyline([
		[30, 78],
		[66, 56],
		[102, 64],
		[138, 34],
		[174, 44],
		[210, 22]
	]);
	const b = polyline([
		[30, 88],
		[66, 80],
		[102, 70],
		[138, 66],
		[174, 58],
		[210, 50]
	]);
	const bars = [14, 22, 18, 30, 26, 36];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M24,10V{BASE}H228" />
	{#each [30, 52, 74] as y (y)}
		<path class="guide" style="stroke-dasharray: 2 6; opacity: .5" d="M24,{y}H228" />
	{/each}
	{#each bars as h, i (i)}
		<rect
			class="t soft c3 grow"
			x={22 + i * 36 + 12}
			y={BASE - h}
			width="22"
			height={h}
			rx="2"
			style:transform="scaleY({p >= 3 ? 1 : 0})"
			style:transform-origin="50% 100%"
			style:transition-delay="{i * 60}ms"
		/>
	{/each}
	<path class="t line wire" d={a} pathLength="1" style:stroke-dashoffset={p >= 1 ? 0 : 1} />
	<path class="t line c2 wire" d={b} pathLength="1" style:stroke-dashoffset={p >= 2 ? 0 : 1} />
</svg>
