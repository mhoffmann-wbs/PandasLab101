<!--
	Tile illustration, 4 phases: a column of bars; a threshold line is drawn; the bars that fail the condition
	light up; they are replaced by one fixed short bar.
-->
<script lang="ts">
	import { ART_H, ART_W, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const V = [90, 40, 120, 30, 100];
	const LIM = 70;
	const X = 40;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x={X} y="12" width="150" height="9" rx="3" />
	{#each V as v, r (r)}
		{@const y = rowY(12, r)}
		{@const fail = v < LIM}
		<rect class="cell" x={X} {y} width="150" height="14" rx="3" />
		<rect
			class="t fill"
			class:hot={fail && p === 2}
			class:c3={fail && p >= 3}
			x={X}
			{y}
			width={fail && p >= 3 ? 56 : v}
			height="14"
			rx="3"
		/>
	{/each}
	<path
		class="guide wire t"
		d="M{X + LIM},24 V112"
		pathLength="1"
		style:stroke-dashoffset={p >= 1 ? 0 : 1}
	/>
</svg>
