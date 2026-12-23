<!--
	Tile illustration, 4 phases: a table with a two-level row index (outer spans, inner keys) and values; the
	first outer group lights up (loc with one label); the inner level A lights up in every group (xs); the
	selected rows are pulled out to the right as a short table.
-->
<script lang="ts">
	import { ART_H, ART_W, P, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	// rows: [outer g, inner v]
	const ROWS = [
		[0, 0],
		[0, 1],
		[0, 2],
		[1, 0],
		[1, 1],
		[2, 0]
	];
	// the rows with inner level 0 move into a short table
	const SEL = [0, 3, 5];
	const Y = (r: number) => 8 + r * P;
	const sel = (g: number, v: number) => (p === 1 && g === 0) || (p >= 2 && v === 0);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill c1" x="14" y={Y(0)} width="16" height={3 * P - 3} rx="2" />
	<rect class="fill c2" x="14" y={Y(3)} width="16" height={2 * P - 3} rx="2" />
	<rect class="fill c3" x="14" y={Y(5)} width="16" height="14" rx="2" />
	{#each ROWS as [g, v], r (r)}
		<rect class="soft c{v + 4}" x="34" y={Y(r)} width="26" height="14" rx="2" />
		<rect
			class="t cell"
			class:hot={sel(g, v)}
			x="63"
			y={Y(r)}
			width="40"
			height="14"
			rx="2"
			style:transform={p >= 3 && v === 0 ? tr(110, (g - r) * 0 + (SEL.indexOf(r) - r) * P) : 'none'}
			style:opacity={p >= 3 && v !== 0 ? 0.35 : 1}
		/>
	{/each}
</svg>
