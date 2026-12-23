<!--
	Tile illustration, 3 phases: a time axis with regularly spaced readings; three harvests drop in between them;
	each harvest draws a wire back to the latest reading before it.
-->
<script lang="ts">
	import { ART_H, ART_W, BASE, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 3);
	const p = $derived(art.phase);
	const rx = (i: number) => 24 + i * 30;
	// harvest x, and the index of the latest reading before it
	const H: [number, number][] = [
		[40, 0],
		[116, 3],
		[188, 5]
	];
	const hy = 36;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M14,{BASE}H226" />
	{#each range(7) as i (i)}
		<circle class="dot c2" cx={rx(i)} cy={BASE} r="4" />
	{/each}
	{#each H as [x, i] (x)}
		<path
			class="t line wire"
			d="M{x},{hy + 8}Q{(x + rx(i)) / 2},{BASE - 6} {rx(i)},{BASE - 6}"
			pathLength="1"
			style:stroke-dashoffset={p >= 2 ? 0 : 1}
		/>
		<g class="t" style:opacity={p >= 1 ? 1 : 0} style:transform={tr(0, p >= 1 ? 0 : -14)}>
			<rect class="cell hot" x={x - 8} y={hy - 8} width="16" height="16" rx="3" />
		</g>
	{/each}
</svg>
