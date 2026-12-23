<!--
	Tile illustration, 4 phases: a column of repeated text (long bars in three colours); a small lookup table of
	the three distinct values with codes; the column shrinks to narrow code cells; the finished pair.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const kinds = [0, 1, 0, 2, 1, 0];
	const code = ['0', '1', '2'];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each kinds as k, i (i)}
		<rect
			class="t fill c{k + 1}"
			x="20"
			y={12 + i * 17}
			width="76"
			height="14"
			rx="3"
			style:transform={p >= 2 ? 'scaleX(0.2)' : 'none'}
			style:transform-origin="20px 0"
			style:transform-box="view-box"
		/>
		<text
			class="t label"
			x="28"
			y={23 + i * 17}
			text-anchor="middle"
			style:opacity={p >= 2 ? 1 : 0}
			style="fill: var(--surface)"
		>
			{code[k]}
		</text>
	{/each}
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		<rect class="fill" x="140" y="12" width="76" height="9" rx="3" />
		{#each [0, 1, 2] as k (k)}
			<rect class="cell c{k + 1}" x="140" y={30 + k * 17} width="18" height="14" rx="3" />
			<text class="label" x="149" y={41 + k * 17} text-anchor="middle" style="fill: var(--surface)">
				{code[k]}
			</text>
			<rect class="fill c{k + 1}" x="162" y={30 + k * 17} width="54" height="14" rx="3" />
		{/each}
	</g>
	<path
		class="t line c2 wire"
		d="M104,50H132"
		pathLength="1"
		style:stroke-dashoffset={p >= 1 ? 0 : 1}
	/>
</svg>
