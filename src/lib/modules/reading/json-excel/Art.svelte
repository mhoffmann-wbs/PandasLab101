<!--
	Tile illustration, 4 phases: a nested JSON record (indented lines between braces); its lines unfold
	into the columns of a flat table; above the table two title rows of a sheet appear and fade out, so
	the header row (lit) is the first one read.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 4);
	const p = $derived(art.phase);
	// JSON lines: indent level and length.
	const LINES: [number, number][] = [
		[1, 34],
		[1, 26],
		[1, 18],
		[2, 30],
		[2, 24],
		[1, 8]
	];
	const COLS = 4;
	const ROWS = 4;
	const gx = (c: number) => 124 + c * 25;
	const gy = (r: number) => 40 + r * 15;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="line c1" d="M26,24 q-6,0 -6,6 v14 q0,4 -4,4 q4,0 4,4 v14 q0,6 6,6" />
	<path class="line c1" d="M98,24 q6,0 6,6 v14 q0,4 4,4 q-4,0 -4,4 v14 q0,6 -6,6" />
	{#each LINES as [level, len], i (i)}
		<rect
			class="fill t {level === 2 ? 'c2' : 'c1'}"
			x={22 + level * 9}
			y={28 + i * 7.5}
			width={len}
			height="4"
			rx="2"
			style:opacity={p >= 1 ? 0.35 : 1}
		/>
	{/each}
	{#each [0, 1] as r (r)}
		<rect
			class="soft t c3"
			x={gx(0)}
			y={12 + r * 11}
			width={r === 0 ? 80 : 56}
			height="7"
			rx="2"
			style:opacity={p === 2 ? 1 : p === 3 ? 0.15 : 0}
		/>
	{/each}
	{#each Array.from({ length: ROWS }, (_, r) => r) as r (r)}
		{#each Array.from({ length: COLS }, (_, c) => c) as c (c)}
			<rect
				class="t {r === 0 ? 'fill' : 'soft'} {c >= 2 ? 'c2' : 'c1'}"
				x={gx(c)}
				y={gy(r)}
				width="22"
				height="12"
				rx="2"
				style:opacity={p >= 1 ? (r === 0 && p < 3 ? 0.6 : 1) : 0}
				style:transform={p >= 1 ? 'none' : `translateX(${-40 - c * 10}px)`}
			/>
		{/each}
	{/each}
	<path class="t line c2" d="M112,{ART_H / 2 - 12}h8" style:opacity={p >= 1 ? 1 : 0} />
</svg>
