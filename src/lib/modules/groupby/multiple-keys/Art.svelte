<!--
	Tile illustration, 3 phases: four rows with two key columns; the rows are grouped and the outer key
	merges into spans (a MultiIndex); reset_index spreads the keys back into columns.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 3);
	const p = $derived(art.phase);
	const y = (r: number) => 14 + r * P;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g transform="translate(50 0)">
		{#each range(4) as r (r)}
			<rect
				class="t fill c{r < 2 ? 1 : 2}"
				x="0"
				y={y(r)}
				width="26"
				height="14"
				rx="2"
				style:opacity={p === 1 ? 0 : 1}
			/>
			<rect class="fill c{r % 2 ? 4 : 3}" x="29" y={y(r)} width="26" height="14" rx="2" />
			<rect
				class="t cell c{p === 1 ? 5 : 1}"
				style:opacity="1"
				x="58"
				y={y(r)}
				width="60"
				height="14"
				rx="2"
			/>
			<rect
				class="t fill c5 ox"
				x="58"
				y={y(r)}
				width="60"
				height="14"
				rx="2"
				style:transform={p >= 1 ? 'scaleX(0.7)' : 'scaleX(0)'}
			/>
		{/each}
		{#each [0, 1] as g (g)}
			<rect
				class="t fill c{g + 1}"
				x="0"
				y={y(g * 2)}
				width="26"
				height={P + 14}
				rx="3"
				style:opacity={p === 1 ? 1 : 0}
			/>
		{/each}
		<path class="axis" d="M27,{y(0) - 4}V{y(3) + 18}" style:opacity={p === 1 ? 1 : 0} />
		<path
			class="t line c5"
			d="M128,{y(0) + 8}a14,14 0 0 1 0,{3 * P - 2}"
			style:opacity={p >= 2 ? 1 : 0}
		/>
	</g>
</svg>
