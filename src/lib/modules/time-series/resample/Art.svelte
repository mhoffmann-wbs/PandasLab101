<!--
	Tile illustration, 4 phases: many timestamped dots on a line; bin borders; each bin collapses into one bar;
	an empty bin stays as a dashed ghost.
-->
<script lang="ts">
	import { ART_H, ART_W, BASE, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	// four bins of 50 px from x = 20; the third one has no dots
	const BX = [20, 70, 120, 170];
	const dots = [[8, 17, 25, 36], [6, 20, 31, 44], [], [10, 18, 33, 41]];
	const bars = [34, 52, 0, 40];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M16,{BASE}H226" />
	{#each [20, 70, 120, 170, 220] as x (x)}
		<path class="t guide" d="M{x},24V{BASE}" style:opacity={p >= 1 ? 1 : 0} />
	{/each}
	{#each dots as ds, b (b)}
		{#each ds as d, k (k)}
			<circle
				class="t dot"
				cx={BX[b] + d}
				cy={BASE - 8}
				r="3.5"
				style:opacity={p >= 2 ? 0 : 1}
				style:transform={tr(0, p >= 2 ? -10 : 0)}
			/>
		{/each}
		{#if bars[b]}
			<rect
				class="t fill c3 grow oc"
				x={BX[b] + 8}
				y={BASE - bars[b]}
				width="34"
				height={bars[b]}
				rx="3"
				style:transform={p >= 2 ? 'scaleY(1)' : 'scaleY(0)'}
				style:transform-origin="50% 100%"
			/>
		{:else}
			<rect
				class="t ghost"
				x={BX[b] + 8}
				y={BASE - 20}
				width="34"
				height="20"
				rx="3"
				style:opacity={p >= 3 ? 1 : 0}
			/>
		{/if}
	{/each}
</svg>
