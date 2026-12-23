// pandas semantics for the engine's subset: dtype rules, elementwise operations with NaN
// propagation, reductions (skipna, numpy's pairwise summation), and sorting. Each rule here is
// cross-checked against pandas in .venv (crosscheck.test.ts).

import { runtime, TeachError } from './errors.ts';
import type { Dtype, Label, Scalar, Series, Value } from './types.ts';

export const isNumeric = (d: Dtype) => d === 'int64' || d === 'float64';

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
	({ int64: 'int', float64: 'float', bool: 'bool', str: 'str', object: 'object', category: 'str' })[
		d
	];

function resultDtype(op: ElemOp, a: Dtype, b: Dtype, aScalar: boolean): Dtype {
	if (op === '==' || op === '!=') return 'bool';
	if (['<', '<=', '>', '>='].includes(op)) {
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
	return a === 'float64' || b === 'float64' ? 'float64' : 'int64';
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
export function elementwise(op: ElemOp, left: Operand, right: Operand): Series {
	const ls = left.kind === 'series' ? left : null;
	const rs = right.kind === 'series' ? right : null;
	const base = (ls ?? rs)!;
	if (ls && rs && !sameIndex(ls.index, rs.index))
		throw new TeachError('unsupported', 'Series with different indexes (pandas aligns them)');
	const dtype = resultDtype(op, left.dtype, right.dtype, !ls);
	if ((op === '//' || op === '%') && dtype === 'int64') {
		const divisors = rs ? rs.values : [(right as Scalar).value];
		if (divisors.includes(0)) throw new TeachError('unsupported', 'integer division by zero');
	}
	if (op === '**' && dtype === 'int64') {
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
			v === null ? null : s.dtype === 'int64' ? -(v as number) + 0 : -(v as number);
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
