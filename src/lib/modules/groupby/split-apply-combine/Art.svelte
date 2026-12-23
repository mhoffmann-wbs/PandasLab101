<!--
	Tile illustration, 4 phases: six rows with a group colour; the rows sort into their groups; each group gets
	a bracket; one result cell per group appears next to it (split, apply, combine).
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const GROUP = [0, 1, 0, 1, 1, 0];
	// row position once sorted into groups (A A A, then B B B), with a 6 px gap between the groups
	const SORTED = [0, 3, 1, 4, 5, 2];
	const gap = (pos: number) => (pos >= 3 ? 6 : 0);
	const y0 = 6;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(6) as r (r)}
		{@const to = SORTED[r]}
		<g
			class="t c{GROUP[r] ? 2 : 1}"
			style:transform={tr(0, p >= 1 ? (to - r) * P + gap(to) : 0)}
			style:transition-delay="{r * 40}ms"
		>
			<rect class="fill" x="40" y={y0 + r * P} width="20" height="14" rx="2" />
			<rect class="cell" x="63" y={y0 + r * P} width="46" height="14" rx="2" />
		</g>
	{/each}
	{#each [0, 1] as g (g)}
		<g class="c{g + 1}">
			<path
				class="t line"
				d="M116,{y0 + g * (3 * P + 6) + 1}h6v{3 * P - 5}h-6"
				pathLength="1"
				style:opacity={p >= 2 ? 1 : 0}
			/>
			<path
				class="t line wire"
				d="M122,{y0 + g * (3 * P + 6) + 1.5 * P - 3}H150"
				pathLength="1"
				style:stroke-dashoffset={p >= 3 ? 0 : 1}
			/>
			<rect
				class="t fill ox"
				x="152"
				y={y0 + g * (3 * P + 6) + 1.5 * P - 10}
				width={g ? 56 : 78}
				height="14"
				rx="3"
				style:transform={p >= 3 ? 'none' : 'scaleX(0)'}
				style:opacity={p >= 3 ? 1 : 0}
			/>
		</g>
	{/each}
</svg>
