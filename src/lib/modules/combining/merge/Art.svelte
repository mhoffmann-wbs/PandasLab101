<!--
	Tile illustration, 4 phases: a table of keyed rows and a small lookup table; every key is wired to its
	lookup row (colour = key); the looked-up value appears as a new column on each row.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const KEYS = [0, 1, 0, 2, 1];
	const y = (r: number) => 12 + r * P;
	const LY = [29, 46, 63];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g transform="translate(6 0)">
		<rect class="fill" x="10" y="2" width="58" height="7" rx="3" />
		<rect class="fill" x="143" y="2" width="58" height="7" rx="3" />
		<rect
			class="t fill c8"
			x="71"
			y="2"
			width="28"
			height="7"
			rx="3"
			style:opacity={p >= 3 ? 1 : 0}
		/>
		{#each range(5) as r (r)}
			<rect class="cell c{KEYS[r] + 1}" x="10" y={y(r)} width="26" height="14" rx="2" />
			<rect class="cell" x="39" y={y(r)} width="29" height="14" rx="2" />
			<rect
				class="t soft c{KEYS[r] + 1} oc"
				x="71"
				y={y(r)}
				width="28"
				height="14"
				rx="2"
				style:transform={p >= 3 ? 'none' : 'scale(0.3)'}
				style:opacity={p >= 3 ? 1 : 0}
				style:transition-delay="{r * 50}ms"
			/>
			<path
				class="t line wire c{KEYS[r] + 1}"
				d="M102,{y(r) + 7}C122,{y(r) + 7} 118,{LY[KEYS[r]] + 7} 140,{LY[KEYS[r]] + 7}"
				pathLength="1"
				style:stroke-dashoffset={p >= 1 && p < 3 ? 0 : 1}
				style:opacity={p >= 3 ? 0 : 0.8}
				style:transition-delay="{p < 3 ? r * 70 : 0}ms"
			/>
		{/each}
		{#each range(3) as k (k)}
			<rect class="fill c{k + 1}" x="143" y={LY[k]} width="26" height="14" rx="2" />
			<rect class="cell c{k + 1}" x="172" y={LY[k]} width="29" height="14" rx="2" />
		{/each}
	</g>
</svg>
