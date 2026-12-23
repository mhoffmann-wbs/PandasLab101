<!--
	Tile illustration, 3 phases: a column of values grows; labels (the index) appear to its left; a dtype
	tag closes the picture.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 3);
	const p = $derived(art.phase);
	const W = [52, 36, 60, 44];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(4) as r (r)}
		<g class="t" style:opacity={p >= 1 ? 1 : 0}>
			<rect class="ink" x="64" y={22 + r * 17} width="26" height="14" rx="3" />
			<rect
				class="fill"
				x="71"
				y={27 + r * 17}
				width="12"
				height="4"
				rx="2"
				style="--c: var(--ink-2)"
			/>
		</g>
		<rect class="cell" x="96" y={22 + r * 17} width="70" height="14" rx="3" />
		<rect
			class="t ox fill"
			x="100"
			y={26 + r * 17}
			width={W[r]}
			height="6"
			rx="3"
			style:transform={p >= 0 ? 'none' : 'scaleX(0)'}
		/>
	{/each}
	<g class="t" style:opacity={p >= 2 ? 1 : 0}>
		<rect class="soft c2" x="96" y="92" width="34" height="12" rx="6" />
		<text class="label" x="113" y="102" text-anchor="middle">int</text>
	</g>
	<path class="axis" d="M93,20 V90" />
</svg>
