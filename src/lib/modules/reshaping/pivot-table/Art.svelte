<!--
	Tile illustration, 4 phases: five long rows, two pairs share a target; the values land in the grid and
	stack up on the shared cells; they combine into one cell each, the missing pair stays an empty dashed cell;
	fill_value turns that cell into a 0.
-->
<script lang="ts">
	import { ART_H, ART_W, P, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	// [row key, column key] per long row
	const PAIRS = [
		[0, 0],
		[0, 0],
		[0, 1],
		[1, 0],
		[1, 0]
	];
	const SECOND = [false, true, false, false, true];
	const LY = (r: number) => 12 + r * P;
	const GX = (v: number) => 152 + v * 37;
	const GY = (g: number) => 29 + g * P;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each [0, 1] as v (v)}
		<rect class="fill c{v + 3}" x={GX(v)} y="12" width="34" height="14" rx="2" />
	{/each}
	{#each [0, 1] as g (g)}
		<rect class="fill c{g + 1}" x="132" y={GY(g)} width="16" height="14" rx="2" />
	{/each}
	<rect class="null" x={GX(1)} y={GY(1)} width="34" height="14" rx="2" />
	<rect
		class="t cell ok"
		x={GX(1)}
		y={GY(1)}
		width="34"
		height="14"
		rx="2"
		style:opacity={p >= 3 ? 1 : 0}
	/>
	<text class="label" x={GX(1) + 17} y={GY(1) + 11} text-anchor="middle">
		{p >= 3 ? '0' : 'NaN'}
	</text>
	{#each PAIRS as [g, v], r (r)}
		<rect
			class="t cell c{g + 1}"
			x="10"
			y={LY(r)}
			width="18"
			height="14"
			rx="2"
			style:opacity={p >= 1 ? 0.3 : 1}
		/>
		<rect
			class="t cell c{v + 3}"
			x="31"
			y={LY(r)}
			width="18"
			height="14"
			rx="2"
			style:opacity={p >= 1 ? 0.3 : 1}
		/>
		<rect
			class="t cell c{v + 3}"
			x="52"
			y={LY(r)}
			width="34"
			height="14"
			rx="2"
			style:transform={p >= 1
				? tr(
						GX(v) - 52 + (SECOND[r] && p === 1 ? 4 : 0),
						GY(g) - LY(r) + (SECOND[r] && p === 1 ? 3 : 0)
					)
				: 'none'}
			style:opacity={p >= 2 && SECOND[r] ? 0 : 1}
			style:transition-delay="{r * 50}ms"
		/>
		{#if p >= 2 && !SECOND[r] && (r === 0 || r === 3)}
			<rect
				class="fill c{v + 3}"
				x={GX(v) + 0}
				y={GY(g)}
				width="34"
				height="14"
				rx="2"
				style:opacity="0.7"
			/>
		{/if}
	{/each}
</svg>
