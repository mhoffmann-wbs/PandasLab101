<!--
	Tile illustration, 4 phases: a column of values; a copy slides one row down (the first cell is NaN);
	the two columns side by side; the difference column fills in.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const W = 48;
	const x0 = 28;
	const y0 = 12;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(5) as r (r)}
		<rect class="cell" x={x0} y={rowY(y0, r) - P / 2 + 3} width={W} height="14" rx="3" />
	{/each}
	<g class="t" style:opacity={p >= 1 ? 1 : 0} style:transform={tr(0, p >= 2 ? P : 0)}>
		<g class="t" style:transform={tr(p >= 1 ? W + 14 : 0)}>
			{#each range(4) as r (r)}
				<rect class="cell c2" x={x0} y={rowY(y0, r) - P / 2 + 3} width={W} height="14" rx="3" />
			{/each}
		</g>
	</g>
	<rect
		class="t null"
		x={x0 + W + 14}
		y={rowY(y0, 0) - P / 2 + 3}
		width={W}
		height="14"
		rx="3"
		style:opacity={p >= 2 ? 1 : 0}
	/>
	<text
		class="t label"
		x={x0 + W + 14 + W / 2}
		y={rowY(y0, 0) - P / 2 + 14}
		text-anchor="middle"
		style:opacity={p >= 2 ? 1 : 0}
	>
		NaN
	</text>
	{#each range(5) as r (r)}
		<rect
			class="t cell hot"
			x={x0 + 2 * (W + 14)}
			y={rowY(y0, r) - P / 2 + 3}
			width={W}
			height="14"
			rx="3"
			style:opacity={p >= 3 && r > 0 ? 1 : 0}
			style:transition-delay="{r * 80}ms"
		/>
	{/each}
</svg>
