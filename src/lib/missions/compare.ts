// Comparing a captured pandas result (python/capture.ts) with a goal's reference result.
// A port of sql/compare.ts to DataFrames, lenient where pandas gives several right answers:
//  - Named index levels count as columns, so `groupby("x").sum()`, `.reset_index()` and
//    `as_index=False` all match. Unnamed row labels are ignored (`reset_index(drop=True)` is fine),
//    unless the goal sets `index`.
//  - Columns match by name in any order. A Series' own name is free (`rename` or not).
//  - Whole floats equal ints (`75.0 == 75`), floats compare to 9 decimals, missing equals missing.
//  - Rows compare as a multiset unless the goal is ordered (its reference sorts).
// A scalar is a 1 × 1 table.
import type { Captured, CellValue } from '#lib/python/capture.ts';

export interface CompareOptions {
	ordered?: boolean;
	/** The row labels must match too (all index levels, named or not). */
	index?: boolean;
	/** The dtypes must match exactly. */
	dtypes?: boolean;
}

interface Column {
	/** null: any name matches (a Series' values, a scalar, an array). */
	name: string | null;
	dtype: string;
	values: CellValue[];
}
interface Table {
	columns: Column[];
	rows: number;
	scalar: boolean;
}

export type Mismatch =
	| { kind: 'value'; expectedScalar: boolean }
	| { kind: 'columns'; expected: number; actual: number }
	| { kind: 'names'; names: string[] }
	| { kind: 'rowCount'; expected: number; actual: number }
	| { kind: 'dtypes'; column: string; expected: string; actual: string }
	| { kind: 'rows' }
	| { kind: 'order' };

const INDEX = '(index)';

function toTable(c: Captured, index: boolean): Table | null {
	if (c.kind === 'other') return null;
	if (c.kind === 'scalar')
		return { columns: [{ name: null, dtype: c.type, values: [c.value] }], rows: 1, scalar: true };
	const levels = c.index
		.filter((l) => index || l.name !== null)
		.map((l) => ({ ...l, name: l.name ?? INDEX }));
	const cols = c.kind === 'frame' ? c.columns : c.columns.map((col) => ({ ...col, name: null }));
	return { columns: [...levels, ...cols], rows: c.rows, scalar: false };
}

/** Number → rounded to 9 significant decimals, so float noise and 75 vs 75.0 compare equal. */
function cellKey(v: CellValue): CellValue {
	if (typeof v === 'number') return Number.isInteger(v) ? v : Number(v.toPrecision(12));
	return v;
}

/** Pairs each expected column with an actual one: same name first, then the free ones in order. */
function pair(actual: Column[], expected: Column[]): Column[] | { missing: string[] } {
	const used = new Set<number>();
	const out: (Column | undefined)[] = expected.map((e) => {
		if (e.name === null) return undefined;
		const i = actual.findIndex((a, j) => !used.has(j) && a.name === e.name);
		if (i < 0) return undefined;
		used.add(i);
		return actual[i];
	});
	const missing: string[] = [];
	expected.forEach((e, k) => {
		if (out[k]) return;
		// A named expected column takes only a free actual column (a Series' values, a scalar).
		const i = actual.findIndex((a, j) => !used.has(j) && (e.name === null || a.name === null));
		if (i < 0) {
			missing.push(e.name ?? '?');
			return;
		}
		used.add(i);
		out[k] = actual[i];
	});
	return missing.length ? { missing } : (out as Column[]);
}

/** Broad dtype families: values of the same family compare by value. */
export function dtypeFamily(dtype: string): string {
	const d = dtype.toLowerCase();
	if (/^u?int|^float|^complex/.test(d)) return 'number';
	if (d === 'bool' || d === 'boolean') return 'bool';
	if (d.startsWith('datetime') || d === 'timestamp') return 'datetime';
	if (d.startsWith('timedelta')) return 'timedelta';
	if (d === 'category') return 'category';
	return 'text';
}

function rowKeys(cols: Column[], rows: number): string[] {
	const keys: string[] = [];
	for (let r = 0; r < rows; r++) keys.push(JSON.stringify(cols.map((c) => cellKey(c.values[r]))));
	return keys;
}

/** null if `actual` matches `expected`, otherwise what differs first. */
export function compareCaptured(
	actual: Captured,
	expected: Captured,
	{ ordered = false, index = false, dtypes = false }: CompareOptions = {}
): Mismatch | null {
	const exp = toTable(expected, index);
	const act = toTable(actual, index);
	if (!exp || !act) return { kind: 'value', expectedScalar: exp?.scalar ?? false };
	if (exp.scalar !== act.scalar && (exp.rows !== 1 || act.rows !== 1))
		return { kind: 'value', expectedScalar: exp.scalar };
	if (act.columns.length !== exp.columns.length)
		return { kind: 'columns', expected: exp.columns.length, actual: act.columns.length };
	const paired = pair(act.columns, exp.columns);
	if (!Array.isArray(paired))
		return { kind: 'names', names: exp.columns.map((c) => c.name ?? '…') };
	if (act.rows !== exp.rows) return { kind: 'rowCount', expected: exp.rows, actual: act.rows };
	const dtypeMismatch = () => {
		const i = exp.columns.findIndex((e, k) =>
			dtypes ? e.dtype !== paired[k].dtype : dtypeFamily(e.dtype) !== dtypeFamily(paired[k].dtype)
		);
		if (i < 0 || exp.scalar) return null;
		const e = exp.columns[i];
		return {
			kind: 'dtypes' as const,
			column: e.name ?? '',
			expected: e.dtype,
			actual: paired[i].dtype
		};
	};
	if (dtypes) {
		const d = dtypeMismatch();
		if (d) return d;
	}
	const a = rowKeys(paired, act.rows);
	const b = rowKeys(exp.columns, exp.rows);
	if (a.every((k, i) => k === b[i])) return null;
	const sa = [...a].sort();
	const sb = [...b].sort();
	const sameSet = sa.every((k, i) => k === sb[i]);
	if (sameSet) return ordered ? { kind: 'order' } : null;
	return dtypeMismatch() ?? { kind: 'rows' };
}

/** True if the reference code sorts its result, so the goal compares rows in order. */
export function sortsResult(code: string): boolean {
	return /\.(sort_values|sort_index|nlargest|nsmallest|value_counts)\(/.test(code);
}
