<!--
	Tile illustration, 4 phases: a table with keys A B C and a lookup in which B appears twice (red); the
	wires fan out; the merge result has four rows instead of three; a red cross stops it (validate raises).
-->
<script lang="ts">
	import { ART_H, ART_W, P } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	const y = (r: number) => 12 + r * P;
	const LEFT = [0, 1, 2];
	const RIGHT = [0, 1, 1, 2];
	// wires: left row → right row
	const WIRES = [
		[0, 0],
		[1, 1],
		[1, 2],
		[2, 3]
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g transform="translate(-4 0)">
		<rect class="fill" x="10" y="2" width="30" height="7" rx="3" />
		<rect class="fill" x="74" y="2" width="30" height="7" rx="3" />
		<rect class="fill" x="132" y="2" width="84" height="7" rx="3" />
		{#each LEFT as k, r (r)}
			<rect class="cell c{k + 1}" x="10" y={y(r)} width="30" height="14" rx="2" />
		{/each}
		{#each RIGHT as k, r (r)}
			<rect class="cell c{k + 1}" x="74" y={y(r)} width="30" height="14" rx="2" />
		{/each}
		<rect
			class="t line bad"
			x="71"
			y={y(1) - 3}
			width="36"
			height={P + 20}
			rx="4"
			style:opacity={p >= 1 ? 1 : 0}
		/>
		{#each WIRES as [a, b], i (i)}
			<path
				class="t line wire c{LEFT[a] + 1}"
				d="M43,{y(a) + 7}C58,{y(a) + 7} 56,{y(b) + 7} 71,{y(b) + 7}"
				pathLength="1"
				style:stroke-dashoffset={p >= 1 ? 0 : 1}
				style:transition-delay="{i * 80}ms"
			/>
		{/each}
		<g class="t" style:opacity={p >= 2 ? (p >= 3 ? 0.3 : 1) : 0}>
			{#each RIGHT as k, r (r)}
				<rect class="fill c{k + 1}" x="132" y={y(r)} width="40" height="14" rx="2" />
				<rect class="cell c{k + 1}" x="175" y={y(r)} width="41" height="14" rx="2" />
			{/each}
			<path class="line bad" d="M128,{y(2) - 2}v18" />
		</g>
		<path
			class="t line bad"
			d="M146,{y(0) + 3}l56,{3 * P + 8}m0,-{3 * P + 8}l-56,{3 * P + 8}"
			style:opacity={p >= 3 ? 1 : 0}
		/>
	</g>
</svg>
