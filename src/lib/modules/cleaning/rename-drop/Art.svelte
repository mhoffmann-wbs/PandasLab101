<!--
	Tile illustration, 4 phases: a table with four columns; one header is picked; it takes a new colour (new
	name); another column is dropped and its slot collapses.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const COL = ['c1', 'c2', 'c5', 'c4'];
	const X = (c: number) => 28 + c * 46;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(4) as i (i)}
		<g
			class="t oc"
			style:opacity={i === 3 && p >= 3 ? 0 : 1}
			style:transform={i === 3 && p >= 3 ? 'scaleX(0.2)' : 'none'}
		>
			<rect
				class="t fill {COL[i]}"
				class:c3={i === 1 && p >= 2}
				x={X(i)}
				y="20"
				width="42"
				height="12"
				rx="3"
			/>
			<rect
				class="t cell {COL[i]}"
				class:no={i === 3 && p === 2}
				x={X(i)}
				y="34"
				width="42"
				height="64"
				rx="3"
			/>
			{#each range(4) as r (r)}
				<rect
					class="soft {COL[i]}"
					x={X(i) + 6}
					y={42 + r * 14}
					width={20 + ((r * 7 + i * 5) % 14)}
					height="6"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
	<rect
		class="t ghost c3"
		x={X(1) - 3}
		y="17"
		width="48"
		height="18"
		rx="4"
		style:opacity={p === 1 ? 1 : 0}
	/>
	<g class="t" style:opacity={p === 2 ? 1 : 0}>
		<path
			class="line bad"
			style:stroke-width="2"
			d="M{X(3) + 13},50 L{X(3) + 29},66 M{X(3) + 29},50 L{X(3) + 13},66"
		/>
	</g>
</svg>
