<!--
	Tile illustration, 5 phases: a 4-column table as read by default; usecols fades two columns out;
	parse_dates turns one column into a clock-like tag; dtype tags the others; na_values turns a "-" cell
	into a dashed empty one.
-->
<script lang="ts">
	import { ART_H, ART_W, colX, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const W = 38;
	const X0 = 36;
	const out = (c: number) => (c === 1 || c === 3) && p >= 1;
	const DASH = '1,2';
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(4) as c (c)}
		<g class="t" style:opacity={p === 0 || !out(c) ? 1 : 0.15}>
			<rect class="fill c{c + 1}" x={colX(X0, c, W)} y="6" width={W} height="9" rx="3" />
			{#each range(4) as r (r)}
				{@const gap = DASH === r + ',' + c}
				<rect
					class="t cell c{c + 1}"
					class:null={gap && p >= 4}
					class:no={gap && p === 3}
					x={colX(X0, c, W)}
					y={rowY(6, r)}
					width={W}
					height="14"
					rx="3"
				/>
				{#if !gap || p < 4}
					<rect
						class="fill c{c + 1}"
						x={colX(X0, c, W) + 5}
						y={rowY(6, r) + 5}
						width={gap ? 6 : 12 + ((r + c) % 3) * 6}
						height="4"
						rx="2"
					/>
				{/if}
			{/each}
		</g>
		<g class="t c{c + 1}" style:opacity={p >= 2 && !out(c) ? 1 : 0}>
			<rect class="soft" x={colX(X0, c, W)} y="92" width={W} height="12" rx="6" />
			{#if c === 0}
				<circle
					class="line"
					cx={colX(X0, c, W) + W / 2}
					cy="98"
					r="3.5"
					style="stroke-width: 1.5"
				/>
			{:else}
				<rect class="fill" x={colX(X0, c, W) + 12} y="96" width={W - 24} height="4" rx="2" />
			{/if}
		</g>
	{/each}
</svg>
