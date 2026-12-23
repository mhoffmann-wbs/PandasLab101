<!--
	Tile illustration, 4 phases: two groups of three values; three result headers appear (one colour per
	aggregation); the first group fans out into three result cells; then the second group.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const W = [30, 46, 38];
	const RY = [32, 78];
	const gy = (g: number) => 12 + g * (3 * P + 8);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		{#each range(3) as a (a)}
			<rect class="fill c{a + 3}" x={110 + a * 40} y="10" width="36" height="9" rx="3" />
		{/each}
	</g>
	{#each [0, 1] as g (g)}
		<g class="c{g + 1}">
			{#each range(3) as r (r)}
				<rect class="cell" x="14" y={gy(g) + r * P} width={W[(r + g) % 3]} height="14" rx="2" />
			{/each}
			{#each range(3) as a (a)}
				<path
					class="t line wire"
					style="--c: var(--series-{a + 3})"
					d="M{14 + 46 + 6},{gy(g) + 1.5 * P - 3}C100,{gy(g) + 1.5 * P - 3} 100,{RY[g] + 2 + 7}
						{108 + a * 40},{RY[g] + 2 + 7}"
					pathLength="1"
					style:stroke-dashoffset={p >= g + 2 ? 0 : 1}
					style:opacity="0.5"
				/>
				<rect
					class="t fill oc"
					style="--c: var(--series-{a + 3})"
					x={110 + a * 40}
					y={RY[g] + 2}
					width="36"
					height="14"
					rx="3"
					style:transform={p >= g + 2 ? 'none' : 'scale(0)'}
				/>
			{/each}
		</g>
	{/each}
</svg>
