<!--
	Tile illustration, 4 phases: rows of text made of letter blocks with stray spaces at both ends (one missing
	value); the spaces light up; they collapse; the letters turn into the cleaned colour.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const LEN = [5, 4, 0, 6, 3];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="50" y="12" width="140" height="9" rx="3" />
	{#each LEN as n, r (r)}
		{@const y = rowY(12, r)}
		{#if n}
			<rect class="cell" x="50" {y} width="140" height="14" rx="3" />
			<rect
				class="t ox oc"
				class:hot={p === 1}
				class:soft={p !== 1}
				x="54"
				y={y + 2}
				width="10"
				height="10"
				rx="2"
				style:transform={p >= 2 ? 'scaleX(0)' : 'none'}
				style:opacity={p >= 2 ? 0 : 1}
			/>
			<rect
				class="t ox oc"
				class:hot={p === 1}
				class:soft={p !== 1}
				x="176"
				y={y + 2}
				width="10"
				height="10"
				rx="2"
				style:transform={p >= 2 ? 'scaleX(0)' : 'none'}
				style:opacity={p >= 2 ? 0 : 1}
			/>
			{#each range(n) as i (i)}
				<rect
					class="t fill"
					class:c3={p >= 3}
					x={64 + i * 17}
					y={y + 3}
					width="12"
					height="8"
					rx="2"
					style:transform={tr(p >= 2 ? 0 : 6)}
				/>
			{/each}
		{:else}
			<rect class="null" x="50" {y} width="140" height="14" rx="3" />
		{/if}
	{/each}
</svg>
