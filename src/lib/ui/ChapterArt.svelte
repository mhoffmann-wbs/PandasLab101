<!--
	Decorative illustration for a chapter tile on the start page (vocabulary in art.css). Each chapter
	tells a short pandas story in phases (ArtPhases): while the tile is hovered or focused the phases play
	in a loop and CSS transitions animate between them. At rest it shows the last phase, the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, P, colX as cx, polyline, range, rowY as ry, tr } from './art.ts';
	import { ArtPhases } from './artPhases.svelte.ts';

	let { chapter }: { chapter: string } = $props();

	const PHASES: Record<string, number> = {
		frames: 4,
		reading: 6,
		selecting: 4,
		columns: 4,
		cleaning: 5,
		sorting: 4,
		groupby: 4,
		combining: 5,
		reshaping: 4,
		'time-series': 4,
		performance: 7,
		output: 4
	};
	const art = new ArtPhases(() => PHASES[chapter] ?? 1);
	const p = $derived(art.phase);

	// selecting: the boolean mask, and where each kept row ends up
	const MASK = [true, false, true, true, false];
	const KEPT = [0, 0, 1, 2, 0];
	// columns: a, b and the new column a × b as bar widths
	const A_W = [30, 18, 36, 24];
	const B_W = [20, 34, 14, 28];
	const AB_W = [52, 40, 70, 30];
	// cleaning: the NaN cells, and the duplicate of row 1
	const GAPS: [number, number][] = [
		[0, 2],
		[2, 1],
		[3, 3]
	];
	const isGap = (r: number, c: number) => GAPS.some(([gr, gc]) => gr === r && gc === c);
	const DUP = 4;
	// sorting: one value per row (bar width), and each row's place once sorted descending
	const VAL = [60, 24, 88, 40, 72];
	const PLACE = VAL.map((v) => VAL.filter((w) => w > v).length);
	// groupby: group of each row (A = 0, B = 1), its position once sorted
	const GROUP = [0, 1, 0, 1, 0];
	const SORTED = [0, 3, 1, 4, 2];
	// combining: left row → right row
	const MATCH: [number, number][] = [
		[0, 1],
		[1, 0],
		[3, 2]
	];
	const matchOf = (side: 0 | 1, row: number) => MATCH.findIndex((m) => m[side] === row);
	// reshaping: long rows (group g, variable v) in order; 12 px rows every 14 px
	const LONG = range(6).map((i) => ({ g: Math.floor(i / 3), v: i % 3, y: 16 + i * 14 }));
	const wideX = (v: number) => 152 + v * 25;
	const wideY = (g: number) => 44 + g * 22;
	// time series: a jagged hourly reading, its rolling mean, and three daily bins
	const RAW = range(37).map((i) => {
		const wave = Math.sin((i / 36) * Math.PI * 3) * 18;
		const noise = ((i * 7919) % 13) - 6;
		return 60 - wave - noise * 1.6;
	});
	const ROLL = RAW.map((_, i) => {
		const w = RAW.slice(Math.max(0, i - 4), i + 1);
		return w.reduce((a, b) => a + b, 0) / w.length;
	});
	const tx = (i: number) => 20 + i * 5.5;
	const rawPath = polyline(RAW.map((y, i): [number, number] => [tx(i), y]));
	const rollPath = polyline(ROLL.map((y, i): [number, number] => [tx(i), y]).slice(4));
	const BINS = [0, 1, 2].map((b) => {
		const part = RAW.slice(b * 12, b * 12 + 12);
		return part.reduce((a, c) => a + c, 0) / part.length;
	});
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#if chapter === 'frames'}
		<!-- an index, then one Series after another joins it: together they are a DataFrame -->
		<rect class="idx" x="36" y="12" width="24" height="14" rx="3" />
		{#each range(5) as r (r)}
			<rect class="idx soft-idx" x="36" y={ry(12, r)} width="24" height="14" rx="2" />
		{/each}
		{#each range(3) as c (c)}
			{@const on = p > c}
			<g
				class="t c{c + 1}"
				style:opacity={on ? 1 : 0}
				style:transform={tr(on ? 0 : 24)}
				style:transition-delay="{c * 40}ms"
			>
				<rect class="fill" x={cx(66, c, 44)} y="12" width="44" height="14" rx="3" />
				{#each range(5) as r (r)}
					<rect class="cell" x={cx(66, c, 44)} y={ry(12, r)} width="44" height="14" rx="2" />
				{/each}
			</g>
		{/each}
		<rect
			class="t guide"
			x="30"
			y="6"
			width="179"
			height="111"
			rx="6"
			style:opacity={p >= 3 ? 1 : 0}
		/>
	{:else if chapter === 'reading'}
		<!-- a CSV file is read line by line into a table; then each column knows its dtype -->
		<path class="ink" d="M20,12H58L72,26V108H20Z" />
		<path class="axis" d="M58,12V26H72" />
		{#each range(4) as r (r)}
			<rect
				class="t line-text"
				class:reading={r === p - 1}
				x="27"
				y={36 + r * 17}
				width={[38, 32, 36, 28][r]}
				height="5"
				rx="2"
			/>
		{/each}
		<path class="axis" d="M80,60H96" />
		{#each range(3) as c (c)}
			<rect
				class="t fill"
				class:c3={p >= 5 && c === 0}
				class:c2={p >= 5 && c === 1}
				class:c4={p >= 5 && c === 2}
				style:transition-delay="{c * 80}ms"
				x={cx(104, c, 38)}
				y="12"
				width="38"
				height="14"
				rx="3"
			/>
		{/each}
		{#each range(4) as r (r)}
			<g class="t" style:opacity={p > r ? 1 : 0} style:transform={tr(p > r ? 0 : -30, 0)}>
				{#each range(3) as c (c)}
					<rect class="cell" x={cx(104, c, 38)} y={ry(12, r)} width="38" height="14" rx="2" />
				{/each}
			</g>
		{/each}
	{:else if chapter === 'selecting'}
		<!-- a boolean mask is computed for all rows at once; the True rows stay and close ranks -->
		<rect class="fill" x="34" y="12" width="120" height="14" rx="3" />
		<rect
			class="t fill c3"
			x="176"
			y="12"
			width="20"
			height="14"
			rx="3"
			style:opacity={p >= 1 ? 1 : 0}
		/>
		{#each range(5) as r (r)}
			<g
				class="t"
				style:opacity={!MASK[r] && p >= 2 ? (p >= 3 ? 0 : 0.18) : 1}
				style:transform={tr(0, p >= 3 && MASK[r] ? (KEPT[r] - r) * P : 0)}
			>
				{#each range(3) as c (c)}
					<rect
						class="t cell"
						class:ok={p >= 2 && MASK[r]}
						x={cx(34, c, 38)}
						y={ry(12, r)}
						width="38"
						height="14"
						rx="2"
					/>
				{/each}
				<rect
					class="t oc"
					class:ok={MASK[r]}
					class:no={!MASK[r]}
					x="176"
					y={ry(12, r)}
					width="20"
					height="14"
					rx="2"
					style:opacity={p >= 1 ? 1 : 0}
					style:transform={p >= 1 ? 'none' : 'scale(0.4)'}
				/>
			</g>
		{/each}
	{:else if chapter === 'columns'}
		<!-- two columns, combined row by row in one vectorised step: a new column -->
		<rect class="fill" x="20" y="12" width="40" height="14" rx="3" />
		<rect class="fill c4" x="66" y="12" width="40" height="14" rx="3" />
		<rect
			class="t fill c3"
			class:ghost={p < 3}
			x="140"
			y="12"
			width="80"
			height="14"
			rx="3"
			style:opacity={p >= 1 ? 1 : 0}
		/>
		<text class="label" x="123" y="66" text-anchor="middle">=</text>
		{#each range(4) as r (r)}
			<rect class="cell" x="20" y={ry(12, r)} width={A_W[r]} height="14" rx="2" />
			<rect class="cell c4" x="66" y={ry(12, r)} width={B_W[r]} height="14" rx="2" />
			<rect
				class="t ok ox"
				x="140"
				y={ry(12, r)}
				width={AB_W[r]}
				height="14"
				rx="2"
				style:transform={p >= 2 ? 'none' : 'scaleX(0)'}
				style:opacity={p >= 2 ? 1 : 0}
				style:transition-delay="{r * 30}ms"
			/>
		{/each}
	{:else if chapter === 'cleaning'}
		<!-- isna finds the gaps, fillna fills them, drop_duplicates removes the repeated row -->
		<rect class="fill" x="40" y="12" width="169" height="14" rx="3" />
		{#each range(5) as r (r)}
			{@const dup = r === DUP}
			<g
				class="t"
				style:opacity={dup && p >= 4 ? 0 : 1}
				style:transform={tr(dup && p >= 4 ? 30 : 0)}
			>
				{#each range(4) as c (c)}
					{#if isGap(r, c)}
						<rect
							class="t null"
							class:found={p >= 1}
							x={cx(40, c, 40)}
							y={ry(12, r)}
							width="40"
							height="14"
							rx="2"
						/>
						<rect
							class="t hot oc"
							x={cx(40, c, 40)}
							y={ry(12, r)}
							width="40"
							height="14"
							rx="2"
							style:opacity={p >= 2 ? 1 : 0}
							style:transform={p >= 2 ? 'none' : 'scale(0.3)'}
						/>
					{:else}
						<rect
							class="t cell"
							class:no={dup && p >= 3}
							class:dupe={r === 1 && p === 3}
							x={cx(40, c, 40)}
							y={ry(12, r)}
							width="40"
							height="14"
							rx="2"
						/>
					{/if}
				{/each}
			</g>
		{/each}
	{:else if chapter === 'sorting'}
		<!-- one column becomes the sort key; the rows move into order and get their rank -->
		<rect class="idx" x="40" y="12" width="24" height="14" rx="3" />
		<rect class="t fill" class:c2={p >= 1} x="70" y="12" width="100" height="14" rx="3" />
		{#each range(5) as r (r)}
			<g class="t" style:transform={tr(0, p >= 2 ? (PLACE[r] - r) * P : 0)}>
				<rect class="idx soft-idx" x="40" y={ry(12, r)} width="24" height="14" rx="2" />
				<rect
					class="t cell"
					class:hot={p >= 1}
					x="70"
					y={ry(12, r)}
					width={VAL[r]}
					height="14"
					rx="2"
				/>
			</g>
		{/each}
		{#each range(5) as k (k)}
			<text
				class="t label"
				x="186"
				y={ry(12, k) + 11}
				style:opacity={p >= 3 ? 1 : 0}
				style:transition-delay="{k * 60}ms"
			>
				{k + 1}
			</text>
		{/each}
	{:else if chapter === 'groupby'}
		<!-- rows sort into their groups, each group folds into one row, and the results appear -->
		<rect class="fill" x="20" y="12" width="24" height="14" rx="3" />
		<rect class="fill" x="47" y="12" width="40" height="14" rx="3" />
		<rect
			class="t fill c3"
			x="96"
			y="12"
			width="108"
			height="14"
			rx="3"
			style:opacity={p >= 3 ? 1 : 0}
		/>
		{#each range(5) as r (r)}
			{@const first = r < 2}
			{@const to = p >= 2 ? GROUP[r] : p >= 1 ? SORTED[r] : r}
			<g
				class="t"
				style:transform={tr(0, (to - r) * P)}
				style:opacity={p >= 2 && !first ? 0 : 1}
				style:transition-delay="{r * 50}ms"
			>
				<rect class={GROUP[r] ? 'gb' : 'ga'} x="20" y={ry(12, r)} width="24" height="14" rx="2" />
				<rect class="cell" x="47" y={ry(12, r)} width="40" height="14" rx="2" />
			</g>
		{/each}
		{#each [108, 72] as w, g (g)}
			<rect
				class="t ox {g ? 'gb' : 'ga'}"
				x="96"
				y={ry(12, g)}
				width={w}
				height="14"
				rx="2"
				style:transform={p >= 3 ? 'none' : 'scaleX(0)'}
				style:opacity={p >= 3 ? 1 : 0}
				style:transition-delay="{g * 120}ms"
			/>
		{/each}
	{:else if chapter === 'combining'}
		<!-- matching keys are linked one pair at a time; then the partners line up side by side -->
		<rect class="fill" x="14" y="12" width="63" height="14" rx="3" />
		{#each range(4) as r (r)}
			{@const k = matchOf(0, r)}
			<g class="t" style:opacity={p >= 4 && k < 0 ? 0.15 : 1}>
				<rect class="cell" x="14" y={ry(12, r)} width="30" height="14" rx="2" />
				<rect
					class="t cell"
					class:hot={k >= 0 && p > k}
					x="47"
					y={ry(12, r)}
					width="30"
					height="14"
					rx="2"
				/>
			</g>
		{/each}
		{#each MATCH as [a, b], k (k)}
			<path
				class="t line c2 wire"
				d="M80,{36 + a * P}L147,{36 + b * P}"
				pathLength="1"
				style:stroke-dashoffset={p > k ? 0 : 1}
				style:opacity={p >= 4 ? 0 : 1}
			/>
		{/each}
		<g class="c2">
			<rect
				class="t fill"
				x="150"
				y="12"
				width="63"
				height="14"
				rx="3"
				style:transform={tr(p >= 4 ? -70 : 0)}
			/>
			{#each range(4) as r (r)}
				{@const k = matchOf(1, r)}
				<g
					class="t"
					style:transform={tr(
						p >= 4 && k >= 0 ? -70 : 0,
						p >= 4 && k >= 0 ? (MATCH[k][0] - r) * P : 0
					)}
					style:opacity={p >= 4 && k < 0 ? 0 : 1}
				>
					<rect
						class="t cell"
						class:hot={k >= 0 && p > k}
						x="150"
						y={ry(12, r)}
						width="30"
						height="14"
						rx="2"
					/>
					<rect class="cell" x="183" y={ry(12, r)} width="30" height="14" rx="2" />
				</g>
			{/each}
		</g>
	{:else if chapter === 'reshaping'}
		<!-- long to wide: each value moves to the cell where its group meets its variable -->
		{#each LONG as row, i (i)}
			<g class="t" style:opacity={p >= 3 ? 0.25 : 1}>
				<rect class={row.g ? 'gb' : 'ga'} x="20" y={row.y} width="18" height="12" rx="2" />
				<rect class="fill c{row.v + 3}" x="41" y={row.y} width="18" height="12" rx="2" />
			</g>
			<rect
				class="t cell"
				x="62"
				y={row.y}
				width="22"
				height="12"
				rx="2"
				style:transform={tr(p >= 2 ? wideX(row.v) - 62 : 0, p >= 2 ? wideY(row.g) - row.y : 0)}
				style:transition-delay="{i * 50}ms"
			/>
		{/each}
		<g class="t" style:opacity={p >= 1 ? 1 : 0}>
			{#each range(3) as v (v)}
				<rect class="fill c{v + 3}" x={wideX(v)} y="22" width="22" height="14" rx="3" />
			{/each}
			{#each range(2) as g (g)}
				<rect class={g ? 'gb' : 'ga'} x="126" y={wideY(g)} width="22" height="12" rx="2" />
			{/each}
		</g>
	{:else if chapter === 'time-series'}
		<!-- hourly readings, smoothed by a rolling mean, then resampled into daily bins -->
		<path class="axis" d="M16,100H226" />
		{#each BINS as y, b (b)}
			<rect
				class="t soft c3"
				x={tx(b * 12) + 1}
				{y}
				width="64"
				height={100 - y}
				rx="2"
				style:opacity={p >= 3 ? 1 : 0}
				style:transition-delay="{b * 100}ms"
			/>
		{/each}
		<path
			class="t line wire"
			d={rawPath}
			pathLength="1"
			style:stroke-dashoffset={p >= 1 ? 0 : 1}
			style:opacity={p >= 2 ? 0.45 : 1}
		/>
		<path
			class="t line c2 wire"
			d={rollPath}
			pathLength="1"
			style:stroke-dashoffset={p >= 2 ? 0 : 1}
		/>
	{:else if chapter === 'performance'}
		<!-- a loop visits one value after another; the vectorised version changes them all at once -->
		{#each [0, 1] as lane (lane)}
			{@const y = lane ? 72 : 26}
			<rect class="idx" x="22" {y} width="14" height="22" rx="3" />
			{#each range(5) as c (c)}
				<rect
					class="t cell"
					class:ok={lane ? p >= 1 : p > c}
					x={cx(46, c, 32)}
					{y}
					width="32"
					height="22"
					rx="3"
				/>
			{/each}
		{/each}
		<rect
			class="t guide"
			x="43"
			y="23"
			width="38"
			height="28"
			rx="4"
			style:transform={tr(Math.min(Math.max(p - 1, 0), 4) * 35)}
			style:opacity={p >= 1 && p <= 5 ? 1 : 0}
		/>
		<rect
			class="t guide"
			x="43"
			y="69"
			width="178"
			height="28"
			rx="4"
			style:opacity={p === 1 ? 1 : 0}
		/>
	{:else if chapter === 'output'}
		<!-- a result table is written to a file and drawn as a chart -->
		{#each range(3) as c (c)}
			<rect class="fill" x={cx(16, c, 24)} y="30" width="24" height="12" rx="3" />
			{#each range(3) as r (r)}
				<rect class="cell" x={cx(16, c, 24)} y={46 + r * 15} width="24" height="12" rx="2" />
			{/each}
		{/each}
		<path
			class="t line c2 wire"
			d="M100,56C120,56 122,30 146,30"
			pathLength="1"
			style:stroke-dashoffset={p >= 1 ? 0 : 1}
		/>
		<path
			class="t line c2 wire"
			d="M100,72C120,72 122,88 146,88"
			pathLength="1"
			style:stroke-dashoffset={p >= 3 ? 0 : 1}
		/>
		<g class="t" style:opacity={p >= 1 ? 1 : 0}>
			<path class="ink" d="M152,8H184L196,20V54H152Z" />
			<path class="axis" d="M184,8V20H196" />
		</g>
		{#each range(3) as r (r)}
			<rect
				class="t line-text ox"
				x="158"
				y={26 + r * 9}
				width={[30, 24, 28][r]}
				height="4"
				rx="2"
				style:transform={p >= 2 ? 'none' : 'scaleX(0)'}
				style:transition-delay="{r * 80}ms"
			/>
		{/each}
		<path class="t axis" d="M152,108H226" style:opacity={p >= 3 ? 1 : 0} />
		{#each [26, 18, 34, 12] as h, i (i)}
			<rect
				class="t fill c{i % 2 ? 4 : 1} obot"
				x={158 + i * 17}
				y={108 - h}
				width="12"
				height={h}
				rx="2"
				style:transform={p >= 3 ? 'none' : 'scaleY(0)'}
				style:transition-delay="{i * 70}ms"
			/>
		{/each}
	{/if}
</svg>

<style>
	.idx {
		fill: var(--muted);
	}
	.soft-idx {
		fill: color-mix(in srgb, var(--muted) 35%, transparent);
	}
	.ga {
		fill: color-mix(in srgb, var(--series-1) 65%, transparent);
	}
	.gb {
		fill: color-mix(in srgb, var(--series-2) 65%, transparent);
	}
	.null.found {
		stroke: var(--series-4);
		stroke-width: 2.2;
		stroke-dasharray: none;
	}
	.line-text {
		fill: color-mix(in srgb, var(--ink-2) 45%, transparent);
	}
	.line-text.reading {
		fill: var(--series-2);
	}
	.obot {
		transform-origin: 50% 100%;
	}
	.dupe {
		fill: color-mix(in srgb, var(--critical) 25%, transparent);
	}
</style>
