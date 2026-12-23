// Reshaping for the teaching engine: melt (wide → long), pivot / pivot_table / unstack / crosstab
// (long → wide) and stack. Pure functions; the Runner (run.ts) records the steps. Every rule is
// cross-checked against pandas in .venv (crosscheck.test.ts, corpus.ts).
//
// Wide results sort their row and column labels; a combination that doesn't occur is NaN (which
// turns int into float64) unless a fill_value fills it.

import { runtime, TeachError } from './errors.ts';
import { aggregate, makeGrouping, type AggFunc } from './groupby.ts';
import { commonDtype } from './merge.ts';
import { fillDtype } from './methods.ts';
import { sortOrder } from './ops.ts';
import type { Column, Dtype, Frame, Label, Series, Value } from './types.ts';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Distinct values in sorted order (NaN last). */
function sortedUnique(values: Value[]): Value[] {
	const seen = new Map<string, Value>();
	for (const v of values) seen.set(JSON.stringify(v), v);
	const list = [...seen.values()];
	const types = new Set(list.filter((v) => v !== null).map((v) => typeof v));
	if (types.size > 1) throw new TeachError('unsupported', 'labels of mixed types');
	return sortOrder([list], [true], 'last').order.map((i) => list[i]);
}

/** Column labels must be text in the engine (pandas allows any value). */
function columnName(v: Value): string {
	if (typeof v !== 'string') throw new TeachError('unsupported', 'column labels that are not text');
	return v;
}

/**
 * `melt(id_vars, value_vars, var_name, value_name)`: every value column becomes rows; the rows come
 * column by column. `part` says which value column each output row came from.
 */
export function melt(
	f: Frame,
	idVars: string[],
	valueVars: string[] | null,
	varName: string | null,
	valueName: string
): { frame: Frame; part: number[]; source: number[] } {
	const get = (n: string) => {
		const c = f.columns.find((x) => x.name === n);
		if (!c)
			throw runtime(
				'KeyError',
				`"The following id_vars or value_vars are not present in the DataFrame: ['${n}']"`
			);
		return c;
	};
	const ids = idVars.map(get);
	const vals = (valueVars ?? f.columns.map((c) => c.name).filter((n) => !idVars.includes(n))).map(
		get
	);
	const n = f.index.length;
	const varCol = varName ?? f.columnsName ?? 'variable';
	if ([...idVars].includes(valueName))
		throw runtime(
			'ValueError',
			`value_name (${valueName}) cannot match an element in the DataFrame columns.`
		);
	const part = vals.flatMap((_, k) => range(n).map(() => k));
	const source = vals.flatMap(() => range(n));
	let dtype: Dtype | null = null;
	for (const c of vals) dtype = dtype === null ? c.dtype : commonDtype(dtype, c.dtype);
	const columns: Column[] = [
		...ids.map((c) => ({ name: c.name, dtype: c.dtype, values: source.map((i) => c.values[i]) })),
		{
			name: varCol,
			dtype: 'str' as Dtype,
			values: vals.flatMap((c) => range(n).map(() => c.name))
		},
		{ name: valueName, dtype: dtype ?? 'float64', values: vals.flatMap((c) => c.values) }
	];
	const index = part.map((_, i) => i);
	return { frame: { kind: 'frame', index, ids: [...index], columns }, part, source };
}

/** A wide table: rows × columns, each cell from `cell` (null: the combination doesn't occur). */
function wide(
	rowLabels: Value[],
	colLabels: Value[],
	cells: (Value | undefined)[][],
	dtype: Dtype,
	fill: Value | undefined,
	names: { index: string | null; columns: string | null; indexDtype: Dtype }
): Frame {
	const columns: Column[] = colLabels.map((c, j) => {
		const missing = rowLabels.some((_, i) => cells[i][j] === undefined);
		const values = rowLabels.map((_, i) => {
			const v = cells[i][j];
			return v === undefined ? (fill ?? null) : v;
		});
		return {
			name: columnName(c),
			dtype: fillDtype(dtype, fill === undefined ? null : fill, missing),
			values
		};
	});
	const f: Frame = {
		kind: 'frame',
		index: rowLabels as Label[],
		ids: range(rowLabels.length),
		columns,
		columnsName: names.columns,
		indexName: names.index,
		indexDtype: names.indexDtype
	};
	return f;
}

/** `pivot(index=, columns=, values=)`: one cell per (index, columns) pair; pairs must be unique. */
export function pivot(f: Frame, index: Column, cols: Column, values: Column): Frame {
	if (index.values.includes(null) || cols.values.includes(null))
		throw new TeachError('unsupported', 'pivot() with a missing key');
	const rows = sortedUnique(index.values);
	const colLabels = sortedUnique(cols.values);
	const cells = rows.map(() => colLabels.map((): Value | undefined => undefined));
	const ri = new Map(rows.map((v, i) => [JSON.stringify(v), i]));
	const ci = new Map(colLabels.map((v, j) => [JSON.stringify(v), j]));
	f.index.forEach((_, k) => {
		const i = ri.get(JSON.stringify(index.values[k]))!;
		const j = ci.get(JSON.stringify(cols.values[k]))!;
		if (cells[i][j] !== undefined)
			throw runtime('ValueError', 'Index contains duplicate entries, cannot reshape');
		cells[i][j] = values.values[k];
	});
	return wide(rows, colLabels, cells, values.dtype, undefined, {
		index: index.name,
		columns: cols.name,
		indexDtype: index.dtype
	});
}

/**
 * `pivot_table(values=, index=, columns=, aggfunc=, fill_value=)`: groups by index (and columns),
 * aggregates values; rows with a missing key are left out. Without columns: one column, `values`.
 */
export function pivotTable(
	f: Frame,
	index: Column,
	cols: Column | null,
	values: Column,
	fn: AggFunc,
	fill: Value | undefined
): { frame: Frame; rowGroup: number[] } {
	const keys = cols ? [index, cols] : [index];
	const g = makeGrouping(f, keys, true, true);
	const agg = aggregate(fn, values, g.members);
	const rows = sortedUnique(g.groupKeys.map((k) => k[0]));
	const colLabels = cols ? sortedUnique(g.groupKeys.map((k) => k[1])) : [values.name];
	const cells = rows.map(() => colLabels.map((): Value | undefined => undefined));
	const ri = new Map(rows.map((v, i) => [JSON.stringify(v), i]));
	const ci = new Map(colLabels.map((v, j) => [JSON.stringify(v), j]));
	g.groupKeys.forEach((k, p) => {
		const j = cols ? ci.get(JSON.stringify(k[1]))! : 0;
		cells[ri.get(JSON.stringify(k[0]))!][j] = agg.values[p];
	});
	const frame = wide(rows, colLabels, cells, agg.dtype, fill, {
		index: index.name,
		columns: cols ? cols.name : null,
		indexDtype: index.dtype
	});
	if (!cols) delete frame.columnsName;
	// The cell each source row ends up in (its row of the result), for colouring.
	return {
		frame,
		rowGroup: g.rowGroup.map((p) => (p < 0 ? -1 : ri.get(JSON.stringify(g.groupKeys[p][0]))!))
	};
}

/** `crosstab(a, b)`: how often each pair occurs, 0 where it doesn't (int64). */
export function crosstab(a: Series, b: Series): Frame {
	const f: Frame = {
		kind: 'frame',
		index: a.index,
		ids: a.ids,
		columns: [
			{ name: a.name ?? 'row_0', dtype: a.dtype, values: a.values },
			{ name: b.name ?? 'col_0', dtype: b.dtype, values: b.values }
		]
	};
	const { frame } = pivotTable(f, f.columns[0], f.columns[1], f.columns[0], 'size', 0);
	return frame;
}

/** `s.unstack()`: the last of two index levels becomes the columns. */
export function unstack(s: Series, fill: Value | undefined): Frame {
	if (!s.levels || s.levels.length !== 2)
		throw new TeachError('unsupported', 'unstack() of other than a Series with two index levels');
	const outer = s.index.map((l) => (l as Value[])[0]);
	const inner = s.index.map((l) => (l as Value[])[1]);
	if (inner.includes(null)) throw new TeachError('unsupported', 'unstack() with a missing label');
	const rows = sortedUnique(outer);
	const colLabels = sortedUnique(inner);
	const cells = rows.map(() => colLabels.map((): Value | undefined => undefined));
	const ri = new Map(rows.map((v, i) => [JSON.stringify(v), i]));
	const ci = new Map(colLabels.map((v, j) => [JSON.stringify(v), j]));
	s.values.forEach((v, k) => {
		const i = ri.get(JSON.stringify(outer[k]))!;
		const j = ci.get(JSON.stringify(inner[k]))!;
		if (cells[i][j] !== undefined)
			throw runtime('ValueError', 'Index contains duplicate entries, cannot reshape');
		cells[i][j] = v;
	});
	return wide(rows, colLabels, cells, s.dtype, fill, {
		index: s.levels[0].name,
		columns: s.levels[1].name,
		indexDtype: s.levels[0].dtype
	});
}

/** `df.stack()`: every cell becomes a row, indexed by (row label, column name); NaN is kept. */
export function stack(f: Frame): Series {
	if (f.levels) throw new TeachError('unsupported', 'stack() of a frame with a MultiIndex');
	let dtype: Dtype | null = null;
	for (const c of f.columns) dtype = dtype === null ? c.dtype : commonDtype(dtype, c.dtype);
	const index: Label[] = [];
	const values: Value[] = [];
	f.index.forEach((l, i) => {
		for (const c of f.columns) {
			index.push([l as Value, c.name]);
			values.push(c.values[i]);
		}
	});
	return {
		kind: 'series',
		name: null,
		dtype: dtype ?? 'float64',
		index,
		ids: range(index.length),
		values,
		levels: [
			{
				name: f.indexName ?? null,
				dtype: f.indexDtype ?? (typeof f.index[0] === 'string' ? 'str' : 'int64')
			},
			{ name: f.columnsName ?? null, dtype: 'str' }
		]
	};
}
