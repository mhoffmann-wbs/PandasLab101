<!--
	Tile illustration, 4 phases: a text expression bar (code-like tokens) over a table; the bar is checked
	row by row (ticks); rows that fail fade; the rest stay green.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const KEEP = [true, false, true, false, true];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="ink" x="26" y="6" width="188" height="20" rx="10" />
	<text class="label" x="44" y="20">"</text>
	<rect class="fill c1" x="54" y="13" width="30" height="6" rx="3" />
	<text class="label" x="92" y="21">&gt;</text>
	<rect class="fill c2" x="106" y="13" width="18" height="6" rx="3" />
	<text class="label" x="132" y="21">&amp;</text>
	<rect class="fill c3" x="146" y="13" width="26" height="6" rx="3" />
	<text class="label" x="178" y="21">==</text>
	<rect
		class="fill c4"
		x="194"
		y="13"
		width="10"
		height="6"
		rx="3"
		style="transform: translateX(-10px)"
	/>
	{#each range(5) as r (r)}
		{@const y = 34 + r * 15}
		<g class="t" style:opacity={p >= 3 && !KEEP[r] ? 0.12 : 1}>
			<rect class="cell t" class:ok={p >= 3 && KEEP[r]} x="26" {y} width="150" height="12" rx="3" />
			<rect class="fill" x="32" y={y + 4} width={40 + ((r * 23) % 5) * 14} height="4" rx="2" />
			<g class="t" style:opacity={p >= 1 && p < 3 ? 1 : 0}>
				{#if KEEP[r]}
					<path
						class="line"
						style="--c: var(--good); stroke-width: 2"
						d="M190,{y + 6} l4,4 l8,-8"
					/>
				{:else}
					<path class="line bad" style="stroke-width: 2" d="M190,{y + 2} l8,8 m0,-8 l-8,8" />
				{/if}
			</g>
		</g>
	{/each}
</svg>
