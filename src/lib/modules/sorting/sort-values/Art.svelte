<!--
	Tile illustration, 3 phases: rows with a colour key and a bar key in random order; sorted by colour, the
	colours group; the second key then orders the bars inside each group.
-->
<script lang="ts">
	import { ART_H, ART_W, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 3);
	const p = $derived(art.phase);
	const COL = ['c2', 'c1', 'c2', 'c1', 'c2'];
	const W = [70, 120, 40, 50, 100];
	// row positions after the first key (stable), and after both keys
	const POS = [
		[0, 1, 2, 3, 4],
		[2, 0, 3, 1, 4],
		[3, 1, 2, 0, 4]
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill c1" x="36" y="12" width="24" height="9" rx="3" />
	<rect class="fill" x="66" y="12" width="130" height="9" rx="3" />
	{#each COL as c, r (r)}
		<g class="t" style:transform={tr(0, (POS[p][r] - r) * 17)}>
			<rect class="fill {c}" x="36" y={rowY(12, r)} width="24" height="14" rx="3" />
			<rect class="cell" x="66" y={rowY(12, r)} width="130" height="14" rx="3" />
			<rect class="fill" x="66" y={rowY(12, r)} width={W[r]} height="14" rx="3" />
		</g>
	{/each}
</svg>
