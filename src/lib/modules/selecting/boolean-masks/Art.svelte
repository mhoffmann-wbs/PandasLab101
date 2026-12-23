<!--
	Tile illustration, 4 phases: a column of rows; a True/False mask column appears beside it; the False
	rows fade out; the True rows slide together.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const MASK = [true, false, true, true, false];
	const KEPT = [0, 0, 1, 2, 0];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each MASK as keep, r (r)}
		<g
			class="t"
			style:opacity={p >= 2 && !keep ? 0.12 : 1}
			style:transform="translate(0, {p >= 3 && keep ? (KEPT[r] - r) * 17 : 0}px)"
		>
			<rect
				class="cell"
				class:ok={p >= 2 && keep}
				x="50"
				y={14 + r * 17}
				width="70"
				height="14"
				rx="3"
			/>
			<rect class="fill" x="56" y={19 + r * 17} width={30 + ((r * 13) % 4) * 8} height="4" rx="2" />
			<g class="t" style:opacity={p >= 1 && p < 3 ? 1 : 0}>
				<rect class="ink" x="134" y={14 + r * 17} width="28" height="14" rx="3" />
				{#if keep}
					<path
						class="line"
						style="--c: var(--good); stroke-width: 2"
						d="M142,21 L146,25 L154,17"
					/>
				{:else}
					<path class="line bad" style="stroke-width: 2" d="M143,18 L153,24 M153,18 L143,24" />
				{/if}
			</g>
		</g>
	{/each}
</svg>
