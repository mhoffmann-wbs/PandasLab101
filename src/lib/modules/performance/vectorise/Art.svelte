<!--
	Tile illustration, 4 phases: three empty time tracks; the one-expression bar fills in an instant; the
	apply bar fills partway; the loop bar needs the whole track.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const rows = [
		{ y: 20, w: 1, c: 'bad', at: 3, tag: 'for' },
		{ y: 49, w: 0.55, c: 'c3', at: 2, tag: 'fn' },
		{ y: 78, w: 0.06, c: 'ok', at: 1, tag: '[ ]' }
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each rows as r (r.y)}
		<text class="label" x="14" y={r.y + 15} text-anchor="start" style="font-size: 11px">
			{r.tag}
		</text>
		<rect class="ink" x="44" y={r.y} width="170" height="20" rx="4" />
		<rect
			class="t fill {r.c}"
			class:ok={r.c === 'ok'}
			x="44"
			y={r.y}
			width="170"
			height="20"
			rx="4"
			style:transform="scaleX({p >= r.at ? r.w : 0})"
			style:transform-origin="44px 0"
			style:transform-box="view-box"
			style:transition-duration="{r.w * 1.4 + 0.2}s"
		/>
	{/each}
	<path
		class="t line"
		style="--c: var(--good)"
		d="M224,84l4,5l8,-10"
		style:opacity={p >= 1 ? 1 : 0}
	/>
</svg>
