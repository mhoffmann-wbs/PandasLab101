<!--
	Tile illustration, 4 phases: rows drawn as patterns of coloured pips, two of them identical; a bracket joins
	the pair; the repeat is flagged; it is dropped and the rows below move up.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const ROWS = [
		['c1', 'c2', 'c5'],
		['c3', 'c1', 'c2'],
		['c2', 'c5', 'c4'],
		['c3', 'c1', 'c2'],
		['c5', 'c4', 'c1']
	];
	const DUP = 3;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="50" y="12" width="110" height="9" rx="3" />
	{#each ROWS as row, r (r)}
		{@const y = rowY(12, r)}
		<g
			class="t"
			style:opacity={r === DUP && p >= 3 ? 0 : 1}
			style:transform={tr(0, r > DUP && p >= 3 ? -17 : 0)}
		>
			<rect
				class="t cell"
				class:no={r === DUP && p === 2}
				class:hot={r === 1 && p === 1}
				x="50"
				{y}
				width="110"
				height="14"
				rx="3"
			/>
			{#each row as c, i (i)}
				<rect class="fill {c}" x={58 + i * 34} y={y + 3} width="26" height="8" rx="2" />
			{/each}
		</g>
	{/each}
	<path
		class="line wire t"
		style:stroke-width="1.5"
		d="M44,{rowY(12, 1) + 7} H38 V{rowY(12, DUP) + 7} H44"
		pathLength="1"
		style:stroke-dashoffset={p >= 1 && p < 3 ? 0 : 1}
	/>
	<g class="t" style:opacity={p === 2 ? 1 : 0}>
		{#each range(5) as r (r)}
			<rect
				class="t"
				class:no={r === DUP}
				class:ok={r !== DUP}
				x="172"
				y={rowY(12, r) + 2}
				width="10"
				height="10"
				rx="2"
			/>
		{/each}
	</g>
</svg>
