<!--
	Tile illustration, 4 phases: six rows in two groups; a group value (the mean) appears once per group;
	it is copied into a new column for every row of its group; the group badges fade away.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const GROUP = [0, 1, 0, 0, 1, 1];
	const y = (r: number) => 8 + r * P;
	const BY = [24, 66];
	const BX = 196;
	const NX = 112;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(6) as r (r)}
		{@const g = GROUP[r]}
		<g class="c{g + 1}">
			<rect class="fill" x="20" y={y(r)} width="20" height="14" rx="2" />
			<rect class="cell" x="43" y={y(r)} width="50" height="14" rx="2" />
			<rect
				class="t soft"
				x={NX}
				y={y(r)}
				width="50"
				height="14"
				rx="2"
				style:transform={p >= 2 ? 'none' : tr(BX - NX, BY[g] - y(r))}
				style:opacity={p >= 2 ? 1 : 0}
				style:transition-delay="{r * 50}ms"
			/>
		</g>
	{/each}
	{#each [0, 1] as g (g)}
		<rect
			class="t fill c{g + 1} oc"
			x={BX}
			y={BY[g]}
			width="34"
			height="16"
			rx="3"
			style:transform={p >= 1 ? 'none' : 'scale(0)'}
			style:opacity={p >= 3 ? 0.2 : 1}
		/>
	{/each}
</svg>
