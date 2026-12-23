<!--
	Tile illustration, 6 phases: seven bars; a three-bar window slides along them; each stop adds a dot of the
	window statistic above; the dots join into a smooth line.
-->
<script lang="ts">
	import { ART_H, ART_W, BASE, polyline, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const H = [30, 52, 38, 62, 44, 56, 34];
	const bx = (i: number) => 24 + i * 29;
	const win = $derived(Math.min(Math.max(p - 1, 0), 4));
	const dotY = [0, 0, 44, 36, 34, 30, 28];
	const rolled = polyline([2, 3, 4, 5, 6].map((i) => [bx(i) + 10, [44, 36, 34, 30, 28][i - 2]]));
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M14,{BASE}H226" />
	{#each H as h, i (i)}
		<rect class="soft" x={bx(i)} y={BASE - h} width="20" height={h} rx="3" />
	{/each}
	<rect
		class="t guide"
		x={bx(0) - 4}
		y="46"
		width={bx(2) - bx(0) + 28}
		height="58"
		rx="5"
		style:transform={tr(win * 29)}
		style:opacity={p >= 1 && p <= 4 ? 1 : 0}
	/>
	<path class="t line c2 wire" d={rolled} pathLength="1" style:stroke-dashoffset={p >= 5 ? 0 : 1} />
	{#each [2, 3, 4, 5, 6] as i (i)}
		<circle
			class="t dot c2"
			cx={bx(i) + 10}
			cy={dotY[i]}
			r="4"
			style:opacity={p >= 5 || (p >= 1 && i - 2 <= win) ? 1 : 0}
		/>
	{/each}
</svg>
