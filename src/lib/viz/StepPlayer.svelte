<!--
	Steps through a pandas expression with the teaching engine (lib/frame): one chip per operation
	(`readings` → `> 22` → `[…]` → `.head(3)` → result), the active part of the code highlighted, the
	table of each step and an explanation. The expression can be edited; the steps update as you type.
	The engine models a subset of pandas: other code gets a note that it can't be shown yet.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { currentLang, t } from '#lib/i18n/index.ts';
	import { runFrame, TeachError, valueView, type FrameRun, type Step } from '#lib/frame/index.ts';
	import type { Frame } from '#lib/frame/types.ts';
	import { formatLabels, formatScalar } from '#lib/frame/format.ts';
	import FrameView from './FrameView.svelte';

	interface Props {
		code: string;
		editable?: boolean;
		/** Step to open first (default: the first step). */
		start?: Step['kind'] | 'result';
	}
	let { code, editable = true, start }: Props = $props();

	const lang = $derived(currentLang());
	let query = $state(untrack(() => code));
	let editing = $state(false);
	const edited = $derived(query !== code);
	let duration = $state(400);
	let playing = $state(false);

	type Attempt = { run: FrameRun; error?: undefined } | { run?: undefined; error: TeachError };
	const attempt: Attempt = $derived.by(() => {
		try {
			return { run: runFrame(query) };
		} catch (e) {
			if (e instanceof TeachError) return { error: e };
			throw e;
		}
	});
	// While you type, keep showing the last expression that worked.
	let lastGood = $state<FrameRun | null>(null);
	$effect(() => {
		if (attempt.run) lastGood = attempt.run;
	});
	const run = $derived(attempt.run ?? lastGood);

	type Stage = { kind: Step['kind'] | 'result'; step?: Step };
	const stages: Stage[] = $derived(
		run
			? [...run.steps.map((step) => ({ kind: step.kind, step })), { kind: 'result' as const }]
			: []
	);
	let index = $state(0);
	let startApplied = false;
	let lastKind: Stage['kind'] = 'source';
	$effect(() => {
		const list = stages;
		untrack(() => {
			const wanted = !startApplied && start ? start : lastKind;
			startApplied = true;
			const i = list.findIndex((s) => s.kind === wanted);
			index = i >= 0 ? i : Math.min(index, Math.max(0, list.length - 1));
		});
	});
	const stage = $derived(stages[index]);
	$effect(() => {
		lastKind = stage?.kind ?? 'source';
	});

	const DT = 'datetime64[us]';
	const TD = 'timedelta64[us]';

	// A rolling step: which row's window is shown. Starts at the first row with a full window.
	let windowAt = $state(0);
	$effect(() => {
		const w = stage?.step?.windows;
		untrack(() => {
			if (!w) return;
			const sizes = w.end.map((e, i) => e - w.start[i]);
			windowAt = Math.max(0, sizes.indexOf(Math.max(...sizes)));
		});
	});
	const windowMarks = $derived.by(() => {
		const s = stage?.step;
		if (!s?.windows || !s.view.rows.length) return null;
		const at = Math.min(windowAt, s.view.rows.length - 1);
		const w = s.ewm?.weights[at];
		const rows = s.view.rows
			.slice(s.windows.start[at], s.windows.end[at])
			.filter((_, j) => !w || w[s.windows!.start[at] + j] > 0);
		const label = formatLabels([s.view.rows[at].label as never], s.view.indexDtype)[0];
		return { rows: new Set(rows.map((r) => r.id)), focus: s.view.rows[at].id, label, at };
	});

	const count = (s: Step, v: boolean) =>
		s.out.kind === 'series'
			? s.out.values.filter((x) => x === v).length
			: s.out.kind === 'frame'
				? s.out.columns.reduce((a, c) => a + c.values.filter((x) => x === v).length, 0)
				: 0;
	/** Rows whose value the step changed (first operand column vs result column). */
	const changedRows = (s: Step) =>
		s.view.rows.filter((r) => r.cells[0] !== r.cells[r.cells.length - 1]).length;
	const nullsOut = (s: Step) =>
		s.out.kind === 'series' ? s.out.values.filter((x) => x === null).length : 0;

	function explain(s: Stage, r: FrameRun): string[] {
		const step = s.step;
		if (!step) {
			const v = r.result;
			const groupLine = groupResultLine(r);
			if (groupLine) {
				const n = v.kind === 'frame' || v.kind === 'series' ? v.index.length : 0;
				const first =
					v.kind === 'frame'
						? t(lang, 'step.explainResultFrame', { n, c: v.columns.length })
						: t(lang, 'step.explainResultSeries', { n, dtype: v.kind === 'series' ? v.dtype : '' });
				return [first, groupLine];
			}
			if (v.kind === 'frame')
				return [t(lang, 'step.explainResultFrame', { n: v.index.length, c: v.columns.length })];
			if (v.kind === 'series' && r.steps.at(-1)?.kind === 'count')
				return [
					t(lang, 'step.explainResultSeries', { n: v.index.length, dtype: v.dtype }),
					t(lang, 'step.explainResultCounts', { name: v.name ?? '', col: v.indexName ?? '' })
				];
			if (v.kind === 'series') {
				const row = r.steps.at(-1)?.kind === 'loc' || r.steps.at(-1)?.kind === 'iloc';
				// .loc[label] / .iloc[position] alone: one row, indexed by the column names
				if (row && typeof v.index[0] === 'string')
					return [t(lang, 'step.explainResultRow', { dtype: v.dtype })];
				return [t(lang, 'step.explainResultSeries', { n: v.index.length, dtype: v.dtype })];
			}
			return [t(lang, 'step.explainResultScalar', { v: formatScalar(v.value, v.dtype) })];
		}
		const n = step.view.rows.length;
		const k = step.view.rows.filter((x) => x.state === 'kept').length;
		const text = (span: Step['span']) => r.code.slice(span.start, span.end);
		switch (step.kind) {
			case 'source': {
				const c = step.view.columns.length;
				if (step.op !== 'read_csv')
					return [t(lang, 'step.explainSource', { table: step.names![0], n, c, last: n - 1 })];
				const lines = [t(lang, 'step.explainReadCsv', { table: step.names![0], n, c })];
				const dates = step.view.columns.filter((x) => x.dtype === DT).map((x) => x.name);
				const out = step.out as Frame;
				if (out.indexDtype === DT) dates.unshift(out.indexName ?? '');
				if (dates.length)
					lines.push(t(lang, 'step.explainParseDates', { names: dates.join(', ') }));
				if (out.indexDtype === DT)
					lines.push(t(lang, 'step.explainIndexCol', { name: out.indexName ?? '' }));
				return lines;
			}
			case 'columns':
				if (step.op === 'groupby')
					return [t(lang, 'step.explainGroupColumns', { names: step.names!.join(', ') })];
				return step.names!.length === 1 && step.out.kind === 'series'
					? [t(lang, 'step.explainColumn', { name: step.names![0] })]
					: [t(lang, 'step.explainColumns', { k: step.names!.length })];
			case 'compute': {
				const tr = count(step, true);
				switch (step.op) {
					case '==':
					case '!=':
					case '<':
					case '<=':
					case '>':
					case '>=': {
						const lines = [t(lang, 'step.explainCompare', { t: tr, f: count(step, false) })];
						if (step.view.columns.some((c) => c.role === 'used' && c.dtype === DT))
							lines.push(t(lang, 'step.explainCompareDates'));
						const used = step.view.columns.filter((c) => c.role === 'used').length;
						if (step.view.rows.some((x) => x.cells.slice(0, used).includes(null)))
							lines.push(t(lang, 'step.explainCompareNaN'));
						return lines;
					}
					case '&':
						return [t(lang, 'step.explainAnd', { t: tr })];
					case '|':
						return [t(lang, 'step.explainOr', { t: tr })];
					case '^':
						return [t(lang, 'step.explainXor', { t: tr })];
					case '~':
						return [t(lang, 'step.explainNot', { t: tr })];
					case '-':
					case '+':
						if (step.op === '-' && step.view.columns.length === 2)
							return [t(lang, 'step.explainNeg')];
						if (step.view.columns.some((c) => c.dtype === DT || c.dtype === TD))
							return [t(lang, 'step.explainArith'), t(lang, 'step.explainTimeArith')];
						return [t(lang, 'step.explainArith')];
					case 'to_datetime':
						return [t(lang, 'step.explainToDatetime')];
					case 'dt':
						return [t(lang, 'step.explainDtField', { part: step.label.replace(/^\.dt\./, '') })];
					case 'dt.day_name':
						return [t(lang, 'step.explainDayName')];
					case 'dt.floor':
						return [t(lang, 'step.explainFloor')];
					case 'dt.normalize':
						return [t(lang, 'step.explainDtNormalize')];
					case 'dt.total_seconds':
						return [t(lang, 'step.explainTotalSeconds')];
					case 'shift': {
						const p = periods(step);
						return [
							p < 0
								? t(lang, 'step.explainShiftUp', { p, k: -p })
								: t(lang, 'step.explainShift', { p })
						];
					}
					case 'diff': {
						const lines = [t(lang, 'step.explainDiff', { p: periods(step) })];
						if (step.out.kind === 'series' && step.out.dtype === TD)
							lines.push(t(lang, 'step.explainDiffTime'));
						return lines;
					}
					case 'isna':
					case 'isnull':
						if (step.out.kind === 'frame') return [t(lang, 'step.explainIsnaFrame', { t: tr })];
						return [t(lang, 'step.explainIsna', { t: tr })];
					case 'notna':
					case 'notnull':
						if (step.out.kind === 'frame') return [t(lang, 'step.explainNotnaFrame', { t: tr })];
						return [t(lang, 'step.explainNotna', { t: tr })];
					case 'str.lower':
					case 'str.upper':
					case 'str.title':
					case 'str.capitalize':
						return [t(lang, 'step.explainStrCase')];
					case 'str.strip':
					case 'str.lstrip':
					case 'str.rstrip':
						return [t(lang, 'step.explainStrStrip')];
					case 'str.len':
						return [t(lang, 'step.explainStrLen')];
					case 'str.contains':
					case 'str.startswith':
					case 'str.endswith':
						return [t(lang, 'step.explainStrTest', { t: tr })];
					case 'str.replace':
						return [t(lang, 'step.explainStrReplace')];
					case 'str.slice':
					case 'str.get':
						return [t(lang, 'step.explainStrSlice')];
					case 'where':
					case 'mask': {
						// The condition is the view's second column.
						const k = step.view.rows.filter((x) => x.cells[1] === (step.op === 'mask')).length;
						return [t(lang, step.op === 'where' ? 'step.explainWhere' : 'step.explainMask', { k })];
					}
					case 'map':
						return [
							t(
								lang,
								text(step.span).includes('lambda') ? 'step.explainApply' : 'step.explainMapDict'
							)
						];
					case 'apply':
						return [t(lang, 'step.explainApply')];
					case 'fillna':
						return [t(lang, 'step.explainFillna', { k: changedRows(step) })];
					case 'ffill':
						return [t(lang, 'step.explainFfill', { k: changedRows(step) })];
					case 'bfill':
						return [t(lang, 'step.explainBfill', { k: changedRows(step) })];
					case 'astype':
						return [
							t(lang, 'step.explainAstype', {
								dtype: step.out.kind === 'series' ? step.out.dtype : ''
							})
						];
					case 'round':
						return [t(lang, 'step.explainRound')];
					case 'abs':
						return [t(lang, 'step.explainAbs')];
					case 'rank':
						return [t(lang, 'step.explainRank')];
					case 'to_numeric':
						return [t(lang, 'step.explainToNumeric', { k: nullsOut(step) })];
					case 'cumsum':
						return [t(lang, 'step.explainCumsum')];
					case 'cummax':
						return [t(lang, 'step.explainCummax')];
					case 'cummin':
						return [t(lang, 'step.explainCummin')];
					case 'cut':
						return [t(lang, 'step.explainCut', { k: nullsOut(step) })];
					case 'duplicated':
						return [t(lang, 'step.explainDuplicated', { t: tr })];
					case 'between':
						return [t(lang, 'step.explainBetween', { t: tr })];
					case 'isin':
						return [t(lang, 'step.explainIsin', { t: tr })];
					case 'notin':
						return [t(lang, 'step.explainNotin', { t: tr })];
					default:
						return [t(lang, 'step.explainArith')];
				}
			}
			case 'filter':
				return [t(lang, 'step.explainFilter', { k, n })];
			case 'loc':
				return [
					t(lang, 'step.explainLoc', { k, n }),
					...(text(step.span).includes(':') ? [t(lang, 'step.explainLocSlice')] : [])
				];
			case 'iloc':
				return [
					t(lang, 'step.explainIloc', { k, n }),
					...(text(step.span).includes(':') ? [t(lang, 'step.explainIlocSlice')] : [])
				];
			case 'head':
				return [t(lang, 'step.explainHead', { k })];
			case 'tail':
				return [t(lang, 'step.explainTail', { k })];
			case 'sort': {
				if (step.op === 'sort_index') return [t(lang, 'step.explainSortIndex')];
				const keys = step.keys!.map((x) => x.name || 'values').join(', ');
				const lines = [t(lang, 'step.explainSort', { keys })];
				const keyCols = step.view.columns.flatMap((c, j) => (c.role === 'key' ? [j] : []));
				if (step.view.rows.some((x) => keyCols.some((j) => x.cells[j] === null)))
					lines.push(
						t(
							lang,
							text(step.span).includes('"first"')
								? 'step.explainSortNaNFirst'
								: 'step.explainSortNaN'
						)
					);
				if (step.ties) lines.push(t(lang, 'step.explainSortTies'));
				return lines;
			}
			case 'assign': {
				const names = step.names!.join(', ');
				const lines = [t(lang, 'step.explainAssign', { names })];
				const before = r.steps[r.steps.indexOf(step) - 1];
				if (
					before?.out.kind === 'frame' &&
					before.out.columns.some((c) => step.names!.includes(c.name))
				)
					lines.push(t(lang, 'step.explainAssignReplace'));
				return lines;
			}
			case 'count': {
				const out = step.out;
				const lines = [
					t(lang, 'step.explainValueCounts', { k: out.kind === 'series' ? out.index.length : 0 })
				];
				if (step.op === 'proportion') lines.push(t(lang, 'step.explainNormalize'));
				if (step.view.rows.some((x) => x.state === 'dropped'))
					lines.push(t(lang, 'step.explainValueCountsNaN'));
				return lines;
			}
			case 'dropna': {
				const lines = [t(lang, 'step.explainDropna', { k, n })];
				if (step.view.columns.some((c) => c.role === 'used'))
					lines.push(t(lang, 'step.explainDropnaSubset'));
				if (text(step.span).includes('"all"')) lines.push(t(lang, 'step.explainDropnaAll'));
				return lines;
			}
			case 'fill': {
				const filled = step.view.rows.reduce((a, x) => a + (x.changed?.length ?? 0), 0);
				const key =
					step.op === 'ffill'
						? 'step.explainFfill'
						: step.op === 'bfill'
							? 'step.explainBfill'
							: 'step.explainFillFrame';
				return [t(lang, key, { k: filled })];
			}
			case 'dedupe': {
				const lines = [t(lang, 'step.explainDedupe', { k, n })];
				if (step.view.columns.some((c) => c.role === 'used'))
					lines.push(t(lang, 'step.explainDedupeSubset'));
				return lines;
			}
			case 'rename':
				return [t(lang, 'step.explainRename', { names: step.names!.join(', ') })];
			case 'drop':
				return step.names!.length
					? [t(lang, 'step.explainDropColumns', { names: step.names!.join(', ') })]
					: [t(lang, 'step.explainDropRows', { k, n })];
			case 'nlargest':
				return [
					t(lang, step.op === 'nsmallest' ? 'step.explainNsmallest' : 'step.explainNlargest', {
						keys: step.keys!.map((x) => x.name || 'values').join(', '),
						k
					})
				];
			case 'reset_index':
				if (step.names!.length > 1)
					return [t(lang, 'step.explainResetIndexLevels', { name: step.names!.join(', ') })];
				return step.names!.length
					? [t(lang, 'step.explainResetIndex', { name: step.names![0] })]
					: [t(lang, 'step.explainResetIndexDrop')];
			case 'group': {
				if (step.op === 'resample') {
					const rule = step.label.match(/["']([^"']+)["']/)?.[1] ?? '';
					return [t(lang, 'step.explainResample', { rule, key: step.names![0] })];
				}
				const groups = new Set(
					step.view.rows.flatMap((x) => (x.group === undefined ? [] : [x.group]))
				);
				const lines = [
					t(lang, 'step.explainGroup', { k: groups.size, keys: step.names!.join(', ') })
				];
				if (step.view.rows.some((x) => x.state === 'dropped'))
					lines.push(t(lang, 'step.explainGroupNaN'));
				return lines;
			}
			case 'aggregate': {
				const out = step.out;
				const rows = out.kind === 'scalar' ? 0 : out.index.length;
				if (step.op === 'size') return [t(lang, 'step.explainAggregateSize')];
				if (step.op === 'lambda') {
					const lines = [t(lang, 'step.explainAggLambda', { k: rows })];
					const c = step.names!.length;
					if (c > 1) lines.push(t(lang, 'step.explainAggLambdaColumns', { c, calls: c * rows }));
					return lines;
				}
				if (step.op === 'agg' && out.kind === 'frame') {
					const keys = groupKeys(r);
					const names = out.columns.filter((c) => !keys.includes(c.name)).map((c) => c.name);
					return [t(lang, 'step.explainAgg', { names: names.join(', ') })];
				}
				const lines = [t(lang, 'step.explainAggregate', { op: step.op!, k: rows })];
				if (step.op === 'count') lines.push(t(lang, 'step.explainAggregateCount'));
				const empty = emptyBins(r);
				if (empty) lines.push(t(lang, 'step.explainResampleEmpty', { k: empty }));
				return lines;
			}
			case 'transform': {
				if (step.op === 'shift' || step.op === 'diff')
					return [
						t(lang, step.op === 'shift' ? 'step.explainGroupShift' : 'step.explainGroupDiff')
					];
				if (step.op === 'cumsum' || step.op === 'cummax' || step.op === 'cummin')
					return [t(lang, 'step.explainGroupCum', { op: step.op })];
				const lines = [t(lang, 'step.explainTransform', { op: step.op!, n })];
				if (step.view.rows.some((x) => x.group === undefined))
					lines.push(t(lang, 'step.explainTransformNaN'));
				return lines;
			}
			case 'groupfilter':
				return [t(lang, 'step.explainGroupFilter', { k, n })];
			case 'apply': {
				const calls = new Set(
					step.view.rows.flatMap((x) => (x.group === undefined ? [] : [x.group]))
				).size;
				const rows = step.out.kind === 'scalar' ? 0 : step.out.index.length;
				// names: the column of a SeriesGroupBy
				const first = t(
					lang,
					step.names ? 'step.explainGroupApplySeries' : 'step.explainGroupApply',
					{ k: calls }
				);
				const key = (
					{
						value: 'step.explainGroupApplyValue',
						columns: 'step.explainGroupApplyColumns',
						stack: 'step.explainGroupApplyStack',
						flat: 'step.explainGroupApplyFlat',
						restore: 'step.explainGroupApplyRestore'
					} as const
				)[step.op as 'value' | 'columns' | 'stack' | 'flat' | 'restore'];
				return [first, t(lang, key, { n: rows })];
			}
			case 'window': {
				const arg = step.label.match(/rolling\(([^,)]+)/)?.[1]?.trim() ?? '';
				const time = /^["']/.test(arg);
				const nan = step.view.rows.filter((x) => x.cells.at(-1) === null).length;
				if (step.ewm) {
					const a = step.ewm.alpha;
					const lines = [
						t(lang, 'step.explainEwm', {
							a: String(+a.toPrecision(3)),
							f: String(+(1 - a).toPrecision(3))
						})
					];
					if (nan) lines.push(t(lang, 'step.explainWindowNaN', { k: nan }));
					return lines;
				}
				const lines = step.label.startsWith('.expanding')
					? [t(lang, 'step.explainExpanding', { op: step.op! })]
					: [
							t(lang, time ? 'step.explainWindowTime' : 'step.explainWindow', {
								w: arg.replace(/["']/g, ''),
								op: step.op!
							})
						];
				if (/center\s*=\s*True/.test(step.label)) lines.push(t(lang, 'step.explainWindowCenter'));
				if (nan) lines.push(t(lang, 'step.explainWindowNaN', { k: nan }));
				return lines;
			}
			case 'match': {
				const m = step.merge!;
				const keys = step.view.columns.filter((c) => c.role === 'join').map((c) => c.name);
				const lines = [
					t(lang, 'step.explainMatch', {
						keys: keys.join(', '),
						matched: m.left - m.leftOnly,
						n: m.left
					})
				];
				if (m.leftOnly)
					lines.push(
						t(
							lang,
							step.op === 'inner' || step.op === 'right'
								? 'step.explainMatchLost'
								: 'step.explainMatchKept',
							{
								k: m.leftOnly,
								how: step.op!
							}
						)
					);
				if (step.view.rows.some((x) => Number(x.cells.at(-1)) > 1))
					lines.push(t(lang, 'step.explainMatchMany'));
				return lines;
			}
			case 'merge': {
				const m = step.merge!;
				if (step.op === 'join') return [t(lang, 'step.explainJoin', { rows: m.rows })];
				const lines = [t(lang, 'step.explainMerge', { rows: m.rows })];
				if (m.rightOnly) lines.push(t(lang, 'step.explainMergeRightOnly', { k: m.rightOnly }));
				return lines;
			}
			case 'concat': {
				const parts = new Set(step.view.rows.map((x) => x.group));
				const fresh = text(step.span).includes('ignore_index=True');
				return [
					t(lang, 'step.explainConcat', { k: parts.size }),
					t(lang, fresh ? 'step.explainConcatIgnore' : 'step.explainConcatIndex')
				];
			}
			case 'set_index':
				return [t(lang, 'step.explainSetIndex', { names: step.names!.join(', ') })];
			case 'reshape': {
				const out = step.out;
				const index = out.kind === 'frame' ? (out.indexName ?? '') : '';
				const columns = out.kind === 'frame' ? (out.columnsName ?? '') : '';
				switch (step.op) {
					case 'melt':
						return [
							t(lang, 'step.explainMelt', {
								k: n,
								var: step.names![0],
								value: step.names![1]
							})
						];
					case 'pivot':
						return [t(lang, 'step.explainPivot', { index, columns })];
					case 'pivot_table': {
						const m = text(step.span).match(/aggfunc\s*=\s*["'](\w+)["']/);
						return [
							t(lang, 'step.explainPivotTable', {
								index,
								columns: columns ? ` × ${columns}` : '',
								agg: m ? m[1] : 'mean'
							})
						];
					}
					case 'unstack':
						return [t(lang, 'step.explainUnstack', { level: columns })];
					case 'stack':
						return [t(lang, 'step.explainStack')];
					default:
						return [t(lang, 'step.explainCrosstab', { index, columns })];
				}
			}
			case 'reduce': {
				const out = step.out;
				if (out.kind === 'series') return [t(lang, 'step.explainReduceFrame', { op: step.op! })];
				const v = out.kind === 'scalar' ? formatScalar(out.value, out.dtype) : '';
				if (step.op === 'count') return [t(lang, 'step.explainCount', { v })];
				if (step.op === 'idxmax' || step.op === 'idxmin')
					return [t(lang, 'step.explainIdx', { op: step.op, v })];
				return [t(lang, 'step.explainReduce', { op: step.op!, v })];
			}
		}
	}

	/** shift(n) / diff(n): n from the label (1 when not given). */
	function periods(step: Step): number {
		const m = step.label.match(/(?:shift|diff)\(\s*(?:periods\s*=\s*)?(-?\d+)/);
		return m ? Number(m[1]) : 1;
	}

	/** After resample: how many bins have no rows. */
	function emptyBins(r: FrameRun): number {
		const g = r.steps.find((s) => s.kind === 'group' && s.op === 'resample');
		if (!g) return 0;
		const filled = new Set(g.view.rows.flatMap((x) => (x.group === undefined ? [] : [x.group])));
		return (g.bins ?? 0) - filled.size;
	}

	/** The keys of the expression's groupby, if it has one. */
	function groupKeys(r: FrameRun): string[] {
		return r.steps.find((s) => s.kind === 'group')?.names ?? [];
	}

	/** The result of an aggregation: where the group keys went (index, MultiIndex, columns). */
	function groupResultLine(r: FrameRun): string | null {
		const last = r.steps.at(-1);
		if (
			last?.kind !== 'aggregate' &&
			!(last?.kind === 'apply' && (last.op === 'value' || last.op === 'columns'))
		)
			return null;
		const v = r.result;
		if (v.kind === 'scalar') return null;
		const keys = groupKeys(r).join(', ');
		if (r.steps.some((s) => s.op === 'resample')) return t(lang, 'step.explainResultResample');
		if (v.levels) return t(lang, 'step.explainResultGroupsMulti', { keys });
		if (v.indexName) return t(lang, 'step.explainResultGroups', { keys });
		return t(lang, 'step.explainResultGroupsColumns');
	}

	// The code split around the active part, for highlighting.
	const parts = $derived.by(() => {
		const span = stage?.step?.span;
		if (!run || !span || attempt.error) return null;
		return {
			before: query.slice(0, span.start),
			active: query.slice(span.start, span.end),
			after: query.slice(span.end)
		};
	});
	const shown = $derived.by(() => {
		// ewm: a column with the weight of every row in the selected row's mean (later rows weigh 0),
		// before the result column so the frame stays on the result.
		if (stage?.step?.ewm && windowMarks) {
			const v = stage.step.view;
			const w = stage.step.ewm.weights[windowMarks.at];
			const k = v.columns.length - 1;
			const weight = (j: number) => (j < w.length ? Math.round(w[j] * 1000) / 1000 : 0);
			return {
				...v,
				columns: v.columns.toSpliced(k, 0, {
					name: t(lang, 'step.weight'),
					dtype: 'float64' as const
				}),
				rows: v.rows.map((r, j) => ({ ...r, cells: r.cells.toSpliced(k, 0, weight(j)) }))
			};
		}
		if (stage?.step) return stage.step.view;
		if (!run || !stage) return null;
		const view = valueView(run.result);
		// After value_counts or a groupby aggregation, each result row keeps the colour its rows had.
		const last = run.steps.at(-1)?.kind;
		if (view && (last === 'count' || last === 'aggregate'))
			view.rows.forEach((r, i) => (r.group = i));
		// After groupby().apply, each result row keeps the colour of the group it came from.
		const groups = run.steps.at(-1)?.outGroups;
		if (view && last === 'apply' && groups) view.rows.forEach((r, i) => (r.group = groups[i]));
		return view;
	});
	const caption = $derived(stage ? (stage.step ? stage.step.label : t(lang, 'step.result')) : '');

	// --- controls ---
	let timer: ReturnType<typeof setInterval> | undefined;
	function stop() {
		playing = false;
		clearInterval(timer);
	}
	function play() {
		if (playing) return stop();
		if (index >= stages.length - 1) index = 0;
		playing = true;
		timer = setInterval(() => {
			if (index >= stages.length - 1) stop();
			else index++;
		}, 1700);
	}

	let draft = $state('');
	let debounce: ReturnType<typeof setTimeout> | undefined;
	function startEditing() {
		stop();
		draft = query;
		editing = true;
	}
	function onInput() {
		clearTimeout(debounce);
		debounce = setTimeout(() => (query = draft), 250);
	}
	function stopEditing() {
		clearTimeout(debounce);
		query = draft;
		editing = false;
	}
	function reset() {
		query = code;
		draft = code;
	}

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) duration = 0;
		return stop;
	});
</script>

<div class="player panel">
	<div class="query">
		{#if editing}
			<!-- svelte-ignore a11y_autofocus (opened by the Edit button) -->
			<textarea
				class="code"
				bind:value={draft}
				oninput={onInput}
				aria-label={t(lang, 'step.editorLabel')}
				rows={Math.max(1, draft.split('\n').length)}
				spellcheck="false"
				autocomplete="off"
				autofocus></textarea>
		{:else}
			<!-- spans, not bare text: Svelte left the "before" text node behind when the block
			     switched to the plain query (the code showed twice on the Result stage) -->
			<pre class="code"><code
					>{#if parts}<span>{parts.before}</span><mark>{parts.active}</mark><span
							>{parts.after}</span
						>{:else}<span>{query}</span>{/if}</code
				></pre>
		{/if}
		{#if editable}
			<div class="query-actions">
				{#if editing}
					<button onclick={stopEditing}>{t(lang, 'step.done')}</button>
				{:else}
					<button onclick={startEditing}>✎ {t(lang, 'step.edit')}</button>
				{/if}
				{#if edited}
					<button onclick={reset}>{t(lang, 'step.reset')}</button>
				{/if}
			</div>
		{/if}
	</div>

	{#if attempt.error}
		{@const e = attempt.error}
		<div class="problem" class:info={e.kind === 'unsupported'} role="status">
			{#if e.kind === 'syntax'}
				<strong>{t(lang, 'step.syntaxError')}:</strong> {e.message}
			{:else if e.kind === 'unsupported'}
				{t(lang, 'step.unsupported')} <span class="detail">({e.message})</span>
			{:else}
				<strong>{t(lang, 'step.runtimeError', { type: e.pyType ?? 'an error' })}:</strong>
				<code>{e.message}</code>
			{/if}
		</div>
	{/if}

	{#if run && stage}
		<div class="stages" role="group" aria-label={t(lang, 'step.steps')}>
			<ol>
				{#each stages as s, i (i)}
					<li>
						<button
							class:active={i === index}
							class:done={i < index}
							aria-current={i === index ? 'step' : undefined}
							onclick={() => {
								stop();
								index = i;
							}}
						>
							{s.step ? s.step.label : t(lang, 'step.result')}
						</button>
					</li>
				{/each}
			</ol>
		</div>

		<div class="explain" aria-live="polite">
			{#each explain(stage, run) as line, i (i)}<p>{line}</p>{/each}
		</div>

		{#if shown}
			<FrameView
				view={shown}
				{caption}
				verdicts={stage.kind === 'filter' ||
					stage.kind === 'groupfilter' ||
					(stage.kind === 'loc' && shown.rows.some((r) => r.verdict !== undefined))}
				{duration}
				marked={windowMarks?.rows}
				focus={windowMarks?.focus}
			/>
			{#if windowMarks}
				<div class="window-nav">
					<button
						onclick={() => (windowAt = Math.max(0, windowMarks.at - 1))}
						disabled={windowMarks.at === 0}
						aria-label={t(lang, 'step.windowPrev')}
					>
						‹
					</button>
					<span aria-live="polite">{t(lang, 'step.windowOf', { label: windowMarks.label })}</span>
					<button
						onclick={() => (windowAt = Math.min((shown?.rows.length ?? 1) - 1, windowMarks.at + 1))}
						disabled={windowMarks.at >= (shown?.rows.length ?? 1) - 1}
						aria-label={t(lang, 'step.windowNext')}
					>
						›
					</button>
				</div>
			{/if}
		{:else if run.result.kind === 'scalar'}
			<p class="scalar"><code>{formatScalar(run.result.value, run.result.dtype)}</code></p>
		{/if}

		<div class="controls">
			<button onclick={() => (stop(), (index = Math.max(0, index - 1)))} disabled={index === 0}>
				← <span class="visually-hidden">{t(lang, 'step.prev')}</span>
			</button>
			<button class="primary" onclick={play}>
				{playing ? `❚❚ ${t(lang, 'step.pause')}` : `▶ ${t(lang, 'step.play')}`}
			</button>
			<button
				onclick={() => (stop(), (index = Math.min(stages.length - 1, index + 1)))}
				disabled={index === stages.length - 1}
			>
				<span class="visually-hidden">{t(lang, 'step.next')}</span> →
			</button>
			<span class="count">{index + 1} / {stages.length}</span>
		</div>
	{/if}
</div>

<style>
	.window-nav {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.9rem;
		color: var(--ink-2);
	}
	.player {
		margin: 1.5rem 0;
		padding: 0.85rem;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.query {
		display: flex;
		gap: 0.5rem;
		align-items: flex-start;
		flex-wrap: wrap;
	}
	.code {
		flex: 1 1 20rem;
		margin: 0;
		min-width: 0;
		padding: 0.55rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		font: 0.95rem var(--mono);
		white-space: pre-wrap;
		/* Long chains without spaces wrap instead of scrolling (a scroll region must be focusable). */
		overflow-wrap: anywhere;
		background: var(--surface);
		color: var(--ink);
	}
	textarea.code {
		resize: vertical;
		line-height: 1.5;
	}
	mark {
		background: color-mix(in srgb, var(--accent) 22%, transparent);
		color: inherit;
		border-radius: 3px;
		padding: 0.05rem 0.1rem;
		outline: 1px solid color-mix(in srgb, var(--accent) 55%, transparent);
	}
	.query-actions {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
	}
	button {
		font: 600 0.85rem var(--font);
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		border-color: var(--accent);
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	button.primary {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
	.problem {
		font-size: 0.9rem;
		padding: 0.45rem 0.7rem;
		border-left: 3px solid var(--critical);
		background: color-mix(in srgb, var(--critical) 8%, transparent);
	}
	.problem.info {
		border-left-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 8%, transparent);
	}
	.detail {
		color: var(--ink-2);
	}
	.stages ol {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0;
		padding: 0;
	}
	.stages li {
		display: flex;
		align-items: center;
		min-width: 0;
	}
	.stages li:not(:last-child)::after {
		content: '→';
		margin-left: 0.3rem;
		color: var(--muted);
	}
	.stages button {
		font: 700 0.78rem var(--mono);
		padding: 0.25rem 0.55rem;
		max-width: 22rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.stages button.done {
		color: var(--ink-2);
	}
	.stages button.active {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
	.explain p {
		margin: 0 0 0.25rem;
	}
	.scalar {
		margin: 0;
		font-size: 1.1rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		align-items: center;
	}
	.count {
		margin-left: auto;
		font-size: 0.85rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
</style>
