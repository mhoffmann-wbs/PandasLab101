<!--
	Tile illustration, 4 phases: one small bar per harvest; each bar grows to the running total (its own
	part stays darker on top); a dashed goal line appears; the first bar over the line lights up.
-->
<script lang="ts">
	import { ART_H, ART_W, BASE } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const KG = [10, 4, 14, 8, 6, 22, 7, 9];
	const TOTAL = KG.map((_, i) => KG.slice(0, i + 1).reduce((a, b) => a + b, 0));
	const SCALE = 82 / TOTAL.at(-1)!;
	const GOAL = 52;
	const CROSS = TOTAL.findIndex((t) => t * SCALE > GOAL);
	const W = 18;
	const x = (i: number) => 34 + i * 23;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<line class="axis" x1="26" y1={BASE} x2="220" y2={BASE} />
	{#each KG as kg, i (i)}
		{@const below = (TOTAL[i] - kg) * SCALE}
		<rect
			class="soft t c1 otop"
			x={x(i)}
			y={BASE - below}
			width={W}
			height={below}
			style:opacity={p >= 1 ? 1 : 0}
		/>
		<rect
			class="fill t {p >= 3 && i === CROSS ? 'hot' : 'c1'}"
			x={x(i)}
			y={BASE - kg * SCALE}
			width={W}
			height={kg * SCALE}
			rx="2"
			style:transform={p >= 1 ? `translateY(${-below}px)` : 'none'}
		/>
	{/each}
	<line
		class="guide t"
		x1="26"
		y1={BASE - GOAL}
		x2="220"
		y2={BASE - GOAL}
		style:opacity={p >= 2 ? 1 : 0}
	/>
</svg>
