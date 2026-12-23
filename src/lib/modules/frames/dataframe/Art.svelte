<!--
	Tile illustration, 4 phases: a table with a shared index; each column in turn lights up as one Series
	(own colour); dtype tags appear under the columns.
-->
<script lang="ts">
	import { ART_H, ART_W, P, colX, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const COLS = ['c1', 'c2', 'c3'];
	const X0 = 74;
	const CW = 28;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(4) as r (r)}
		<rect class="ink" x={X0} y={rowY(8, r)} width="20" height="14" rx="3" />
	{/each}
	{#each COLS as c, i (c)}
		{@const on = p === 0 || p === i + 1 || p >= 4}
		<g class="{c} t" style:opacity={on ? 1 : 0.3}>
			<rect class="fill" x={colX(X0 + 23, i, CW)} y="8" width={CW} height="9" rx="3" />
			{#each range(4) as r (r)}
				<rect class="cell" x={colX(X0 + 23, i, CW)} y={rowY(8, r)} width={CW} height="14" rx="3" />
				<rect
					class="fill"
					x={colX(X0 + 23, i, CW) + 5}
					y={rowY(8, r) + 5}
					width={10 + ((r + i) % 3) * 4}
					height="4"
					rx="2"
				/>
			{/each}
		</g>
		<g class="t" style:opacity={p >= 4 ? 1 : 0}>
			<rect
				class="soft {c}"
				x={colX(X0 + 23, i, CW)}
				y={8 + 5 * P + 2}
				width={CW}
				height="10"
				rx="5"
			/>
		</g>
	{/each}
</svg>
