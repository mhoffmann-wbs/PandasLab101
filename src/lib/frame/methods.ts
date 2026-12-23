// pandas methods on one Series (or the columns of a frame) that compute values: the `.str`
// accessor, where/mask, map/apply results, fillna/ffill/bfill, rank, round, astype, to_numeric,
// duplicates. Pure functions; the Runner (run.ts) records the steps. Every rule is cross-checked
// against pandas in .venv (crosscheck.test.ts, corpus.ts).

import { runtime, TeachError } from './errors.ts';
import { pyFloat } from './format.ts';
import { compareValues, isNumeric, literalDtype } from './ops.ts';
import type { Dtype, Series, Value } from './types.ts';

/** The Python type name of a value, as pandas' messages name it. */
export const pyTypeName = (v: Value) =>
	v === null
		? 'float'
		: (
				{
					int64: 'int',
					float64: 'float',
					bool: 'bool',
					str: 'str',
					object: 'object',
					category: 'str',
					int32: 'int',
					'datetime64[us]': 'Timestamp',
					'timedelta64[us]': 'Timedelta'
				} as const
			)[literalDtype(v)];

/**
 * The dtype pandas infers for a list of Python results (map, apply): all ints → int64, numbers
 * with NaN or floats → float64, text with NaN → str, all bools → bool; anything mixed → object.
 * `floats` marks values that are Python floats even when whole (22.0 from a float column).
 */
export function inferDtype(values: Value[], floats: boolean[] = []): Dtype {
	const kinds = new Set<string>();
	let nulls = false;
	values.forEach((v, i) => {
		if (v === null) nulls = true;
		else if (typeof v === 'number') kinds.add(floats[i] || !Number.isInteger(v) ? 'float' : 'int');
		else kinds.add(typeof v);
	});
	if (kinds.size === 0) return 'float64';
	if ([...kinds].every((k) => k === 'int' || k === 'float'))
		return kinds.has('float') || nulls ? 'float64' : 'int64';
	if (kinds.size === 1 && kinds.has('string')) return 'str';
	if (kinds.size === 1 && kinds.has('boolean') && !nulls) return 'bool';
	return 'object';
}

/**
 * The dtype after some values of a column are replaced by `fill` (fillna, where, mask). pandas
 * keeps the dtype when the column can hold the value without loss, else it upcasts (int → float)
 * or falls back to object. No replacement: the dtype stays.
 */
export function fillDtype(dtype: Dtype, fill: Value, replaced: boolean): Dtype {
	if (!replaced) return dtype;
	if (fill === null) return dtype === 'int64' ? 'float64' : dtype === 'bool' ? 'object' : dtype;
	switch (dtype) {
		case 'float64':
			return typeof fill === 'number' ? 'float64' : 'object';
		case 'int64':
			if (typeof fill !== 'number') return 'object';
			return Number.isInteger(fill) ? 'int64' : 'float64';
		case 'str':
			return typeof fill === 'string' ? 'str' : 'object';
		case 'bool':
			return typeof fill === 'boolean' ? 'bool' : 'object';
		default:
			return 'object';
	}
}

/** Replaces the values where `replace` is true by `fill` (a scalar), with pandas' dtype rule. */
export function replaceValues(s: Series, replace: boolean[], fill: Value): Series {
	const dtype = fillDtype(s.dtype, fill, replace.some(Boolean));
	const values = s.values.map((v, i) => (replace[i] ? fill : v));
	return { ...s, dtype, values };
}

// --- .str ---

const strMethods = [
	'lower',
	'upper',
	'title',
	'capitalize',
	'strip',
	'lstrip',
	'rstrip',
	'len',
	'contains',
	'startswith',
	'endswith',
	'replace',
	'slice',
	'get'
] as const;
export type StrMethod = (typeof strMethods)[number];
export const isStrMethod = (name: string): name is StrMethod =>
	(strMethods as readonly string[]).includes(name);

/** Python's str.title(): a letter after a non-letter is upper case, every other letter lower. */
function pyTitle(s: string): string {
	let prevCased = false;
	let out = '';
	for (const ch of s) {
		const cased = ch.toLowerCase() !== ch.toUpperCase();
		out += cased ? (prevCased ? ch.toLowerCase() : ch.toUpperCase()) : ch;
		prevCased = cased;
	}
	return out;
}

function pyStrip(s: string, chars: string | null, left: boolean, right: boolean): string {
	const set = chars === null ? null : new Set([...chars]);
	const strip = (c: string) => (set ? set.has(c) : /\s/.test(c));
	const cs = [...s];
	let a = 0;
	let b = cs.length;
	if (left) while (a < b && strip(cs[a])) a++;
	if (right) while (b > a && strip(cs[b - 1])) b--;
	return cs.slice(a, b).join('');
}

/** A Python regex as a JS RegExp; constructs that differ between the two are not modelled. */
export function pyRegex(pat: string, flags: string): RegExp {
	if (/\(\?P|\(\?[aiLmsux]|\\[AZ]|\(\?#/.test(pat))
		throw new TeachError('unsupported', 'this regular expression');
	try {
		return new RegExp(pat, flags);
	} catch {
		throw runtime('PatternError', `invalid regular expression: ${pat}`);
	}
}

/** Python slice of a string by code points. */
export function pySlice(
	s: string,
	start: number | null,
	stop: number | null,
	step: number | null
): string {
	const cs = [...s];
	const n = cs.length;
	const st = step ?? 1;
	if (st === 0) throw runtime('ValueError', 'slice step cannot be zero');
	const norm = (v: number | null, dflt: number, lo: number, hi: number) => {
		if (v === null) return dflt;
		if (v < 0) v += n;
		return Math.min(Math.max(v, lo), hi);
	};
	const a = norm(start, st > 0 ? 0 : n - 1, st > 0 ? 0 : -1, st > 0 ? n : n - 1);
	const b = norm(stop, st > 0 ? n : -1, st > 0 ? 0 : -1, st > 0 ? n : n - 1);
	let out = '';
	if (st > 0) for (let i = a; i < b; i += st) out += cs[i];
	else for (let i = a; i > b; i += st) out += cs[i];
	return out;
}

export interface StrArgs {
	pat?: string;
	repl?: string;
	chars?: string | null;
	case?: boolean;
	regex?: boolean;
	start?: number | null;
	stop?: number | null;
	step?: number | null;
	i?: number;
}

/** A `.str` method on a str Series. Missing values stay missing (False for the tests). */
export function strOp(name: StrMethod, s: Series, a: StrArgs): Series {
	const vals = s.values as (string | null)[];
	const map = (f: (x: string) => Value, dtype: Dtype, na: Value = null): Series => ({
		...s,
		dtype,
		values: vals.map((x) => (x === null ? na : f(x)))
	});
	switch (name) {
		case 'lower':
			return map((x) => x.toLowerCase(), 'str');
		case 'upper':
			return map((x) => x.toUpperCase(), 'str');
		case 'title':
			return map(pyTitle, 'str');
		case 'capitalize':
			return map((x) => {
				const [first = '', ...rest] = [...x];
				return first.toUpperCase() + rest.join('').toLowerCase();
			}, 'str');
		case 'strip':
		case 'lstrip':
		case 'rstrip':
			return map((x) => pyStrip(x, a.chars ?? null, name !== 'rstrip', name !== 'lstrip'), 'str');
		case 'len': {
			const out = map((x) => [...x].length, 'int64');
			return out.values.includes(null) ? { ...out, dtype: 'float64' } : out;
		}
		case 'contains': {
			const pat = a.pat!;
			if (a.regex !== false) {
				const re = pyRegex(pat, a.case === false ? 'i' : '');
				return map((x) => re.test(x), 'bool', false);
			}
			if (a.case === false)
				return map((x) => x.toLowerCase().includes(pat.toLowerCase()), 'bool', false);
			return map((x) => x.includes(pat), 'bool', false);
		}
		case 'startswith':
			return map((x) => x.startsWith(a.pat!), 'bool', false);
		case 'endswith':
			return map((x) => x.endsWith(a.pat!), 'bool', false);
		case 'replace': {
			const repl = a.repl!;
			if (a.regex) {
				if (/\\/.test(repl)) throw new TeachError('unsupported', 'backreferences in repl');
				const re = pyRegex(a.pat!, a.case === false ? 'gi' : 'g');
				return map((x) => x.replace(re, () => repl), 'str');
			}
			if (a.case === false) throw new TeachError('unsupported', 'case=False without regex=True');
			return map((x) => x.split(a.pat!).join(repl), 'str');
		}
		case 'slice':
			return map((x) => pySlice(x, a.start ?? null, a.stop ?? null, a.step ?? null), 'str');
		case 'get': {
			const i = a.i!;
			return map((x) => {
				const cs = [...x];
				const p = i < 0 ? i + cs.length : i;
				return p >= 0 && p < cs.length ? cs[p] : null;
			}, 'str');
		}
	}
}

// --- numbers ---

/** Round half to even, as numpy's rint. */
function rint(x: number): number {
	const r = Math.round(x);
	return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/** numpy's round(x, decimals): scale, round half to even, scale back (bit for bit). */
export function npRound(x: number, decimals: number): number {
	if (decimals >= 0) {
		const f = 10 ** decimals;
		const y = rint(x * f) / f;
		return Object.is(y, -0) ? -0 : y;
	}
	const f = 10 ** -decimals;
	return rint(x / f) * f;
}

export function roundSeries(s: Series, decimals: number): Series {
	if (!isNumeric(s.dtype)) throw new TeachError('unsupported', `round() on ${s.dtype}`);
	if (s.dtype === 'int64' && decimals >= 0) return s;
	if (s.dtype === 'int64')
		throw new TeachError('unsupported', 'round() of int with negative decimals');
	return {
		...s,
		values: s.values.map((v) => (v === null ? null : npRound(v as number, decimals) + 0))
	};
}

/** Python's float(): optional spaces and sign, digits, a decimal point, an exponent, inf, nan. */
const FLOAT_RE = /^\s*[+-]?(\d+\.?\d*(e[+-]?\d+)?|\.\d+(e[+-]?\d+)?|inf|infinity|nan)\s*$/i;
const INT_RE = /^\s*[+-]?\d+\s*$/;

function parseFloatPy(x: string): number | null {
	if (!FLOAT_RE.test(x)) return null;
	const t = x.trim().toLowerCase().replace(/^\+/, '');
	if (t.endsWith('nan')) return NaN;
	if (t.endsWith('inf') || t.endsWith('infinity')) return t.startsWith('-') ? -Infinity : Infinity;
	return Number(t);
}

/** `pd.to_numeric(s, errors=…)`: text that parses as a number becomes one; int64 if all are whole. */
export function toNumeric(s: Series, errors: 'raise' | 'coerce'): Series {
	if (isNumeric(s.dtype) || s.dtype === 'bool') return s;
	if (s.dtype !== 'str') throw new TeachError('unsupported', `to_numeric() on ${s.dtype}`);
	let allInt = true;
	const values = (s.values as (string | null)[]).map((x, i) => {
		if (x === null) {
			allInt = false;
			return null;
		}
		const n = parseFloatPy(x);
		if (n === null) {
			if (errors === 'raise') {
				if (x.trim() === '') throw new TeachError('unsupported', 'to_numeric() of an empty text');
				throw runtime('ValueError', `Unable to parse string "${x}" at position ${i}`);
			}
			allInt = false;
			return null;
		}
		if (!INT_RE.test(x)) allInt = false;
		return Number.isNaN(n) ? null : n;
	});
	return { ...s, dtype: allInt ? 'int64' : 'float64', values };
}

/** `s.astype(…)` for int / float / str. */
export function astype(s: Series, to: 'int64' | 'float64' | 'str'): Series {
	if (to === s.dtype) return s;
	const vals = s.values;
	if (to === 'str') {
		if (s.dtype === 'object') throw new TeachError('unsupported', 'astype(str) of object');
		const f = (v: Value) =>
			v === null
				? null
				: typeof v === 'boolean'
					? v
						? 'True'
						: 'False'
					: s.dtype === 'float64'
						? pyFloat(v as number)
						: String(v);
		return { ...s, dtype: 'str', values: vals.map(f) };
	}
	if (s.dtype === 'str') {
		if (vals.includes(null)) throw new TeachError('unsupported', 'astype() of text with NaN');
		const values = (vals as string[]).map((x) => {
			if (to === 'int64') {
				if (!INT_RE.test(x))
					throw runtime('ValueError', `invalid literal for int() with base 10: '${x}'`);
				return Number(x.trim());
			}
			const n = parseFloatPy(x);
			if (n === null) throw runtime('ValueError', `could not convert string to float: '${x}'`);
			if (!Number.isFinite(n)) throw new TeachError('unsupported', 'inf / nan as text');
			return n;
		});
		return { ...s, dtype: to, values };
	}
	if (s.dtype === 'object') throw new TeachError('unsupported', 'astype() of object');
	if (to === 'float64')
		return { ...s, dtype: 'float64', values: vals.map((v) => (v === null ? null : Number(v))) };
	// → int64
	if (vals.includes(null))
		throw runtime('IntCastingNaNError', 'Cannot convert non-finite values (NA or inf) to integer.');
	return { ...s, dtype: 'int64', values: vals.map((v) => Math.trunc(Number(v)) + 0) };
}

// --- missing values ---

/** ffill / bfill: a missing value takes the last (next) present one; leading (trailing) gaps stay. */
export function fillDirection(s: Series, dir: 'ffill' | 'bfill'): Series {
	const values = [...s.values];
	const order = values.map((_, i) => (dir === 'ffill' ? i : values.length - 1 - i));
	let last: Value = null;
	for (const i of order) {
		if (values[i] === null) values[i] = last;
		else last = values[i];
	}
	return { ...s, values };
}

// --- duplicates ---

export type Keep = 'first' | 'last' | false;

/**
 * Which rows repeat an earlier one (keep="first"), a later one ("last"), or any other (False).
 * Rows are compared by their keys; NaN equals NaN here. Also returns each row's duplicate set
 * (index into the sets that have more than one row, or -1).
 */
export function duplicates(keys: Value[][], keep: Keep): { dup: boolean[]; set: number[] } {
	const n = keys[0]?.length ?? 0;
	const rowKey = (i: number) => JSON.stringify(keys.map((k) => k[i]));
	const groups = new Map<string, number[]>();
	for (let i = 0; i < n; i++) {
		const k = rowKey(i);
		const g = groups.get(k);
		if (g) g.push(i);
		else groups.set(k, [i]);
	}
	const dup = Array<boolean>(n).fill(false);
	const set = Array<number>(n).fill(-1);
	let s = 0;
	for (const g of groups.values()) {
		if (g.length < 2) continue;
		const kept = keep === 'first' ? g[0] : keep === 'last' ? g.at(-1)! : -1;
		for (const i of g) {
			dup[i] = i !== kept;
			set[i] = s;
		}
		s++;
	}
	return { dup, set };
}

// --- ranking ---

export type RankMethod = 'average' | 'min' | 'max' | 'first' | 'dense';

/** `s.rank(…)`: always float64; ties share a rank by `method`; NaN by `naOption`. */
export function rank(
	values: Value[],
	method: RankMethod,
	ascending: boolean,
	naOption: 'keep' | 'top' | 'bottom',
	pct: boolean
): number[] | Value[] {
	const n = values.length;
	const present = values.flatMap((v, i) => (v === null ? [] : [i]));
	const nulls = values.flatMap((v, i) => (v === null ? [i] : []));
	present.sort((i, j) => {
		const d = compareValues(values[i], values[j]);
		return (ascending ? d : -d) || i - j;
	});
	// NaN rows form one tie group placed first (top) or last (bottom); with keep they get NaN.
	const groups: number[][] = [];
	for (const i of present) {
		const g = groups.at(-1);
		if (g && compareValues(values[g[0]], values[i]) === 0) g.push(i);
		else groups.push([i]);
	}
	if (naOption !== 'keep' && nulls.length) {
		if (naOption === 'top') groups.unshift(nulls);
		else groups.push(nulls);
	}
	const ranks: Value[] = Array(n).fill(null);
	let pos = 0;
	groups.forEach((g, gi) => {
		g.forEach((i, k) => {
			switch (method) {
				case 'average':
					ranks[i] = pos + (g.length + 1) / 2;
					break;
				case 'min':
					ranks[i] = pos + 1;
					break;
				case 'max':
					ranks[i] = pos + g.length;
					break;
				case 'first':
					ranks[i] = pos + k + 1;
					break;
				case 'dense':
					ranks[i] = gi + 1;
					break;
			}
		});
		pos += g.length;
	});
	if (pct) {
		const total = method === 'dense' ? groups.length : naOption === 'keep' ? present.length : n;
		return ranks.map((r) => (r === null ? null : (r as number) / total));
	}
	return ranks;
}

/** pandas' `_round_frac`: round to `precision` digits after the first significant one below 1. */
function roundFrac(x: number, precision: number): number {
	if (!Number.isFinite(x) || x === 0) return x;
	const whole = Math.trunc(x);
	const frac = x - whole;
	const digits = whole === 0 ? -Math.floor(Math.log10(Math.abs(frac))) - 1 + precision : precision;
	const f = 10 ** digits;
	return Math.round(x * f) / f;
}

/**
 * `pd.cut(s, bins=[…], labels=…, right=…)` with explicit edges: each value goes into the bin whose
 * interval holds it, `(a, b]` (or `[a, b)` with right=False); NaN and values outside every bin are
 * NaN. Without labels the result is a category of intervals, printed as pandas prints them: int
 * edges as they are, float edges rounded to 3 digits (more where that would merge two edges).
 * `labels=false` gives the bin numbers (float64 when there is a NaN).
 */
export function cut(
	s: Series,
	bins: number[],
	floatEdges: boolean,
	labels: string[] | false | null,
	right: boolean
): Series {
	if (s.dtype === 'str' || s.dtype === 'object' || s.dtype === 'category')
		throw runtime('TypeError', "'<' not supported between instances of 'int' and 'str'");
	if (!isNumeric(s.dtype)) throw new TeachError('unsupported', `cut() of ${s.dtype}`);
	if (bins.some((b, i) => i > 0 && b <= bins[i - 1]))
		throw runtime('ValueError', 'bins must increase monotonically.');
	const n = bins.length - 1;
	if (labels && labels.length !== n)
		throw runtime('ValueError', 'Bin labels must be one fewer than the number of bin edges');
	if (labels && new Set(labels).size !== labels.length)
		throw runtime(
			'ValueError',
			'labels must be unique if ordered=True; pass ordered=False for duplicate labels'
		);
	const codes = (s.values as (number | null)[]).map((x) => {
		if (x === null) return null;
		for (let i = 0; i < n; i++)
			if (right ? bins[i] < x && x <= bins[i + 1] : bins[i] <= x && x < bins[i + 1]) return i;
		return null;
	});
	if (labels === false)
		return {
			...s,
			dtype: codes.includes(null) ? 'float64' : 'int64',
			values: codes
		};
	let names: string[];
	if (labels) names = labels;
	else {
		let edge = (b: number) => String(b);
		if (floatEdges) {
			let p = 3;
			while (p < 20 && new Set(bins.map((b) => roundFrac(b, p))).size < bins.length) p++;
			edge = (b) => pyFloat(roundFrac(b, p));
		}
		names = Array.from({ length: n }, (_, i) =>
			right
				? `(${edge(bins[i])}, ${edge(bins[i + 1])}]`
				: `[${edge(bins[i])}, ${edge(bins[i + 1])})`
		);
	}
	return { ...s, dtype: 'category', values: codes.map((c) => (c === null ? null : names[c])) };
}
