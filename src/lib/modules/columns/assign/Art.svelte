<!--
	Tile illustration, 4 phases: a table; an arrow to a ghost copy; the copy appears; a new column is added to
	the copy only, the original stays unchanged.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as c (c)}
		<rect class="fill" x={14 + c * 30} y="22" width="27" height="9" rx="3" />
		{#each range(4) as r (r)}
			<rect class="cell" x={14 + c * 30} y={rowY(22, r)} width="27" height="14" rx="3" />
		{/each}
	{/each}
	<path
		class="line wire t"
		d="M108,66 H122 M116,58 L124,66 L116,74"
		pathLength="1"
		style:stroke-dashoffset={p >= 1 ? 0 : 1}
	/>
	<g class="t" style:opacity={p >= 2 ? 1 : 0} style:transform={tr(p >= 2 ? 0 : -10)}>
		{#each range(3) as c (c)}
			<rect class="fill" x={134 + c * 24} y="22" width="21" height="9" rx="3" />
			{#each range(4) as r (r)}
				<rect class="cell" x={134 + c * 24} y={rowY(22, r)} width="21" height="14" rx="3" />
			{/each}
		{/each}
	</g>
	<g class="t c3" style:opacity={p >= 3 ? 1 : 0} style:transform={tr(0, p >= 3 ? 0 : -8)}>
		<rect class="fill" x={134 + 72} y="22" width="21" height="9" rx="3" />
		{#each range(4) as r (r)}
			<rect class="fill" x={134 + 72} y={rowY(22, r)} width="21" height="14" rx="3" />
		{/each}
	</g>
</svg>
