<!--
	Tile illustration, 4 phases: a ragged table on the left; three step chips joined by a pipe; the table
	moves along the pipe, shedding a bad row at each step; it arrives tidy on the right.
-->
<script lang="ts">
	import { ART_H, ART_W, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const ROWS = 5;
	const LEN = [30, 22, 34, 18, 26];
	const BAD = [false, true, false, true, false];
	const STEPS = [86, 120, 154];
	const shift = $derived(p >= 3 ? 150 : p >= 2 ? 72 : 0);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		<line class="line c3" x1="56" y1="60" x2="200" y2="60" />
		{#each STEPS as x, i (i)}
			<rect class="ink" x={x - 12} y="50" width="24" height="20" rx="4" />
			<circle class="dot c3" cx={x} cy="60" r="4" />
		{/each}
	</g>
	<g class="t" style:transform={tr(shift)}>
		{#each range(ROWS) as r (r)}
			<rect
				class="fill t {BAD[r] ? 'hot' : 'c1'}"
				x="12"
				y={24 + r * 16}
				width={BAD[r] ? LEN[r] : 34}
				height="11"
				rx="2"
				style:opacity={p >= 2 && BAD[r] ? 0 : 1}
			/>
		{/each}
	</g>
</svg>
