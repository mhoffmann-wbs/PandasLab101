<!--
	Tile illustration, 4 phases: three groups of two rows; each group gets a verdict (tick or cross); the
	failing group fades; the surviving groups close the gap.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const KEEP = [true, false, true];
	const gy = (g: number) => 8 + g * (2 * P + 6);
	// groups after the dropped one move up by one group height
	const up = (g: number) => (p >= 3 && g > 1 ? -(2 * P + 6) : 0);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g transform="translate(36 0)">
		{#each range(3) as g (g)}
			<g
				class="t c{g + 1}"
				style:transform={tr(0, up(g))}
				style:opacity={p >= 2 && !KEEP[g] ? 0.12 : 1}
			>
				{#each [0, 1] as r (r)}
					<rect class="fill" x="52" y={gy(g) + r * P} width="22" height="14" rx="2" />
					<rect class="cell" x="77" y={gy(g) + r * P} width="64" height="14" rx="2" />
				{/each}
				<path class="line" d="M48,{gy(g)}v{P + 14}" />
			</g>
			<g class="t" style:opacity={p >= 1 && p < 3 ? 1 : 0}>
				{#if KEEP[g]}
					<path class="line" style="--c: var(--good)" d="M160,{gy(g) + 17} l8,8 l16,-16" />
				{:else}
					<path class="line bad" d="M162,{gy(g) + 9} l16,16 m0,-16 l-16,16" />
				{/if}
			</g>
		{/each}
	</g>
</svg>
