<!--
	Tile illustration, 3 phases: two columns with the same two gaps; the gaps are flagged; on the left they are
	filled from the neighbour above, on the right the rows with gaps are dropped and the rest moves up.
-->
<script lang="ts">
	import { ART_H, ART_W, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 3);
	const p = $derived(art.phase);
	const GAP = [false, true, false, true, false];
	const W = [60, 0, 44, 0, 76];
	// right column: new row of each row once the gap rows are gone
	const UP = [0, 0, 1, 0, 2];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="22" y="12" width="84" height="9" rx="3" />
	<rect class="fill c4" x="134" y="12" width="84" height="9" rx="3" />
	{#each GAP as g, r (r)}
		{@const y = rowY(12, r)}
		{@const above = W[r - 1] || W[r - 2]}
		<!-- fillna / ffill -->
		<rect
			class="t cell"
			class:no={g && p === 1}
			class:ok={g && p >= 2}
			class:null={g && p === 0}
			x="22"
			{y}
			width="84"
			height="14"
			rx="3"
		/>
		<rect
			class="fill"
			x="22"
			{y}
			width={g ? (p >= 2 ? above : 0) : W[r]}
			height="14"
			rx="3"
			style:opacity={g && p < 2 ? 0 : 1}
		/>
		<!-- dropna -->
		<g
			class="t"
			style:opacity={g && p >= 2 ? 0 : 1}
			style:transform={tr(0, p >= 2 ? (UP[r] - r) * 17 : 0)}
		>
			<rect
				class="t cell c4"
				class:no={g && p === 1}
				class:null={g && p === 0}
				x="134"
				{y}
				width="84"
				height="14"
				rx="3"
			/>
			{#if !g}<rect class="fill c4" x="134" {y} width={W[r]} height="14" rx="3" />{/if}
		</g>
	{/each}
</svg>
