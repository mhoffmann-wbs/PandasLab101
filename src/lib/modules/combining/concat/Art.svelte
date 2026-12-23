<!--
	Tile illustration, 4 phases: two tables side by side; the second slides under the first; index labels
	0 1 2 0 1 2 show the repeated labels; ignore_index renumbers them 0 … 5.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const y = (r: number) => 8 + r * P;
	const X = 90;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each [0, 1] as t (t)}
		<g class="t c{t + 1}" style:transform={p >= 1 ? 'none' : tr(t ? 56 : -56, t ? -3 * P : 0)}>
			{#each range(3) as r (r)}
				{#each range(3) as c (c)}
					<rect
						class={c ? 'cell' : 'fill'}
						x={X + c * 30}
						y={y(r + t * 3)}
						width="27"
						height="14"
						rx="2"
					/>
				{/each}
			{/each}
		</g>
	{/each}
	<g class="t" style:opacity={p === 2 ? 1 : 0}>
		{#each range(6) as r (r)}
			<text class="label" x={X - 8} y={y(r) + 11} text-anchor="end">{r % 3}</text>
		{/each}
	</g>
	<g class="t" style:opacity={p >= 3 ? 1 : 0}>
		{#each range(6) as r (r)}
			<text class="label" x={X - 8} y={y(r) + 11} text-anchor="end">{r}</text>
		{/each}
	</g>
	<path class="t guide" d="M{X - 2},{y(3) - 2}H{X + 88}" style:opacity={p >= 1 ? 1 : 0} />
</svg>
