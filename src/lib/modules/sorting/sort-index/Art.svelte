<!--
	Tile illustration, 4 phases: rows with scrambled index labels; the index column lights up; the rows move into
	label order; the labels are replaced by a fresh 0 to 4 (reset_index).
-->
<script lang="ts">
	import { ART_H, ART_W, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const LABEL = [7, 2, 9, 4, 5];
	const PLACE = LABEL.map((v) => LABEL.filter((w) => w < v).length);
	const W = [70, 100, 50, 86, 62];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="70" y="12" width="110" height="9" rx="3" />
	<rect
		class="t fill c2"
		x="40"
		y="12"
		width="24"
		height="9"
		rx="3"
		style:opacity={p >= 1 ? 1 : 0.35}
	/>
	{#each LABEL as l, r (r)}
		{@const y = rowY(12, r)}
		<g class="t" style:transform={tr(0, p >= 2 ? (PLACE[r] - r) * 17 : 0)}>
			<rect
				class="t"
				class:hot={p >= 1 && p < 3}
				class:soft={p < 1 || p >= 3}
				class:c2={p < 1 || p >= 3}
				x="40"
				{y}
				width="24"
				height="14"
				rx="3"
			/>
			<text class="label" x="48" y={y + 11} style="font-size: 10px">{p >= 3 ? PLACE[r] : l}</text>
			<rect class="cell" x="70" {y} width="110" height="14" rx="3" />
			<rect class="fill" x="70" {y} width={W[r]} height="14" rx="3" />
		</g>
	{/each}
</svg>
