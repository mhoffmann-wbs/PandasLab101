<!--
	Tile illustration, 4 phases: a column of coloured cells (three categories); the cells sort into
	groups; the groups become bars of different length; the longest bar comes first.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	// category of each of the 6 cells in the column; counts 3 / 2 / 1
	const CAT = [1, 0, 1, 2, 0, 1];
	const COUNT = [2, 3, 1];
	// bar order after sorting: category 1 (3), 0 (2), 2 (1)
	const ORDER = [1, 0, 2];
	const NEXT: number[] = [0, 0, 0];
	const slot = CAT.map((cat) => NEXT[cat]++);
	const grouped = (i: number) => {
		const cat = CAT[i];
		const pos = ORDER.indexOf(cat);
		const before = ORDER.slice(0, pos).reduce((a, k) => a + COUNT[k], 0);
		return before + slot[i];
	};
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each CAT as cat, i (i)}
		<rect
			class="t fill c{cat + 1}"
			x="28"
			y="14"
			width="40"
			height="12"
			rx="3"
			style:transform="translate(0, {(p >= 1 ? grouped(i) : i) * 14}px)"
			style:opacity={p >= 2 ? 0.45 : 1}
		/>
	{/each}
	{#each ORDER as cat, k (cat)}
		<rect
			class="t ox fill c{cat + 1}"
			x="100"
			y={20 + k * 26}
			width={COUNT[cat] * 36}
			height="16"
			rx="4"
			style:transform={p >= 2 ? 'none' : 'scaleX(0)'}
		/>
		<text class="label t" x={104 + COUNT[cat] * 36} y={33 + k * 26} style:opacity={p >= 3 ? 1 : 0}>
			{COUNT[cat]}
		</text>
	{/each}
	<path class="axis" d="M96,14 V100" />
</svg>
