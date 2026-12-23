<!--
	Tile illustration, 4 phases: a long table of (row key, column key, value); the column keys lift into
	headers; the values drop into the grid cell where their two keys meet; the row keys line the grid.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const LY = (r: number) => 29 + r * P;
	const GX = (v: number) => 148 + v * 37;
	const GY = (g: number) => 29 + g * P;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(4) as r (r)}
		{@const g = r >> 1}
		{@const v = r & 1}
		<rect
			class="t cell c{g + 1}"
			x="10"
			y={LY(r)}
			width="20"
			height="14"
			rx="2"
			style:opacity={p >= 2 ? 0.3 : 1}
		/>
		<rect
			class="t fill c{v + 3}"
			x="33"
			y={LY(r)}
			width="20"
			height="14"
			rx="2"
			style:transform={p >= 1 && g === 0 ? tr(GX(v) - 33, 12 - LY(r)) : 'none'}
			style:opacity={p >= 1 && g === 1 ? 0 : 1}
			style:transition-delay="{v * 80}ms"
		/>
		<rect
			class="t cell c{v + 3}"
			x="56"
			y={LY(r)}
			width="30"
			height="14"
			rx="2"
			style:transform={p >= 2 ? tr(GX(v) - 56, GY(g) - LY(r)) : 'none'}
			style:transition-delay="{r * 60}ms"
		/>
		{#if r % 2 === 0}
			<rect
				class="t fill c{g + 1}"
				x="128"
				y={GY(g)}
				width="16"
				height="14"
				rx="2"
				style:opacity={p >= 3 ? 1 : 0}
			/>
		{/if}
	{/each}
</svg>
