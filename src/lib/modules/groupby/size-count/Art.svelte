<!--
	Tile illustration, 4 phases: five rows of one group, two of them missing a value; a long bar counts the
	rows (size); a shorter bar counts only the present values (count) while the empty cells are marked.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const EMPTY = [false, true, false, true, false];
	const U = 20;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(5) as r (r)}
		<rect class="fill" x="16" y={10 + r * P} width="24" height="14" rx="2" />
		{#if EMPTY[r]}
			<rect
				class="t cell no"
				x="43"
				y={10 + r * P}
				width="46"
				height="14"
				rx="2"
				style:opacity={p >= 3 ? 1 : 0}
			/>
			<rect class="null" x="43" y={10 + r * P} width="46" height="14" rx="2" />
		{:else}
			<rect class="cell" x="43" y={10 + r * P} width="46" height="14" rx="2" />
		{/if}
	{/each}
	<g class="c1">
		<rect
			class="t fill ox"
			x="116"
			y="26"
			width={5 * U}
			height="16"
			rx="3"
			style:transform={p >= 1 ? 'none' : 'scaleX(0)'}
		/>
		{#each range(5) as k (k)}
			<path class="axis" d="M{116 + k * U},46v6" />
		{/each}
	</g>
	<g class="c2">
		<rect
			class="t fill ox"
			x="116"
			y="62"
			width={3 * U}
			height="16"
			rx="3"
			style:transform={p >= 2 ? 'none' : 'scaleX(0)'}
		/>
		{#each range(5) as k (k)}
			<path class="axis" d="M{116 + k * U},82v6" />
		{/each}
	</g>
</svg>
