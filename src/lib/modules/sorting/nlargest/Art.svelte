<!--
	Tile illustration, 4 phases: six bars in table order; the three largest light up; the rest fade away; the
	top three move to the top in descending order.
-->
<script lang="ts">
	import { ART_H, ART_W, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const V = [60, 108, 84, 36, 72, 48];
	const TOP = [1, 2, 4];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="40" y="12" width="150" height="9" rx="3" />
	{#each V as v, r (r)}
		{@const place = TOP.indexOf(r)}
		{@const top = place >= 0}
		<g
			class="t"
			style:opacity={!top && p >= 2 ? 0 : 1}
			style:transform={tr(0, top && p >= 3 ? (place - r) * 14 : 0)}
		>
			<rect class="cell" x="40" y={rowY(12, r) - 3 * r} width="150" height="12" rx="3" />
			<rect
				class="t fill"
				class:hot={top && p >= 1}
				x="40"
				y={rowY(12, r) - 3 * r}
				width={v}
				height="12"
				rx="3"
			/>
		</g>
	{/each}
</svg>
