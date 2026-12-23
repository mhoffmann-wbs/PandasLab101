<!--
	Tile illustration, 4 phases: two small tables with keys A B C and B C D (colour = key); the result shows
	inner (B, C), then left (adds A), right (adds D) and outer (all four). Missing partners are dashed.
-->
<script lang="ts">
	import { ART_H, ART_W, P } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const y = (r: number) => 12 + r * P;
	// rows A B C D: [in left, in right, shown in phases 0 .. 3]
	const ROWS: [boolean, boolean, boolean[]][] = [
		[true, false, [false, true, false, true]],
		[true, true, [true, true, true, true]],
		[true, true, [true, true, true, true]],
		[false, true, [false, false, true, true]]
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="8" y="2" width="28" height="7" rx="3" />
	<rect class="fill c2" x="40" y="2" width="28" height="7" rx="3" />
	<rect class="fill" x="108" y="2" width="114" height="7" rx="3" />
	{#each ROWS as [l, r, show], k (k)}
		{#if l}
			<rect class="cell c{k + 1}" x="8" y={y(k)} width="28" height="14" rx="2" />
		{/if}
		{#if r}
			<rect class="cell c{k + 1}" x="40" y={y(k)} width="28" height="14" rx="2" />
		{/if}
		<g class="t" style:opacity={show[p] ? 1 : 0.12}>
			{#if l}
				<rect class="fill c{k + 1}" x="108" y={y(k)} width="56" height="14" rx="2" />
			{:else}
				<rect class="null" x="108" y={y(k)} width="56" height="14" rx="2" />
			{/if}
			{#if r}
				<rect class="fill c{k + 1}" x="167" y={y(k)} width="56" height="14" rx="2" />
			{:else}
				<rect class="null" x="167" y={y(k)} width="56" height="14" rx="2" />
			{/if}
		</g>
	{/each}
	<path class="guide" d="M84,10V82" />
</svg>
