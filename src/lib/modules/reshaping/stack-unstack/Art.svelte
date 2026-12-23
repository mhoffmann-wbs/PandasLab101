<!--
	Tile illustration, 4 phases: a table with a two-level row index (outer spans, inner keys) and one value
	column; the inner level lights up; it rotates up into the column headers while the values spread into a
	grid; the missing combination becomes an empty dashed cell.
-->
<script lang="ts">
	import { ART_H, ART_W, P, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	// stacked rows: [outer g, inner v]; the pair (1, 1) is missing
	const ROWS = [
		[0, 0],
		[0, 1],
		[1, 0]
	];
	const SY = (r: number) => 12 + r * P;
	const CX = (v: number) => 24 + v * 31;
	const GY = (g: number) => 29 + g * P;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g transform="translate(66 0)">
		{#each [0, 1] as g (g)}
			<rect
				class="t fill c{g + 1} otop"
				x="0"
				y={g ? SY(2) : SY(0)}
				width="20"
				height={g ? 14 : P + 14}
				rx="2"
				style:transform={p >= 2
					? tr(0, GY(g) - (g ? SY(2) : SY(0))) + (g ? '' : ' scaleY(0.45)')
					: 'none'}
			/>
		{/each}
		{#each ROWS as [g, v], r (r)}
			<rect
				class="t fill c{v + 3}"
				class:hot={p === 1 || p === 2}
				x="24"
				y={SY(r)}
				width="28"
				height="14"
				rx="2"
				style:transform={p >= 2 && g === 0 ? tr(v * 31, -v * P) : 'none'}
				style:opacity={p >= 2 && g === 1 ? 0 : 1}
			/>
			<rect
				class="t cell"
				x="55"
				y={SY(r)}
				width="28"
				height="14"
				rx="2"
				style:transform={p >= 2 ? tr(v * 31 - 31, GY(g) - SY(r)) : 'none'}
			/>
		{/each}
		<rect
			class="null"
			x={CX(1)}
			y={GY(1)}
			width="28"
			height="14"
			rx="2"
			style:opacity={p >= 2 ? 1 : 0}
		/>
		<text
			class="label"
			x={CX(1) + 14}
			y={GY(1) + 11}
			text-anchor="middle"
			style:opacity={p >= 3 ? 1 : 0}
		>
			NaN
		</text>
	</g>
</svg>
