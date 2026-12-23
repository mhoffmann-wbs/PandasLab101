// merge and concat for the teaching engine: which rows match, in which order they come out, and
// what the padding with NaN does to the dtypes. Pure functions; the Runner (run.ts) records the
// steps. Every rule is cross-checked against pandas in .venv (crosscheck.test.ts, corpus.ts).
//
// Row order (pandas 3): inner and left keep the left rows' order, each with its matches in the
// right table's order; right keeps the right rows' order; outer (and sort=True) orders by the
// keys, within a key the left rows first. A missing key (NaN) matches another NaN, as in pandas.

import { runtime, TeachError } from './errors.ts';
import { fillDtype } from './methods.ts';
import { isNumeric, sortOrder } from './ops.ts';
import type { Column, Dtype, Frame, Value } from './types.ts';

export type How = 'inner' | 'left' | 'right' | 'outer' | 'cross';
export type Validate = 'one_to_one' | 'one_to_many' | 'many_to_one' | 'many_to_many';

export interface MergeSpec {
	how: How;
	leftOn: string[];
	rightOn: string[];
	suffixes: [string | null, string | null];
	/** The name of the indicator column, or null for none. */
	indicator: string | null;
	validate: Validate | null;
	sort: boolean;
	/** join: keys of different dtypes simply don't match (merge raises a ValueError instead). */
	looseKeys?: boolean;
}

export interface MergeResult {
	frame: Frame;
	/** Per output row: the left and right row it was built from (null: padded with NaN). */
	pairs: [number | null, number | null][];
	/** Per output row: its key group (rows with the same key share it, in order of appearance). */
	keyGroup: number[];
	/** Columns of the result that hold the keys, and those that came from the right table. */
	keyColumns: string[];
	rightColumns: string[];
	/** Per left row: how many right rows it matched. */
	leftMatches: number[];
}

const keyOf = (cols: Column[], i: number) => JSON.stringify(cols.map((c) => c.values[i]));

function checkKeyDtypes(l: Column[], r: Column[]) {
	l.forEach((c, k) => {
		const d = r[k].dtype;
		const num = (x: Dtype) => isNumeric(x) || x === 'bool';
		if (num(c.dtype) !== num(d))
			throw runtime(
				'ValueError',
				`You are trying to merge on ${c.dtype} and ${d} columns for key '${c.name}'. If you wish to proceed you should use pd.concat`
			);
	});
}

function validateKeys(spec: MergeSpec, l: Column[], r: Column[], nl: number, nr: number) {
	if (!spec.validate || spec.validate === 'many_to_many') return;
	const unique = (cols: Column[], n: number) =>
		new Set(Array.from({ length: n }, (_, i) => keyOf(cols, i))).size === n;
	const name = spec.validate.replaceAll('_', '-');
	const leftOne = spec.validate === 'one_to_one' || spec.validate === 'one_to_many';
	const rightOne = spec.validate === 'one_to_one' || spec.validate === 'many_to_one';
	if (leftOne && !unique(l, nl))
		throw runtime('MergeError', `Merge keys are not unique in left dataset; not a ${name} merge`);
	if (rightOne && !unique(r, nr))
		throw runtime('MergeError', `Merge keys are not unique in right dataset; not a ${name} merge`);
}

/** The output rows as (left, right) pairs, in pandas' order. */
function matchRows(
	spec: MergeSpec,
	l: Column[],
	r: Column[],
	nl: number,
	nr: number
): [number | null, number | null][] {
	if (spec.how === 'cross')
		return Array.from({ length: nl * nr }, (_, i) => [Math.floor(i / nr), i % nr]);
	const rightBy = new Map<string, number[]>();
	for (let j = 0; j < nr; j++) {
		const k = keyOf(r, j);
		rightBy.set(k, [...(rightBy.get(k) ?? []), j]);
	}
	const leftBy = new Map<string, number[]>();
	for (let i = 0; i < nl; i++) {
		const k = keyOf(l, i);
		leftBy.set(k, [...(leftBy.get(k) ?? []), i]);
	}
	const pairs: [number | null, number | null][] = [];
	if (spec.how === 'right' && !spec.sort) {
		for (let j = 0; j < nr; j++) {
			const ls = leftBy.get(keyOf(r, j));
			if (ls) for (const i of ls) pairs.push([i, j]);
			else pairs.push([null, j]);
		}
		return pairs;
	}
	if ((spec.how === 'inner' || spec.how === 'left') && !spec.sort) {
		for (let i = 0; i < nl; i++) {
			const rs = rightBy.get(keyOf(l, i));
			if (rs) for (const j of rs) pairs.push([i, j]);
			else if (spec.how === 'left') pairs.push([i, null]);
		}
		return pairs;
	}
	// outer, or sort=True: by key, within a key left rows × right rows.
	const keys: string[] = [];
	const values: Value[][] = [];
	const add = (k: string, cols: Column[], i: number) => {
		if (keys.includes(k)) return;
		keys.push(k);
		values.push(cols.map((c) => c.values[i]));
	};
	for (let i = 0; i < nl; i++) add(keyOf(l, i), l, i);
	if (spec.how === 'outer' || spec.how === 'right')
		for (let j = 0; j < nr; j++) add(keyOf(r, j), r, j);
	const order = sortOrder(
		l.map((_, k) => values.map((v) => v[k])),
		l.map(() => true),
		'last'
	).order;
	for (const p of order) {
		const ls = leftBy.get(keys[p]) ?? [];
		const rs = rightBy.get(keys[p]) ?? [];
		if (ls.length && rs.length) for (const i of ls) for (const j of rs) pairs.push([i, j]);
		else if (ls.length && spec.how !== 'inner' && spec.how !== 'right')
			for (const i of ls) pairs.push([i, null]);
		else if (rs.length && spec.how !== 'inner' && spec.how !== 'left')
			for (const j of rs) pairs.push([null, j]);
	}
	return pairs;
}

/** A column taken row by row from one table, NaN where the row has no partner there. */
function pick(c: Column, rows: (number | null)[], name = c.name): Column {
	const values = rows.map((i) => (i === null ? null : c.values[i]));
	return { name, dtype: fillDtype(c.dtype, null, rows.includes(null)), values };
}

/** The common dtype of two columns stacked or combined (concat, key columns of an outer merge). */
export function commonDtype(a: Dtype, b: Dtype): Dtype {
	if (a === b) return a;
	if (isNumeric(a) && isNumeric(b)) return 'float64';
	return 'object';
}

export function merge(left: Frame, right: Frame, spec: MergeSpec): MergeResult {
	const nl = left.index.length;
	const nr = right.index.length;
	const col = (f: Frame, n: string) => {
		const c = f.columns.find((x) => x.name === n);
		if (!c) throw runtime('KeyError', `'${n}'`);
		return c;
	};
	const lk = spec.leftOn.map((n) => col(left, n));
	const rk = spec.rightOn.map((n) => col(right, n));
	if (spec.how !== 'cross' && !spec.looseKeys) checkKeyDtypes(lk, rk);
	validateKeys(spec, lk, rk, nl, nr);
	const pairs = matchRows(spec, lk, rk, nl, nr);
	const lrows = pairs.map((p) => p[0]);
	const rrows = pairs.map((p) => p[1]);

	// A key named the same on both sides is one column, filled from whichever side has the row.
	const shared = spec.leftOn.filter((n, k) => spec.rightOn[k] === n);
	const lnames = left.columns.map((c) => c.name);
	const rnames = right.columns.filter((c) => !shared.includes(c.name)).map((c) => c.name);
	const overlap = new Set(lnames.filter((n) => !shared.includes(n) && rnames.includes(n)));
	const [ls, rs] = spec.suffixes;
	if (overlap.size && ls === null && rs === null)
		throw runtime(
			'ValueError',
			`columns overlap but no suffix specified: [${[...overlap].join(', ')}]`
		);
	const rename = (n: string, s: string | null) => (overlap.has(n) ? n + (s ?? '') : n);
	const columns: Column[] = left.columns.map((c) => {
		if (!shared.includes(c.name)) return pick(c, lrows, rename(c.name, ls));
		const rc = col(right, c.name);
		const values = pairs.map(([i, j]) => (i !== null ? c.values[i] : rc.values[j!]));
		const fromRight = lrows.includes(null);
		return { name: c.name, dtype: fromRight ? commonDtype(c.dtype, rc.dtype) : c.dtype, values };
	});
	const rightColumns = right.columns
		.filter((c) => !shared.includes(c.name))
		.map((c) => pick(c, rrows, rename(c.name, rs)));
	columns.push(...rightColumns);
	if (spec.indicator) {
		if (columns.some((c) => c.name === spec.indicator))
			throw runtime('ValueError', `Cannot use name of an existing column for indicator column`);
		columns.push({
			name: spec.indicator,
			dtype: 'category',
			values: pairs.map(([i, j]) => (i === null ? 'right_only' : j === null ? 'left_only' : 'both'))
		});
	}
	const names = new Set<string>();
	for (const c of columns) {
		if (names.has(c.name)) throw new TeachError('unsupported', `two columns named ${c.name}`);
		names.add(c.name);
	}

	const groups = new Map<string, number>();
	const keyGroup = pairs.map(([i, j]) => {
		const k = i !== null ? keyOf(lk, i) : keyOf(rk, j!);
		if (!groups.has(k)) groups.set(k, groups.size);
		return groups.get(k)!;
	});
	const leftMatches = Array.from({ length: nl }, () => 0);
	for (const [i, j] of pairs) if (i !== null && j !== null) leftMatches[i]++;
	const ids = pairs.map((_, i) => i);
	return {
		frame: { kind: 'frame', index: ids, ids: [...ids], columns },
		pairs,
		keyGroup,
		keyColumns: [
			...shared,
			...spec.leftOn.filter((n) => !shared.includes(n)).map((n) => rename(n, ls)),
			...spec.rightOn.filter((n) => !shared.includes(n)).map((n) => rename(n, rs))
		],
		rightColumns: rightColumns.map((c) => c.name),
		leftMatches
	};
}

/** `pd.concat(frames)`: rows stacked, columns united in order of appearance, gaps NaN. */
export function concat(frames: Frame[], ignoreIndex: boolean): { frame: Frame; part: number[] } {
	const names: string[] = [];
	for (const f of frames)
		for (const c of f.columns) if (!names.includes(c.name)) names.push(c.name);
	const columns: Column[] = names.map((name) => {
		// The dtype of the frames that have the column; a frame without it pads with NaN.
		let dtype: Dtype | null = null;
		let padded = false;
		const values: Value[] = [];
		for (const f of frames) {
			const c = f.columns.find((x) => x.name === name);
			if (c) dtype = dtype === null ? c.dtype : commonDtype(dtype, c.dtype);
			else if (f.index.length) padded = true;
			values.push(...(c ? c.values : f.index.map(() => null)));
		}
		return { name, dtype: fillDtype(dtype ?? 'float64', null, padded), values };
	});
	const index = ignoreIndex
		? frames.flatMap((f) => f.index).map((_, i) => i)
		: frames.flatMap((f) => f.index);
	if (!ignoreIndex && frames.some((f) => f.levels))
		throw new TeachError('unsupported', 'concat of a MultiIndex');
	const part = frames.flatMap((f, k) => f.index.map(() => k));
	const names0 = new Set(frames.map((f) => f.indexName ?? null));
	const frame: Frame = {
		kind: 'frame',
		index,
		ids: part.map((_, i) => i),
		columns
	};
	if (!ignoreIndex && names0.size === 1 && [...names0][0] !== null)
		frame.indexName = [...names0][0];
	return { frame, part };
}
