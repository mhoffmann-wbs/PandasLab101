<!--
	Tile illustration, 5 phases: a table; head lights the top rows; tail the bottom rows; info marks the
	gaps (dashed cells); describe adds a small summary bar block on the right.
-->
<script lang="ts">
	import { ART_H, ART_W, colX, range, rowY } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const ROWS = 6;
	const GAPS = ['1,2', '4,1'];
	const hot = (r: number) => (p === 1 && r < 2) || (p === 2 && r >= ROWS - 2);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as c (c)}
		<rect class="fill" x={colX(30, c, 34)} y="4" width="34" height="9" rx="3" />
	{/each}
	{#each range(ROWS) as r (r)}
		{#each range(3) as c (c)}
			{@const gap = GAPS.includes(r + ',' + c)}
			<rect
				class="t cell"
				class:hot={hot(r)}
				class:null={gap && p === 3}
				x={colX(30, c, 34)}
				y={rowY(4, r) - 0}
				width="34"
				height="14"
				rx="3"
			/>
		{/each}
	{/each}
	<g
		class="t"
		style:opacity={p >= 4 ? 1 : 0}
		style:transform={p >= 4 ? 'none' : 'translateX(-10px)'}
	>
		<rect class="ink" x="150" y="21" width="60" height="62" rx="5" />
		{#each range(4) as k (k)}
			<rect
				class="fill c2"
				x="158"
				y={30 + k * 13}
				width={14 + ((k * 17) % 5) * 7}
				height="6"
				rx="3"
			/>
		{/each}
	</g>
</svg>
