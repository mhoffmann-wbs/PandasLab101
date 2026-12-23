<!--
	Tile illustration, 4 phases: a column of coloured category cells; a small lookup card; wires from every cell
	to its entry; the result column of bars, one length per category.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const KIND = [0, 1, 0, 2, 1];
	const COL = ['c1', 'c2', 'c5'];
	const LEN = [34, 62, 88];
	const KY = [44, 62, 80];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="14" y="12" width="40" height="9" rx="3" />
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		{#each range(3) as k (k)}
			<rect class="ink" x="96" y={KY[k] - 8} width="48" height="16" rx="3" />
			<rect class="fill {COL[k]}" x="102" y={KY[k] - 4} width="8" height="8" rx="2" />
			<rect class="fill {COL[k]}" x="116" y={KY[k] - 2} width={20} height="4" rx="2" />
		{/each}
	</g>
	{#each KIND as k, r (r)}
		{@const y = rowY(12, r) + 7}
		<rect class="fill {COL[k]}" x="14" y={y - 7} width="40" height="14" rx="3" />
		<path
			class="line wire t {COL[k]}"
			style:stroke-width="1.5"
			d="M54,{y} C76,{y} 76,{KY[k]} 96,{KY[k]}"
			pathLength="1"
			style:stroke-dashoffset={p >= 2 ? 0 : 1}
		/>
		<rect
			class="t cell {COL[k]} ox"
			x="170"
			y={y - 7}
			width="56"
			height="14"
			rx="3"
			style:opacity={p >= 3 ? 1 : 0}
		/>
		<rect
			class="t fill {COL[k]} ox"
			x="170"
			y={y - 7}
			width={LEN[k] * 0.64}
			height="14"
			rx="3"
			style:transform={p >= 3 ? 'none' : 'scaleX(0)'}
		/>
	{/each}
</svg>
