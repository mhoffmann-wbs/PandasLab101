<!--
	One table of a pandas step (see lib/frame): the index on the left, the dtype under each column
	name, values formatted as pandas prints them. Rows are keyed by their stable id, so filtering and
	sorting animate. Row states: kept / dropped (faded, struck through). With `verdicts`, a leading
	column shows each row's mask value. Column roles: used (read by the step), new (computed),
	key (a sort key, with its direction), dropped (removed, struck through). A row's `changed` cells
	(fillna on a frame) are highlighted. A row's `group` (value_counts, groupby) colours its index
	cell, so rows counted together share a colour with their result row. A MultiIndex gets one index
	column per level; like pandas' printout, a label that repeats the row above is left blank (it
	stays in the accessibility tree). `marked` rows (a rolling window) are tinted, `focus` (the row
	the window belongs to) gets a frame.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import { currentLang, t } from '#lib/i18n/index.ts';
	import type { View } from '#lib/frame/index.ts';
	import { formatColumn, formatLabels, formatValue } from '#lib/frame/format.ts';

	interface Props {
		view: View;
		caption: string;
		/** Show each row's mask value in a leading column. */
		verdicts?: boolean;
		/** Animation length in ms (0 for reduced motion). */
		duration?: number;
		/** Maximum height before the table scrolls (CSS length). */
		maxHeight?: string;
		/** Row ids to tint (the rows of a rolling window). */
		marked?: Set<number>;
		/** Row id to frame (the row the marked window belongs to). */
		focus?: number;
	}
	let {
		view,
		caption,
		verdicts = false,
		duration = 400,
		maxHeight = '26rem',
		marked,
		focus
	}: Props = $props();
	const lang = $derived(currentLang());

	// pandas formats a column as a whole (a float column shares its number of decimals).
	const cells = $derived(
		view.columns.map((c, j) =>
			formatColumn(
				view.rows.map((r) => r.cells[j]),
				c.dtype
			)
		)
	);
	const numeric = (dtype: string) => dtype === 'int64' || dtype === 'int32' || dtype === 'float64';

	const levels = $derived(view.levels ?? [view.indexName ?? null]);
	const multi = $derived(!!view.levels);
	/** The labels of every row, one per level (formatted level by level, like a column). */
	const labels = $derived.by(() => {
		const perLevel = levels.map((_, k) =>
			formatLabels(
				view.rows.map((r) => (Array.isArray(r.label) ? r.label[k] : r.label)),
				multi ? view.levelDtypes?.[k] : view.indexDtype
			)
		);
		return view.rows.map((_, ri) => perLevel.map((l) => l[ri]));
	});
	/** Whether a row's label at a level repeats the row above (same outer levels too). */
	const repeats = (ri: number, k: number) =>
		multi && ri > 0 && labels[ri].slice(0, k + 1).every((l, j) => l === labels[ri - 1][j]);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable region must be focusable) -->
<div class="wrap" tabindex="0" role="group" aria-label={caption} style:max-height={maxHeight}>
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				{#if verdicts}<th scope="col" class="verdict-col">{t(lang, 'frame.verdict')}</th>{/if}
				{#each levels as name, k (k)}
					<th scope="col" class="index-col" class:level={multi}>
						{#if k === 0 && view.columnsName}<small class="columns-name">
								{view.columnsName} →
							</small>{/if}
						{#if name}{name}{:else}<span class="visually-hidden">
								{t(lang, 'frame.index')}
							</span>{/if}
					</th>
				{/each}
				{#each view.columns as c, i (i)}
					<th
						scope="col"
						class:num={numeric(c.dtype)}
						class:used={c.role === 'used'}
						class:new={c.role === 'new'}
						class:key={c.role === 'key' || c.role === 'group' || c.role === 'join'}
						class:removed={c.role === 'dropped'}
					>
						<span class="name">{c.name}</span>
						<small class="dtype">{c.dtype}</small>
						{#if c.role === 'key'}<small class="role">
								{t(lang, c.ascending === false ? 'frame.sortDesc' : 'frame.sortAsc')}
							</small>
						{:else if c.role === 'group'}<small class="role">{t(lang, 'frame.groupKey')}</small>
						{:else if c.role === 'join'}<small class="role">{t(lang, 'frame.joinKey')}</small>
						{:else if c.role === 'new'}<small class="role">{t(lang, 'frame.new')}</small>
						{:else if c.role === 'used'}<small class="role">{t(lang, 'frame.read')}</small>
						{:else if c.role === 'dropped'}<small class="role">
								{t(lang, 'frame.removed')}
							</small>{/if}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each view.rows as row, ri (row.id)}
				<tr
					class={row.state ?? ''}
					class:in-window={marked?.has(row.id)}
					class:window-focus={focus === row.id}
					animate:flip={{ duration }}
					in:fade={{ duration: duration / 2 }}
				>
					{#if verdicts}
						<td class="verdict-col">
							{#if row.verdict === undefined}<span class="verdict v-none">–</span>
							{:else}<span class="verdict v-{String(row.verdict)}">
									{formatValue(row.verdict)}
								</span>{/if}
						</td>
					{/if}
					{#each labels[ri] as text, k (k)}
						<th
							scope="row"
							class="index-col"
							class:level={multi}
							class:grouped={k === 0 && row.group !== undefined}
							style:--group={k > 0 || row.group === undefined
								? undefined
								: `var(--series-${(row.group % 8) + 1})`}
						>
							{#if repeats(ri, k)}<span class="visually-hidden">
									{text}
								</span>{:else}{text}{/if}{#if row.state === 'dropped' && k === labels[ri].length - 1}<span
									class="visually-hidden"
								>
									({t(lang, 'frame.dropped')})
								</span>{/if}
						</th>
					{/each}
					{#each row.cells as cell, i (i)}
						{@const col = view.columns[i]}
						<td
							class:num={numeric(col.dtype)}
							class:na={cell === null}
							class:used={col.role === 'used'}
							class:new={col.role === 'new'}
							class:key={col.role === 'key' || col.role === 'group' || col.role === 'join'}
							class:removed={col.role === 'dropped'}
							class:changed={row.changed?.includes(i)}
						>
							{cells[i][ri]}{#if row.changed?.includes(i)}<span class="visually-hidden">
									({t(lang, 'frame.changed')})
								</span>{/if}
						</td>
					{/each}
				</tr>
			{:else}
				<tr>
					<td class="empty" colspan={view.columns.length + levels.length + 1}>
						{t(lang, 'frame.empty')}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.wrap {
		/* Positioned, so visually hidden texts are clipped here too and don't widen the page. */
		position: relative;
		width: fit-content;
		max-width: 100%;
		overflow: auto;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
	}
	.wrap:focus-visible {
		outline: 2px solid var(--accent);
	}
	table {
		border-collapse: collapse;
		font: 0.86rem var(--mono);
	}
	th,
	td {
		padding: 0.28rem 0.65rem;
		text-align: left;
		white-space: nowrap;
		border-bottom: 1px solid var(--border);
	}
	thead th {
		position: sticky;
		top: 0;
		z-index: 1;
		background: var(--surface-2);
		vertical-align: bottom;
	}
	th small {
		display: block;
		font: 600 0.7rem var(--font);
		color: var(--ink-2);
	}
	th small.columns-name {
		font: 400 0.7rem var(--mono);
		margin-bottom: 0.15rem;
	}
	th small.dtype {
		font: 0.7rem var(--mono);
		font-weight: 400;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.na {
		color: var(--muted);
		font-style: italic;
	}
	.index-col.grouped {
		box-shadow: inset 5px 0 0 var(--group);
		padding-left: 1rem;
	}
	.index-col {
		position: sticky;
		left: 0;
		background: var(--surface);
		color: var(--ink-2);
		font-weight: 700;
		text-align: right;
		border-right: 1px solid var(--border);
	}
	thead .index-col {
		z-index: 2;
		background: var(--surface-2);
	}
	/* Several index levels: only the table scrolls, the levels don't stick (they'd overlap). */
	.index-col.level {
		position: static;
		text-align: left;
	}
	th.used,
	td.used {
		background: color-mix(in srgb, var(--series-1) 14%, transparent);
	}
	thead th.used {
		background: color-mix(in srgb, var(--series-1) 22%, var(--surface-2));
	}
	th.new,
	td.new {
		background: color-mix(in srgb, var(--series-3) 16%, transparent);
	}
	thead th.new {
		background: color-mix(in srgb, var(--series-3) 24%, var(--surface-2));
	}
	th.key,
	td.key {
		background: color-mix(in srgb, var(--series-2) 12%, transparent);
	}
	thead th.key {
		background: color-mix(in srgb, var(--series-2) 20%, var(--surface-2));
	}
	td.changed {
		background: color-mix(in srgb, var(--series-3) 26%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--series-3) 70%, transparent);
	}
	th.removed,
	td.removed {
		color: var(--muted);
		text-decoration: line-through;
		text-decoration-color: var(--ink-2);
	}
	tr.kept td {
		background-image: linear-gradient(
			color-mix(in srgb, var(--series-1) 7%, transparent),
			color-mix(in srgb, var(--series-1) 7%, transparent)
		);
	}
	/* Muted colour rather than opacity: the text must keep AA contrast. */
	tr.dropped td:not(.verdict-col),
	tr.dropped th {
		color: var(--muted);
		text-decoration: line-through;
		text-decoration-color: var(--ink-2);
	}
	.verdict-col {
		position: sticky;
		left: 0;
		z-index: 1;
		background: var(--surface);
	}
	thead .verdict-col {
		z-index: 3;
		background: var(--surface-2);
	}
	.verdict-col + .index-col {
		left: 4.6rem;
	}
	.verdict {
		display: inline-block;
		min-width: 3.4rem;
		text-align: center;
		font: 700 0.75rem var(--mono);
		padding: 0.05rem 0.4rem;
		border-radius: 4px;
		border: 1px solid;
	}
	.v-true {
		color: var(--series-1-ink);
		border-color: color-mix(in srgb, var(--series-1) 60%, transparent);
		background: color-mix(in srgb, var(--series-1) 12%, transparent);
	}
	.v-false,
	.v-none {
		color: var(--ink-2);
		border-color: var(--border);
	}
	.empty {
		color: var(--muted);
		font-family: var(--font);
	}
	tr.in-window td,
	tr.in-window th {
		background-color: color-mix(in srgb, var(--series-2) 16%, var(--surface));
	}
	tr.window-focus td:last-child {
		box-shadow: inset 0 0 0 2px var(--series-2);
	}
</style>
