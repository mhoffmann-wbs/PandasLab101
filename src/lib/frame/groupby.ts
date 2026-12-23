// groupby for the teaching engine: splitting rows into groups and the aggregations pandas runs per
// group. Pure functions; the Runner (run.ts) records the steps. Every rule is cross-checked against
// pandas in .venv (crosscheck.test.ts, corpus.ts).
//
// pandas' groupby sum and mean use Kahan (compensated) summation, unlike Series.sum's pairwise
// summation, so a group's mean can differ from `group.mean()` in the last digit. The engine
// does the same.

import { runtime, TeachError } from './errors.ts';
import { compareValues, isInt, isTime, sortOrder } from './ops.ts';
import type { Column, Dtype, Frame, Value } from './types.ts';

export interface Grouping {
	/** The key columns. */
	keys: Column[];
	/** Per row: the group it belongs to (its position in the result), or -1 (a NaN key, dropna). */
	rowGroup: number[];
	/** Per group, in result order: its key values, one per key. */
	groupKeys: Value[][];
	/** Per group: the positions of its rows, in table order. */
	members: number[][];
}

/**
 * The groups of `f` by the key columns. sort=True orders groups by their keys (NaN last), else by
 * first appearance. dropna=True leaves rows with a NaN in any key out of every group.
 */
export function makeGrouping(f: Frame, keys: Column[], sort: boolean, dropna: boolean): Grouping {
	const slot = new Map<string, number>();
	const found: Value[][] = [];
	const rows: number[][] = [];
	const firstSlot = f.index.map((_, i) => {
		const k = keys.map((c) => c.values[i]);
		if (dropna && k.some((v) => v === null)) return -1;
		const id = JSON.stringify(k);
		let s = slot.get(id);
		if (s === undefined) {
			s = found.length;
			slot.set(id, s);
			found.push(k);
			rows.push([]);
		}
		rows[s].push(i);
		return s;
	});
	let order = found.map((_, s) => s);
	if (sort) {
		const types = keys.map(
			(_, k) => new Set(found.map((g) => typeof g[k]).filter((t) => t !== 'object'))
		);
		if (types.some((t) => t.size > 1))
			throw new TeachError('unsupported', 'group keys of mixed types');
		order = sortOrder(
			keys.map((_, k) => found.map((g) => g[k])),
			keys.map(() => true),
			'last'
		).order;
	}
	const position = new Map(order.map((s, p) => [s, p]));
	return {
		keys,
		rowGroup: firstSlot.map((s) => (s < 0 ? -1 : position.get(s)!)),
		groupKeys: order.map((s) => found[s]),
		members: order.map((s) => rows[s])
	};
}

export const aggFuncs = [
	'sum',
	'mean',
	'median',
	'min',
	'max',
	'count',
	'size',
	'nunique',
	'first',
	'last'
] as const;
export type AggFunc = (typeof aggFuncs)[number];
export const isAggFunc = (name: string): name is AggFunc =>
	(aggFuncs as readonly string[]).includes(name);

/** Kahan summation, as pandas' cython group_sum / group_mean do it. */
function kahan(xs: number[]): number {
	let sum = 0;
	let comp = 0;
	for (const x of xs) {
		const y = x - comp;
		const t = sum + y;
		comp = t - sum - y;
		if (Number.isNaN(comp)) comp = 0;
		sum = t;
	}
	return sum;
}

/** An empty group (a resample bin without rows) gives NaN: ints become float64, bools object. */
const withGaps = (d: Dtype, values: Value[]): Dtype =>
	!values.includes(null) ? d : isInt(d) ? 'float64' : d === 'bool' ? 'object' : d;

const textual = (d: Dtype) => d === 'str' || d === 'object' || d === 'category';

/**
 * One aggregation of a column over every group: the result column's dtype and one value per group.
 * `members` are the row positions of each group.
 */
export function aggregate(
	fn: AggFunc,
	col: Column,
	members: number[][]
): { dtype: Dtype; values: Value[] } {
	const groups = members.map((rows) => rows.map((i) => col.values[i]));
	const present = groups.map((g) => g.filter((v) => v !== null));
	switch (fn) {
		case 'size':
			return { dtype: 'int64', values: groups.map((g) => g.length) };
		case 'count':
			return { dtype: 'int64', values: present.map((g) => g.length) };
		case 'nunique':
			return { dtype: 'int64', values: present.map((g) => new Set(g).size) };
		case 'first':
		case 'last': {
			const values = present.map((g) => (g.length ? (fn === 'first' ? g[0] : g.at(-1)!) : null));
			return { dtype: withGaps(col.dtype, values), values };
		}
		case 'min':
		case 'max': {
			if (col.dtype === 'object') throw new TeachError('unsupported', `${fn}() of mixed values`);
			const values = present.map((g) => {
				if (!g.length) return null;
				return g.reduce((a, b) => {
					const d = compareValues(a, b);
					return fn === 'min' ? (d <= 0 ? a : b) : d >= 0 ? a : b;
				});
			});
			return { dtype: withGaps(col.dtype, values), values };
		}
		case 'sum': {
			if (isTime(col.dtype)) throw new TeachError('unsupported', `sum() of ${col.dtype} values`);
			if (col.dtype === 'str') {
				if (present.some((g) => !g.length))
					throw new TeachError('unsupported', 'the sum of a text group without values');
				return { dtype: 'str', values: present.map((g) => g.join('')) };
			}
			if (textual(col.dtype)) throw new TeachError('unsupported', `sum() of ${col.dtype} values`);
			if (col.dtype === 'float64')
				return { dtype: 'float64', values: present.map((g) => kahan(g as number[]) + 0) };
			if (col.dtype === 'bool' || isInt(col.dtype))
				return {
					dtype: 'int64',
					values: present.map((g) => g.reduce((a: number, b) => a + Number(b), 0))
				};
			throw new TeachError('unsupported', `sum() of ${col.dtype} values`);
		}
		case 'mean':
		case 'median': {
			if (textual(col.dtype))
				throw runtime('TypeError', `dtype '${col.dtype}' does not support operation '${fn}'`);
			if (isTime(col.dtype)) throw new TeachError('unsupported', `${fn}() of ${col.dtype} values`);
			const values = present.map((g) => {
				if (!g.length) return null;
				const xs = g.map(Number);
				if (fn === 'mean') return kahan(xs) / xs.length;
				const s = [...xs].sort((a, b) => a - b);
				const m = s.length >> 1;
				return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
			});
			return { dtype: 'float64', values };
		}
	}
}

/**
 * `transform(fn)`: each row gets its group's result; rows outside every group (a NaN key) get NaN,
 * which turns an int result into float64.
 */
export function transformColumn(
	fn: AggFunc,
	col: Column,
	g: Grouping
): { dtype: Dtype; values: Value[] } {
	const agg = aggregate(fn, col, g.members);
	const values = g.rowGroup.map((p) => (p < 0 ? null : agg.values[p]));
	const gaps = g.rowGroup.includes(-1);
	const dtype = gaps && (agg.dtype === 'int64' || agg.dtype === 'bool') ? 'float64' : agg.dtype;
	return { dtype: gaps && agg.dtype === 'bool' ? 'object' : dtype, values };
}
