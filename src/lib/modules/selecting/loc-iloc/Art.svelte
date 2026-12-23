<!--
	Tile illustration, 5 phases: rows carry a label (letters, shuffled) and a position (0 1 2 3); loc picks
	the row by its label; iloc picks by position and hits a different row; both lit together at the end.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const LABELS = ['c', 'a', 'd', 'b'];
	// loc["a"] is row 1; iloc[2] is row 2 ("d")
	const LOC = 1;
	const ILOC = 2;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<text class="label" x="48" y="10" text-anchor="middle" style="font-size: 9px">loc</text>
	<text class="label" x="190" y="10" text-anchor="middle" style="font-size: 9px">iloc</text>
	{#each range(4) as r (r)}
		{@const y = 20 + r * 20}
		<rect
			class="ink t"
			class:lit={(p === 1 || p >= 3) && r === LOC}
			x="30"
			{y}
			width="24"
			height="16"
			rx="3"
		/>
		<text class="label" x="42" y={y + 12} text-anchor="middle">{LABELS[r]}</text>
		<rect
			class="cell t"
			class:hot={(p === 1 || p >= 3) && r === LOC}
			class:ok={(p === 2 || p >= 3) && r === ILOC}
			x="60"
			{y}
			width="120"
			height="16"
			rx="3"
		/>
		<rect class="fill" x="68" y={y + 6} width={36 + ((r * 19) % 5) * 12} height="4" rx="2" />
		<rect
			class="ink t"
			class:lit={(p === 2 || p >= 3) && r === ILOC}
			x="186"
			{y}
			width="24"
			height="16"
			rx="3"
		/>
		<text class="label" x="198" y={y + 12} text-anchor="middle">{r}</text>
	{/each}
</svg>
