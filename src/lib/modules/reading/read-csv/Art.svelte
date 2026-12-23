<!--
	Tile illustration, 4 phases: lines of a text file with commas; the lines are split at the commas; an
	arrow; the cells fall into a table.
-->
<script lang="ts">
	import { ART_H, ART_W, colX, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const LEN = [
		[14, 10, 16],
		[12, 16, 10],
		[16, 12, 12],
		[10, 14, 16]
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="ink" x="12" y="14" width="86" height="82" rx="6" />
	{#each LEN as row, r (r)}
		{@const y = 26 + r * 17}
		{#each row as len, c (c)}
			{@const x = 20 + c * 26 + (p >= 1 ? c * 0 : 0)}
			<rect class="fill t" style="--c: var(--ink-2)" {x} {y} width={len} height="5" rx="2.5" />
			{#if c < 2}
				<text class="label t" x={x + len + 3} y={y + 7} style:opacity={p >= 1 ? 0.35 : 1}>,</text>
			{/if}
		{/each}
	{/each}
	<path
		class="wire t"
		pathLength="1"
		d="M106,56 H128 M120,49 L128,56 L120,63"
		style="stroke: var(--ink-2); fill: none; stroke-width: 2"
		style:stroke-dashoffset={p >= 2 ? 0 : 1}
	/>
	{#each range(4) as r (r)}
		{#each range(3) as c (c)}
			<rect
				class="t cell"
				class:ok={false}
				x={colX(140, c, 28)}
				y={rowY(8, r) - 0}
				width="28"
				height="14"
				rx="3"
				style:opacity={p >= 3 ? 1 : 0}
				style:transform={p >= 3 ? 'none' : 'translateY(-8px)'}
			/>
		{/each}
	{/each}
	<g class="t" style:opacity={p >= 3 ? 1 : 0}>
		{#each range(3) as c (c)}
			<rect class="fill" x={colX(140, c, 28)} y="8" width="28" height="9" rx="3" />
		{/each}
	</g>
</svg>
