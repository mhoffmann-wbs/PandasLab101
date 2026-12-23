<!--
	Tile illustration, 4 phases: two empty cells with == between them; a red cross (NaN is never equal to NaN);
	a row of cells with two gaps; a mask below marks exactly the gaps (isna).
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const GAP = [false, true, false, true, false, false];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="null" x="40" y="14" width="40" height="18" rx="3" />
	<rect class="null" x="160" y="14" width="40" height="18" rx="3" />
	<text class="label" x="48" y="27" style="font-size: 10px">NaN</text>
	<text class="label" x="168" y="27" style="font-size: 10px">NaN</text>
	<text class="label" x="112" y="28">==</text>
	<path class="t line bad" d="M104,14 L136,34 M136,14 L104,34" style:opacity={p >= 1 ? 1 : 0} />
	{#each GAP as g, i (i)}
		<rect class="cell" class:null={g} x={24 + i * 34} y="58" width="30" height="16" rx="3" />
		{#if !g}<rect class="fill" x={30 + i * 34} y="63" width="18" height="6" rx="2" />{/if}
		<rect
			class="t"
			class:hot={g}
			class:soft={!g}
			x={24 + i * 34}
			y="84"
			width="30"
			height="14"
			rx="3"
			style:transform={p >= 3 ? 'none' : 'scaleY(0)'}
			style:opacity={p >= 2 ? 1 : 0}
		/>
	{/each}
</svg>
