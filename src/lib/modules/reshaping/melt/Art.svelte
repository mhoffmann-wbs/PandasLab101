<!--
	Tile illustration, 4 phases: a wide table (an id column and three value columns); the value-column
	headers light up; headers and values drop into a long table, one row per (id, variable); the id repeats.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const WX = (v: number) => 36 + v * 27;
	const WY = (i: number) => 29 + i * P;
	const LY = (j: number) => 8 + j * P;
	const LX = [130, 158, 186];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="t" style:opacity={p >= 2 ? 0.25 : 1}>
		<rect class="fill" x="8" y="12" width="24" height="14" rx="2" />
		{#each range(2) as i (i)}
			<rect class="cell c{i + 1}" x="8" y={WY(i)} width="24" height="14" rx="2" />
		{/each}
	</g>
	{#each range(3) as v (v)}
		<rect
			class="t fill c{v + 3}"
			x={WX(v)}
			y="12"
			width="24"
			height="14"
			rx="2"
			style:transform={p >= 2 ? tr(LX[1] - WX(v), LY(v * 2) - 12) : 'none'}
			style:opacity={p >= 1 ? 1 : 0.4}
			style:transition-delay="{v * 90}ms"
		/>
		{#each range(2) as i (i)}
			{@const j = v * 2 + i}
			<rect
				class="t cell c{v + 3}"
				x={WX(v)}
				y={WY(i)}
				width="24"
				height="14"
				rx="2"
				style:transform={p >= 2 ? tr(LX[2] - WX(v), LY(j) - WY(i)) : 'none'}
				style:transition-delay="{j * 45}ms"
			/>
			<g class="t" style:opacity={p >= 3 ? 1 : 0}>
				<rect class="cell c{i + 1}" x={LX[0]} y={LY(j)} width="24" height="14" rx="2" />
				{#if i}
					<rect class="fill c{v + 3}" x={LX[1]} y={LY(j)} width="24" height="14" rx="2" />
				{/if}
			</g>
		{/each}
	{/each}
</svg>
