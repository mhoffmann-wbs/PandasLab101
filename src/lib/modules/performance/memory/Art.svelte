<!--
	Tile illustration, 4 phases: one memory bar per column; the float column shrinks (float32); the text
	column shrinks a lot (category); one column is dropped (usecols) and leaves a dashed ghost.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const rows = [
		{ y: 22, w: 150, c: 'c1', to: 0.5, at: 1 },
		{ y: 44, w: 190, c: 'c2', to: 0.15, at: 2 },
		{ y: 66, w: 120, c: 'c3', to: 0, at: 3 },
		{ y: 88, w: 70, c: 'c4', to: 1, at: 9 }
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M24,12V108" />
	{#each rows as r (r.y)}
		<rect
			class="t ghost {r.c}"
			x="24"
			y={r.y}
			width={r.w}
			height="16"
			rx="3"
			style:opacity={p >= r.at ? 1 : 0}
		/>
		<rect
			class="t fill {r.c}"
			x="24"
			y={r.y}
			width={r.w}
			height="16"
			rx="3"
			style:transform="scaleX({p >= r.at ? r.to : 1})"
			style:transform-origin="24px 0"
			style:transform-box="view-box"
		/>
	{/each}
</svg>
