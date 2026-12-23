// pandas semantics for the engine's subset: dtype rules, elementwise operations with NaN
// propagation, reductions (skipna, numpy's pairwise summation), and sorting. Each rule here is
// cross-checked against pandas in .venv (crosscheck.test.ts).

import { runtime, TeachError } from './errors.ts';
import { toDatetime } from './time.ts';
import type { Dtype, Label, Scalar, Series, Value } from './types.ts';

export const isNumeric = (d: Dtype) => d === 'int64' || d === 'int32' || d === 'float64';
export const isInt = (d: Dtype) => d === 'int64' || d === 'int32';
export const isTime = (d: Dtype) => d === 'datetime64[us]' || d === 'timedelta64[us]';

/** The dtype of a Python literal. */
export function literalDtype(v: Value): Dtype {
	if (typeof v === 'boolean') return 'bool';
	if (typeof v === 'string') return 'str';
	if (v === null) return 'float64';
	return Number.isInteger(v) ? 'int64' : 'float64';
}

export type Operand = Series | Scalar;

export type ArithOp = '+' | '-' | '*' | '/' | '//' | '%' | '**';
export type CompareOp = '==' | '!=' | '<' | '<=' | '>' | '>=';
export type LogicOp = '&' | '|' | '^';
export type ElemOp = ArithOp | CompareOp | LogicOp;

const sameIndex = (a: Label[], b: Label[]) =>
	a.length === b.length && a.every((x, i) => x === b[i]);

/** Python's floor division and modulo (sign of the divisor), as numpy does for floats and ints. */
const pyFloorDiv = (a: number, b: number) => Math.floor(a / b);
function pyMod(a: number, b: number): number {
	if (b === 0) return NaN;
	const m = a % b;
	return m !== 0 && m < 0 !== b < 0 ? m + b : m;
}

/** The Python type of an element of a column with this dtype, as pandas' messages name it. */
const elemName = (d: Dtype) =>
	({
		int64: 'int',
		int32: 'int',
		float64: 'float',
		bool: 'bool',
		str: 'str',
		object: 'object',
		category: 'str',
		'datetime64[us]': 'Timestamp',
		'timedelta64[us]': 'Timedelta'
	})[d];

const DT = 'datetime64[us]';
const TD = 'timedelta64[us]';

/** Datetimes and durations: comparisons of like with like, and the arithmetic that makes sense. */
function timeDtype(op: ElemOp, a: Dtype, b: Dtype): Dtype {
	if (['==', '!=', '<', '<=', '>', '>='].includes(op)) {
		if (a === b) return 'bool';
		throw new TeachError('unsupported', `comparing ${a} with ${b}`);
	}
	if (op === '-' && a === DT && b === DT) return TD;
	if ((op === '-' || op === '+') && a === DT && b === TD) return DT;
	if (op === '+' && a === TD && b === DT) return DT;
	if ((op === '-' || op === '+') && a === TD && b === TD) return TD;
	if (op === '/' && a === TD && b === TD) return 'float64';
	throw new TeachError('unsupported', `'${op}' with ${a} and ${b}`);
}

function resultDtype(op: ElemOp, a: Dtype, b: Dtype, aScalar: boolean, bScalar = false): Dtype {
	if (isTime(a) || isTime(b)) return timeDtype(op, a, b);
	if (op === '==' || op === '!=') return 'bool';
	if (['<', '<=', '>', '>='].includes(op)) {
		if (a === 'category' || b === 'category')
			throw new TeachError('unsupported', `'${op}' with a category (the order of its categories)`);
		const num = (d: Dtype) => isNumeric(d) || d === 'bool';
		if (num(a) !== num(b) || a === 'object' || b === 'object')
			throw runtime(
				'TypeError',
				`'${op}' not supported between instances of '${elemName(a)}' and '${elemName(b)}'`
			);
		return 'bool';
	}
	if (op === '&' || op === '|' || op === '^') {
		if (a === 'bool' && b === 'bool') return 'bool';
		if (a === 'int64' && b === 'int64') return 'int64';
		const name = { '&': 'and_', '|': 'or_', '^': 'xor' }[op];
		const arr = aScalar ? b : a;
		throw runtime(
			'TypeError',
			`Cannot perform '${aScalar ? 'r' + name : name}' with a dtyped [${arr}] array and scalar of type [bool]`
		);
	}
	// Arithmetic
	if (a === 'category' || b === 'category')
		throw new TeachError('unsupported', `'${op}' with a category`);
	if (a === 'str' || b === 'str') {
		if (op === '+' && a === 'str' && b === 'str') return 'str';
		if (op === '+') {
			const other = a === 'str' ? b : a;
			throw runtime('TypeError', `can only concatenate str (not "${elemName(other)}") to str`);
		}
		if (op === '*') throw new TeachError('unsupported', `'${op}' with text`);
		throw runtime(
			'TypeError',
			`unsupported operand type(s) for ${op}: '${elemName(a)}' and '${elemName(b)}'`
		);
	}
	if (a === 'bool' || b === 'bool' || a === 'object' || b === 'object')
		throw new TeachError('unsupported', `'${op}' with True/False values`);
	if (op === '/') return 'float64';
	if (a === 'float64' || b === 'float64') return 'float64';
	// numpy 2: an int32 array with a Python int stays int32; with an int64 array it widens.
	if ((a === 'int32' && (b === 'int32' || bScalar)) || (b === 'int32' && aScalar)) return 'int32';
	return 'int64';
}

/** A date text next to datetimes is read as a datetime (`taken_at > "2041-03-14 06:10"`). */
function coerceTime(o: Operand, other: Operand): Operand {
	if (other.dtype !== DT || o.dtype !== 'str') return o;
	if (o.kind === 'series')
		throw new TeachError('unsupported', 'comparing datetimes with a text column');
	return {
		kind: 'scalar',
		dtype: DT,
		value: o.value === null ? null : toDatetime(o.value as string)
	};
}

function apply(op: ElemOp, x: Value, y: Value, dtype: Dtype): Value {
	if (op === '==' || op === '!=') {
		const eq = x !== null && y !== null && x === y;
		return op === '==' ? eq : !eq;
	}
	if (x === null || y === null) return ['<', '<=', '>', '>='].includes(op) ? false : null;
	switch (op) {
		case '<':
			return x < y;
		case '<=':
			return x <= y;
		case '>':
			return x > y;
		case '>=':
			return x >= y;
		case '&':
			return dtype === 'bool' ? x === true && y === true : Number(x) & Number(y);
		case '|':
			return dtype === 'bool' ? x === true || y === true : Number(x) | Number(y);
		case '^':
			return dtype === 'bool' ? x !== y : Number(x) ^ Number(y);
	}
	if (typeof x === 'string') return x + y;
	const [a, b] = [x as number, y as number];
	let r: number;
	switch (op) {
		case '+':
			r = a + b;
			break;
		case '-':
			r = a - b;
			break;
		case '*':
			r = a * b;
			break;
		case '/':
			r = a / b;
			break;
		case '//':
			r = pyFloorDiv(a, b);
			break;
		case '%':
			r = pyMod(a, b);
			break;
		case '**':
			r = a ** b;
			break;
	}
	return Number.isNaN(r) ? null : r;
}

/**
 * An elementwise operation of two operands (at least one a Series). Series must share their index:
 * pandas would align different indexes, which the engine doesn't model.
 */
export function elementwise(op: ElemOp, leftIn: Operand, rightIn: Operand): Series {
	const left = coerceTime(leftIn, rightIn);
	const right = coerceTime(rightIn, leftIn);
	const ls = left.kind === 'series' ? left : null;
	const rs = right.kind === 'series' ? right : null;
	const base = (ls ?? rs)!;
	if (ls && rs && !sameIndex(ls.index, rs.index))
		throw new TeachError('unsupported', 'Series with different indexes (pandas aligns them)');
	const dtype = resultDtype(op, left.dtype, right.dtype, !ls, !rs);
	if ((op === '//' || op === '%') && isInt(dtype)) {
		const divisors = rs ? rs.values : [(right as Scalar).value];
		if (divisors.includes(0)) throw new TeachError('unsupported', 'integer division by zero');
	}
	if (op === '**' && isInt(dtype)) {
		const exps = rs ? rs.values : [(right as Scalar).value];
		if (exps.some((e) => typeof e === 'number' && e < 0))
			throw runtime('ValueError', 'Integers to negative integer powers are not allowed.');
	}
	const at = (o: Operand, i: number) => (o.kind === 'series' ? o.values[i] : o.value);
	const values = base.values.map((_, i) => apply(op, at(left, i), at(right, i), dtype));
	const name = ls && rs ? (ls.name === rs.name ? ls.name : null) : base.name;
	return {
		kind: 'series',
		name,
		dtype,
		index: base.index,
		indexName: base.indexName,
		...(base.indexDtype && { indexDtype: base.indexDtype }),
		ids: base.ids,
		values
	};
}

export function unaryOp(op: '-' | '+' | '~', s: Series): Series {
	let values: Value[];
	if (op === '~') {
		if (s.dtype === 'bool') values = s.values.map((v) => !v);
		else if (s.dtype === 'int64') values = s.values.map((v) => ~(v as number));
		else
			throw runtime(
				'TypeError',
				`bad operand type for unary ~: '${s.dtype === 'float64' ? 'float' : s.dtype}'`
			);
	} else {
		if (!isNumeric(s.dtype))
			throw runtime('TypeError', `bad operand type for unary ${op}: '${s.dtype}'`);
		// int64 has no -0; float64 keeps it (pandas prints -0.0).
		const neg = (v: Value) =>
			v === null ? null : isInt(s.dtype) ? -(v as number) + 0 : -(v as number);
		values = op === '-' ? s.values.map(neg) : s.values;
	}
	return { ...s, values };
}

// --- reductions ---

/** numpy's pairwise summation for float64 (what pandas' sum and mean use), bit for bit. */
export function pairwiseSum(a: number[], lo = 0, n = a.length): number {
	if (n < 8) {
		let res = -0.0;
		for (let i = lo; i < lo + n; i++) res += a[i];
		return res;
	}
	if (n <= 128) {
		const r = a.slice(lo, lo + 8);
		let i = 8;
		for (; i < n - (n % 8); i += 8) for (let j = 0; j < 8; j++) r[j] += a[lo + i + j];
		let res = r[0] + r[1] + (r[2] + r[3]) + (r[4] + r[5] + (r[6] + r[7]));
		for (; i < n; i++) res += a[lo + i];
		return res;
	}
	let n2 = Math.floor(n / 2);
	n2 -= n2 % 8;
	return pairwiseSum(a, lo, n2) + pairwiseSum(a, lo + n2, n - n2);
}

export type Reduction = 'sum' | 'mean' | 'min' | 'max' | 'count' | 'median';
export const reductions: Reduction[] = ['sum', 'mean', 'min', 'max', 'count', 'median'];

export function reduce(fn: Reduction, s: Series): Scalar {
	const present = s.values.filter((v) => v !== null);
	if (fn === 'count') return { kind: 'scalar', dtype: 'int64', value: present.length };
	if (s.dtype === 'category')
		throw new TeachError('unsupported', `${fn}() of a category (the order of its categories)`);
	if (isTime(s.dtype) && fn !== 'min' && fn !== 'max')
		throw new TeachError('unsupported', `${fn}() of ${s.dtype} values`);
	if (s.dtype === 'str' || s.dtype === 'object') {
		if (fn === 'min' || fn === 'max') {
			if (!present.length) return { kind: 'scalar', dtype: 'float64', value: null };
			const sorted = [...(present as string[])].sort(compareText);
			return { kind: 'scalar', dtype: 'str', value: fn === 'min' ? sorted[0] : sorted.at(-1)! };
		}
		if (fn === 'sum') throw new TeachError('unsupported', 'sum of text');
		throw runtime('TypeError', `Cannot perform reduction '${fn}' with string dtype`);
	}
	const nums = s.values.map((v) => (v === null ? 0 : Number(v)));
	switch (fn) {
		case 'sum': {
			if (s.dtype === 'float64')
				return { kind: 'scalar', dtype: 'float64', value: pairwiseSum(nums) + 0 };
			return { kind: 'scalar', dtype: 'int64', value: nums.reduce((a, b) => a + b, 0) };
		}
		case 'mean': {
			if (!present.length) return { kind: 'scalar', dtype: 'float64', value: null };
			return { kind: 'scalar', dtype: 'float64', value: pairwiseSum(nums) / present.length };
		}
		case 'median': {
			if (!present.length) return { kind: 'scalar', dtype: 'float64', value: null };
			const sorted = (present as number[]).map(Number).sort((a, b) => a - b);
			const m = sorted.length >> 1;
			const value = sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
			return { kind: 'scalar', dtype: 'float64', value };
		}
		case 'min':
		case 'max': {
			if (!present.length) return { kind: 'scalar', dtype: 'float64', value: null };
			const ns = present.map(Number);
			const v = fn === 'min' ? Math.min(...ns) : Math.max(...ns);
			if (s.dtype === 'bool') return { kind: 'scalar', dtype: 'bool', value: v === 1 };
			return { kind: 'scalar', dtype: s.dtype, value: v };
		}
	}
}

// --- sorting ---

/** Code-point order, as Python compares str. */
export function compareText(a: string, b: string): number {
	const x = [...a];
	const y = [...b];
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
		if (d) return d;
	}
	return x.length - y.length;
}

export function compareValues(a: Value, b: Value): number {
	if (typeof a === 'string' && typeof b === 'string') return compareText(a, b);
	return Number(a) - Number(b);
}

/**
 * Positions that sort `keys` (one array per sort key), stable, with NaN placed first or last
 * regardless of direction (as pandas does). Also says whether rows tie on every key: pandas' default
 * quicksort may order ties differently from the engine's stable sort.
 */
export function sortOrder(
	keys: Value[][],
	ascending: boolean[],
	naPosition: 'first' | 'last'
): { order: number[]; ties: boolean } {
	const n = keys[0]?.length ?? 0;
	const order = Array.from({ length: n }, (_, i) => i);
	const cmp = (i: number, j: number) => {
		for (let k = 0; k < keys.length; k++) {
			const a = keys[k][i];
			const b = keys[k][j];
			if (a === null || b === null) {
				if (a === null && b === null) continue;
				return (a === null ? -1 : 1) * (naPosition === 'first' ? 1 : -1);
			}
			const d = compareValues(a, b);
			if (d) return ascending[k] ? d : -d;
		}
		return 0;
	};
	order.sort((i, j) => cmp(i, j) || i - j);
	const ties = order.some((i, p) => p > 0 && cmp(order[p - 1], i) === 0);
	return { order, ties };
}
