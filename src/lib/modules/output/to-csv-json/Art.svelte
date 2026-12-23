<!--
	Tile illustration, 4 phases: a table with an index column; it is written to a CSV file whose rows start
	with the index (hot); the index is dropped (index=False); a JSON file appears next to it.
-->
<script lang="ts">
	import { ART_H, ART_W, colX, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="ink" x="14" y="26" width="12" height="14" rx="3" />
	{#each range(3) as r (r)}
		<rect class="cell hot" x="14" y={46 + r * 17} width="12" height="14" rx="3" />
	{/each}
	{#each range(2) as c (c)}
		<rect class="fill" x={colX(30, c, 26)} y="26" width="26" height="14" rx="3" />
		{#each range(3) as r (r)}
			<rect class="cell" x={colX(30, c, 26)} y={46 + r * 17} width="26" height="14" rx="3" />
		{/each}
	{/each}
	<path
		class="t line c2 wire"
		d="M92,60C104,60 104,50 114,50"
		pathLength="1"
		style:stroke-dashoffset={p >= 1 ? 0 : 1}
	/>
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		<path class="ink" d="M116,14H148L158,24V104H116Z" />
		<path class="axis" d="M148,14V24H158" />
		{#each range(4) as r (r)}
			<g>
				<rect
					class="t cell hot"
					x="121"
					y={32 + r * 17}
					width="8"
					height="8"
					rx="2"
					style:opacity={p >= 2 && p < 3 ? 1 : 0}
				/>
				<rect class="fill c2" x="133" y={32 + r * 17} width="8" height="8" rx="2" />
				<rect class="fill c2" x="144" y={32 + r * 17} width="6" height="8" rx="2" />
			</g>
		{/each}
	</g>
	<path
		class="t line c2 wire"
		d="M162,60H176"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 ? 0 : 1}
	/>
	<g class="t" style:opacity={p >= 3 ? 1 : 0}>
		<path class="ink" d="M178,14H210L220,24V104H178Z" />
		<path class="axis" d="M210,14V24H220" />
		<text class="label" x="199" y="68" text-anchor="middle" style="font-size: 18px">{'{ }'}</text>
	</g>
</svg>
