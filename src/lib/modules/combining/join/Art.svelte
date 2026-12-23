<!--
	Tile illustration, 4 phases: a table and a lookup table in another row order; the lookup's key column
	becomes a thin index strip; its rows line up with the left table by key; it docks to the right of it.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const y = (r: number) => 22 + r * P;
	// row position of key k in the lookup table before it is aligned
	const POS = [1, 2, 0];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g transform="translate(60 0)">
		{#each range(3) as k (k)}
			<rect class="cell c{k + 1}" x="10" y={y(k)} width="26" height="14" rx="2" />
			<rect class="cell" x="39" y={y(k)} width="26" height="14" rx="2" />
			<g
				class="t c{k + 1}"
				style:transform={tr(p >= 3 ? 0 : 44, p >= 2 ? 0 : (POS[k] - k) * P)}
				style:transition-delay="{p === 2 ? k * 60 : 0}ms"
			>
				<rect
					class="t cell"
					x="68"
					y={y(k)}
					width={p >= 1 ? 8 : 26}
					height="14"
					rx="2"
					style:opacity={p >= 1 ? 0 : 1}
				/>
				<rect
					class="t fill"
					x="68"
					y={y(k)}
					width="8"
					height="14"
					rx="2"
					style:opacity={p >= 1 ? 1 : 0}
				/>
				<rect
					class="t soft"
					x="79"
					y={y(k)}
					width="26"
					height="14"
					rx="2"
					style:transform={tr(p >= 1 ? 0 : 18)}
				/>
			</g>
		{/each}
	</g>
</svg>
