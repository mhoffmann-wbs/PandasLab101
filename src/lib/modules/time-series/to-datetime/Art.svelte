<!--
	Tile illustration, 4 phases: three text cells (wavy strokes); wires carry them over; the cells become
	solid datetime cells; a clock face marks the parsed result.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const rows = [26, 48, 70];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill c3" x="124" y="10" width="76" height="9" rx="3" />
	<rect class="ink" x="40" y="10" width="76" height="9" rx="3" />
	{#each rows as y, i (y)}
		<rect class="ink" x="40" {y} width="76" height="16" rx="3" />
		<path class="line dashed" style="--c: var(--ink-2)" d="M48,{y + 8}q5,-5 10,0t10,0t10,0t10,0" />
		<path
			class="t line wire c3"
			d="M120,{y + 8}H124"
			pathLength="1"
			style:stroke-dashoffset={p >= 1 ? 0 : 1}
		/>
		<rect
			class="t cell c3"
			x="124"
			{y}
			width="76"
			height="16"
			rx="3"
			style:opacity={p >= 2 ? 1 : 0}
			style:transition-delay="{i * 90}ms"
		/>
		<rect
			class="t null c3"
			x="124"
			{y}
			width="76"
			height="16"
			rx="3"
			style:opacity={p >= 2 ? 0 : p >= 1 ? 1 : 0}
		/>
		<g class="t" style:opacity={p >= 3 ? 1 : 0} style:transition-delay="{i * 90}ms">
			<circle class="ink" cx="136" cy={y + 8} r="5.5" />
			<path
				class="line"
				style="--c: var(--ink-2); stroke-width: 1.5"
				d="M136,{y + 5}V{y + 8}H{139}"
			/>
			<rect class="ink" x="150" y={y + 5} width="38" height="6" rx="2" />
		</g>
	{/each}
</svg>
