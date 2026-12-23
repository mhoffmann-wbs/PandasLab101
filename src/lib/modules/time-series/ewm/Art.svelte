<!--
	Tile illustration, 4 phases: eight bars with one spike; the newest bar's weights tint the bars, halving
	towards the left; the weighted mean draws in as a line; the spike lights up and the line's bump fades
	after it instead of dropping off.
-->
<script lang="ts">
	import { ART_H, ART_W, BASE, polyline } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const H = [30, 34, 31, 36, 78, 33, 36, 32];
	const SPIKE = 4;
	const W = 18;
	const x = (i: number) => 34 + i * 23;
	// ewm(alpha=0.5) of the bar heights, as pandas computes it with adjust=True.
	const EWM = H.map((_, i) => {
		const w = H.slice(0, i + 1).map((_, j) => 0.5 ** (i - j));
		return H.slice(0, i + 1).reduce((a, h, j) => a + h * w[j], 0) / w.reduce((a, b) => a + b, 0);
	});
	const line = polyline(EWM.map((v, i) => [x(i) + W / 2, BASE - v]));
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<line class="axis" x1="26" y1={BASE} x2="220" y2={BASE} />
	{#each H as h, i (i)}
		<rect class="soft" x={x(i)} y={BASE - h} width={W} height={h} rx="2" />
		<rect
			class="fill t {p >= 3 && i === SPIKE ? 'hot' : 'c1'}"
			x={x(i)}
			y={BASE - h}
			width={W}
			height={h}
			rx="2"
			style:opacity={p >= 3 && i === SPIKE ? 1 : p >= 1 ? 0.5 ** (H.length - 1 - i) : 0}
		/>
	{/each}
	<path class="t line c2 wire" d={line} pathLength="1" style:stroke-dashoffset={p >= 2 ? 0 : 1} />
	{#each EWM as v, i (i)}
		<circle
			class="t dot c2"
			cx={x(i) + W / 2}
			cy={BASE - v}
			r="3.5"
			style:opacity={p >= 2 ? 1 : 0}
		/>
	{/each}
</svg>
