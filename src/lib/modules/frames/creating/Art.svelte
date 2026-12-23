<!--
	Tile illustration, 4 phases: three short lists (a dict of lists) on the left; an arrow; the columns
	stand up as a table; dtype tags close the picture.
-->
<script lang="ts">
	import { ART_H, ART_W, colX, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const COLS = ['c1', 'c2', 'c3'];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M20,28 q-6,0 -6,6 v22 q0,6 6,6 M20,28 M82,28 q6,0 6,6 v22 q0,6 -6,6" />
	{#each COLS as c, i (c)}
		<g class={c}>
			{#each range(3) as k (k)}
				<circle
					class="dot t"
					cx={24 + k * 16}
					cy={36 + i * 14}
					r="4.5"
					style:opacity={p >= 0 ? 1 : 0}
				/>
			{/each}
		</g>
	{/each}
	<path
		class="wire t"
		pathLength="1"
		d="M96,50 H122 M114,43 L122,50 L114,57"
		style="--c: var(--ink-2); stroke: var(--ink-2); fill: none; stroke-width: 2"
		style:stroke-dashoffset={p >= 1 ? 0 : 1}
	/>
	{#each COLS as c, i (c)}
		<g
			class="{c} t oc"
			style:opacity={p >= 2 ? 1 : 0}
			style:transform={p >= 2 ? 'none' : 'scale(0.6)'}
		>
			<rect class="fill" x={colX(134, i, 22)} y="18" width="22" height="9" rx="3" />
			{#each range(3) as r (r)}
				<rect class="cell" x={colX(134, i, 22)} y={rowY(18, r)} width="22" height="14" rx="3" />
			{/each}
		</g>
		<g class="t" style:opacity={p >= 3 ? 1 : 0}>
			<rect class="soft {c}" x={colX(134, i, 22)} y="86" width="22" height="10" rx="5" />
		</g>
	{/each}
</svg>
