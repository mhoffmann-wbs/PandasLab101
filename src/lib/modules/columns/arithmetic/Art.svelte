<!--
	Tile illustration, 3 phases: two columns of bars (b has a gap); a dashed result column and an operator
	appear; the result fills in every row at once, the gap stays a gap.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 3);
	const p = $derived(art.phase);
	const A = [44, 30, 52, 24];
	const B = [30, 0, 36, 20];
	const R = [66, 0, 82, 44];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="16" y="12" width="56" height="9" rx="3" />
	<rect class="fill c4" x="86" y="12" width="56" height="9" rx="3" />
	<rect class="t fill c3" class:ghost={p < 2} x="168" y="12" width="56" height="9" rx="3" />
	{#each range(4) as r (r)}
		{@const y = rowY(8, r) + 4}
		<rect class="cell" x="16" {y} width="56" height="14" rx="3" />
		<rect class="fill" x="16" {y} width={A[r]} height="14" rx="3" />
		{#if B[r]}
			<rect class="cell c4" x="86" {y} width="56" height="14" rx="3" />
			<rect class="fill c4" x="86" {y} width={B[r]} height="14" rx="3" />
		{:else}
			<rect class="null" x="86" {y} width="56" height="14" rx="3" />
		{/if}
		{#if R[r]}
			<rect
				class="t fill c3 ox"
				x="168"
				{y}
				width={R[r]}
				height="14"
				rx="3"
				style:transform={p >= 2 ? 'none' : 'scaleX(0)'}
			/>
		{:else}
			<rect
				class="t null"
				x="168"
				{y}
				width="56"
				height="14"
				rx="3"
				style:opacity={p >= 2 ? 1 : 0}
			/>
		{/if}
	{/each}
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		<text class="label" x="76" y="62">+</text>
		<text class="label" x="148" y="62">=</text>
	</g>
</svg>
