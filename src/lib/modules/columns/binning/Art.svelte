<!--
	Tile illustration, 4 phases: values as dots on a number line; the bin edges drop in as dashed lines;
	each dot takes its bin's colour; the dots fall into a stack under their bin.
-->
<script lang="ts">
	import { ART_H, ART_W, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const EDGES = [28, 92, 150, 212];
	const XS = [44, 70, 98, 106, 118, 126, 140, 162, 176, 198];
	const COL = ['c1', 'c2', 'c5'];
	const LINE_Y = 40;
	const bin = (x: number) => EDGES.findIndex((e, i) => i > 0 && x <= e) - 1;
	// Position of each dot inside its bin's stack.
	const slot = XS.map((x, i) => XS.slice(0, i).filter((y) => bin(y) === bin(x)).length);
	const stackX = (b: number, k: number) => (EDGES[b] + EDGES[b + 1]) / 2 + ((k % 3) - 1) * 12;
	const stackY = (k: number) => 100 - Math.floor(k / 3) * 12;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<line class="axis" x1="20" y1={LINE_Y} x2="220" y2={LINE_Y} />
	{#each EDGES as x, i (i)}
		<line class="guide t" x1={x} y1={LINE_Y - 16} x2={x} y2="110" style:opacity={p >= 1 ? 1 : 0} />
	{/each}
	{#each XS as x, i (i)}
		{@const b = bin(x)}
		<circle
			class="dot t {p >= 2 ? COL[b] : ''}"
			cx={x}
			cy={LINE_Y}
			r="5"
			style:transform={p >= 3 ? tr(stackX(b, slot[i]) - x, stackY(slot[i]) - LINE_Y) : 'none'}
		/>
	{/each}
	{#each range(3) as b (b)}
		<rect
			class="fill t {COL[b]}"
			x={EDGES[b] + 6}
			y="108"
			width={EDGES[b + 1] - EDGES[b] - 12}
			height="4"
			rx="2"
			style:opacity={p >= 3 ? 1 : 0}
		/>
	{/each}
</svg>
