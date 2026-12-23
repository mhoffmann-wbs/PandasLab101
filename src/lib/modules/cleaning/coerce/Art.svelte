<!--
	Tile illustration, 4 phases: text cells with one bad value; the bad one is flagged; the good cells turn into
	numeric bars; the bad cell becomes an empty (NaN) cell instead of an error.
-->
<script lang="ts">
	import { ART_H, ART_W, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const TXT = ['3.1', '7', '??', '12'];
	const W = [34, 20, 0, 52];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="40" y="12" width="70" height="9" rx="3" />
	<rect
		class="t fill c3"
		x="130"
		y="12"
		width="70"
		height="9"
		rx="3"
		style:opacity={p >= 2 ? 1 : 0}
	/>
	{#each TXT as s, r (r)}
		{@const y = rowY(8, r) + 4}
		{@const bad = !W[r]}
		<rect
			class="t cell"
			class:no={bad && p >= 1 && p < 3}
			class:null={bad && p >= 3}
			x="40"
			{y}
			width="70"
			height="14"
			rx="3"
		/>
		<text class="t label" x="48" y={y + 11} style:opacity={bad && p >= 3 ? 0 : 1}>{s}</text>
		<path
			class="line wire t"
			style:stroke-width="1.5"
			d="M114,{y + 7} H124 M120,{y + 3} L124,{y + 7} L120,{y + 11}"
			pathLength="1"
			style:stroke-dashoffset={p >= 2 ? 0 : 1}
		/>
		{#if bad}
			<rect
				class="t null"
				x="130"
				{y}
				width="70"
				height="14"
				rx="3"
				style:opacity={p >= 3 ? 1 : 0}
			/>
		{:else}
			<rect
				class="t cell c3"
				x="130"
				{y}
				width="70"
				height="14"
				rx="3"
				style:opacity={p >= 2 ? 1 : 0}
			/>
			<rect
				class="t fill c3 ox"
				x="130"
				{y}
				width={W[r]}
				height="14"
				rx="3"
				style:transform={p >= 2 ? 'none' : 'scaleX(0)'}
			/>
		{/if}
	{/each}
</svg>
