<!--
	Tile illustration, 4 phases: two True/False masks side by side (blue, purple); an "&" joins them; only
	rows where both are True stay green in the result column; the result is negated with "~" (red).
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const A = [true, true, false, true, false];
	const B = [true, false, true, true, false];
	const AND = A.map((a, i) => a && B[i]);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(5) as r (r)}
		{@const y = 16 + r * 17}
		<rect class="cell c1" class:ok={A[r]} x="28" {y} width="30" height="14" rx="3" />
		<rect class="cell c3" class:ok={B[r]} x="92" {y} width="30" height="14" rx="3" />
		<g class="t" style:opacity={p >= 2 ? 1 : 0}>
			<rect class="ink" class:lit={AND[r]} x="170" {y} width="40" height="14" rx="3" />
			{#if p >= 3}
				<rect
					class="no t"
					x="172"
					y={y + 2}
					width="36"
					height="10"
					rx="2"
					style:opacity={AND[r] ? 1 : 0}
				/>
			{/if}
		</g>
	{/each}
	<text class="label" x="75" y="52" text-anchor="middle" style="font-size: 20px">&amp;</text>
	<g class="t" style:opacity={p >= 1 ? 1 : 0}>
		<path
			class="line"
			style="--c: var(--ink-2); stroke-width: 2"
			d="M62,68 H88 M82,62 L88,68 L82,74"
		/>
	</g>
	<g class="t" style:opacity={p >= 2 ? 1 : 0}>
		<path
			class="line"
			style="--c: var(--ink-2); stroke-width: 2"
			d="M126,66 H164 M158,60 L164,66 L158,72"
		/>
	</g>
	<text class="label t" x="190" y="108" text-anchor="middle" style:opacity={p >= 3 ? 1 : 0}>~</text>
</svg>
