// Evaluates a pandas expression on the Selene tables and records one step per operation, for the
// visuals. Rows keep a stable `id` (their position in the source table) through every step, so the
// UI can animate filtering and sorting.
//
// Which operations become steps: everything except reading a table and selecting a column inside
// an operand. On the "spine" of the expression (the chain `readings[…].sort_values(…).head(3)`)
// those get steps too, so a chain starts with its table. Inside a mask such as
// `readings["temp_c"] > 22`, the comparison is the step, not the column access.

import { rawFiles } from '#lib/data/raw.ts';
import { selene } from '#lib/data/selene.ts';
import type { TableDef } from '#lib/data/types.ts';
import { runtime, TeachError } from './errors.ts';
import {
	aggFuncs,
	aggregate,
	isAggFunc,
	makeGrouping,
	transformColumn,
	type AggFunc,
	type Grouping
} from './groupby.ts';
import { frameFromCsv, frameFromTable } from './load.ts';
import { commonDtype, concat, merge, type How, type MergeSpec, type Validate } from './merge.ts';
import { crosstab, melt, pivot, pivotTable, stack, unstack } from './reshape.ts';
import {
	astype,
	cut,
	duplicates,
	fillDirection,
	inferDtype,
	isStrMethod,
	rank,
	replaceValues,
	roundSeries,
	strOp,
	toNumeric,
	type Keep,
	type RankMethod,
	type StrArgs
} from './methods.ts';
import {
	compareValues,
	elementwise,
	isInt,
	isNumeric,
	isTime,
	literalDtype,
	reduce,
	reductions,
	sortOrder,
	unaryOp,
	type ElemOp,
	type Operand,
	type Reduction
} from './ops.ts';
import { parse, type Expr, type Slice } from './parser.ts';
import {
	centerOfMass,
	coarser,
	dayName,
	dtField,
	ewmMean,
	ewmWeights,
	fixedBounds,
	floorTo,
	formatDatetime,
	parseFreq,
	parseIso,
	parseTimedelta,
	resampleBins,
	resolutionOf,
	roll,
	rollFuncs,
	timeBounds,
	toDatetime,
	type Bounds,
	type DtField,
	type Ewm,
	type RollFunc
} from './time.ts';
import type {
	Column,
	Dtype,
	Frame,
	Label,
	Level,
	PdValue,
	Scalar,
	Series,
	Span,
	Value
} from './types.ts';

// --- steps ---

export type StepKind =
	| 'source'
	| 'columns'
	| 'compute'
	| 'filter'
	| 'loc'
	| 'iloc'
	| 'head'
	| 'tail'
	| 'sort'
	| 'assign'
	| 'reduce'
	| 'count'
	| 'dropna'
	| 'fill'
	| 'dedupe'
	| 'rename'
	| 'drop'
	| 'nlargest'
	| 'reset_index'
	| 'group'
	| 'aggregate'
	| 'transform'
	| 'groupfilter'
	| 'apply'
	| 'match'
	| 'merge'
	| 'concat'
	| 'set_index'
	| 'reshape'
	| 'window';

/**
 * used: read by the step; new: computed (or renamed) by it; key: a sort key (with its direction);
 * dropped: removed by the step; group: a groupby key.
 */
export interface ViewColumn {
	name: string;
	dtype: Dtype;
	role?: 'used' | 'new' | 'key' | 'dropped' | 'group' | 'join';
	ascending?: boolean;
}

export interface ViewRow {
	id: number;
	label: Label;
	cells: Value[];
	/** filter / loc / iloc / head / tail: whether the row is passed on. */
	state?: 'kept' | 'dropped';
	/** filter: the mask's value for the row. */
	verdict?: boolean;
	/**
	 * count: which result row (distinct value) the row is counted in. dedupe: its duplicate set.
	 * group / aggregate / transform / groupfilter: its group (the result row it ends up in).
	 */
	group?: number;
	/** fill: the cells (column positions) the step changed. */
	changed?: number[];
}

export interface View {
	columns: ViewColumn[];
	rows: ViewRow[];
	/** The index's name, shown in its header (e.g. after value_counts). */
	indexName?: string | null;
	/** A MultiIndex: one name per level (the row labels are tuples). */
	levels?: (string | null)[];
	/** The name of the column index (after pivot / unstack), shown above the index header. */
	columnsName?: string | null;
	/** The index's dtype where labels need it to print (a DatetimeIndex). */
	indexDtype?: Dtype;
	/** A MultiIndex: the dtype of each level. */
	levelDtypes?: Dtype[];
}

export interface Step {
	kind: StepKind;
	/** The code of the operation, for highlighting. */
	span: Span;
	/** Short text for the step's chip, taken from the code (e.g. `.head(3)`, `> 22`). */
	label: string;
	/** The table as this step explains it. */
	view: View;
	/** What the step passes on. */
	out: PdValue;
	/** sort: rows tie on every key (pandas' default sort may order them differently). */
	ties?: boolean;
	/** match / merge: rows of each table, rows without a partner, rows of the result. */
	merge?: { left: number; right: number; leftOnly: number; rightOnly: number; rows: number };
	/** sort: the keys in order. */
	keys?: { name: string; ascending: boolean }[];
	/** reduce: which reduction. compute: the operator or method. count: `count` or `proportion`. */
	op?: string;
	/** source: the table name. columns: the names selected. rename / drop / assign: the columns. */
	names?: string[];
	/** group (resample): the number of time bins, empty ones included. */
	bins?: number;
	/** apply: for each row of the result, the group it came from. */
	outGroups?: number[];
	/** window: each row's window, [start, end) positions in the table. */
	windows?: Bounds;
	/** window (ewm): alpha, and per row the weight of every row in its mean (each sums to 1). */
	ewm?: { alpha: number; weights: number[][] };
}

export interface FrameRun {
	code: string;
	steps: Step[];
	result: PdValue;
	/** The result's rows are sorted with ties (see Step.ties). */
	ties: boolean;
}

// --- values the evaluator passes around ---

type Val =
	| PdValue
	| { kind: 'list'; items: Value[] }
	| { kind: 'lambda'; params: string[]; body: Expr; env: Env }
	| { kind: 'dict'; entries: [Scalar, Scalar][] }
	| { kind: 'indexer'; which: 'loc' | 'iloc'; target: Frame | Series }
	| { kind: 'accessor'; which: 'str' | 'dt'; target: Series }
	| { kind: 'method'; name: string; target: Frame | Series }
	| { kind: 'tuple'; items: Value[] }
	| GroupBy
	| { kind: 'gmethod'; name: string; target: GroupBy }
	| { kind: 'module'; name: 'pd' }
	| {
			kind: 'function';
			name:
				| 'to_numeric'
				| 'cut'
				| 'len'
				| 'merge'
				| 'concat'
				| 'crosstab'
				| 'to_datetime'
				| 'Timestamp'
				| 'Timedelta'
				| 'read_csv';
	  }
	| Rolling
	| { kind: 'rmethod'; name: string; target: Rolling }
	| { kind: 'type'; name: 'int' | 'float' | 'str' };

/** `df.groupby(…)`, optionally with columns selected (`…["kg"]`): nothing is computed yet. */
interface GroupBy {
	kind: 'groupby';
	frame: Frame;
	g: Grouping;
	/** One column: a SeriesGroupBy. A list: a DataFrameGroupBy of those. null: every other column. */
	selection: string | string[] | null;
	asIndex: boolean;
	/** `group_keys=False`: apply doesn't put the group keys in front of the rows' labels. */
	noGroupKeys?: boolean;
	/** `resample(rule)`: the groups are time bins (empty ones too). */
	resample?: string;
}

/** `s.rolling(3)` / `s.rolling("3h")`: the windows of each row; nothing is computed yet. */
interface Rolling {
	kind: 'rolling';
	target: Series;
	bounds: Bounds;
	minp: number;
	/** `s.ewm(…)`: an exponentially weighted window over every row so far. */
	ewm?: Ewm;
	/** The code of `.rolling(…)`, for the step's label. */
	label: string;
	span: Span;
}

type Env = Map<string, Val>;

const groupTypeName = (gb: GroupBy) =>
	gb.resample
		? typeof gb.selection === 'string'
			? 'SeriesResampler'
			: 'DatetimeIndexResampler'
		: typeof gb.selection === 'string'
			? 'SeriesGroupBy'
			: 'DataFrameGroupBy';

const typeName = (v: Val) =>
	v.kind === 'frame'
		? 'DataFrame'
		: v.kind === 'series'
			? 'Series'
			: v.kind === 'groupby'
				? groupTypeName(v)
				: v.kind === 'rolling'
					? v.ewm
						? 'ExponentialMovingWindow'
						: v.label.startsWith('.expanding')
							? 'Expanding'
							: 'Rolling'
					: v.kind;

const series = (
	name: string | null,
	dtype: Dtype,
	index: Label[],
	ids: number[],
	values: Value[]
): Series => ({ kind: 'series', name, dtype, index, ids, values });

const scalarOf = (value: Value): Scalar => ({ kind: 'scalar', dtype: literalDtype(value), value });

export function frameView(f: Frame): View {
	return {
		indexName: f.indexName,
		...(f.indexDtype && { indexDtype: f.indexDtype }),
		...(f.levels && { levelDtypes: f.levels.map((l) => l.dtype) }),
		...(f.levels && { levels: f.levels.map((l) => l.name) }),
		...(f.columnsName && { columnsName: f.columnsName }),
		columns: f.columns.map((c) => ({ name: c.name, dtype: c.dtype })),
		rows: f.index.map((label, i) => ({
			id: f.ids[i],
			label,
			cells: f.columns.map((c) => c.values[i])
		}))
	};
}

export function seriesView(s: Series, name?: string): View {
	return {
		indexName: s.indexName,
		...(s.indexDtype && { indexDtype: s.indexDtype }),
		...(s.levels && { levelDtypes: s.levels.map((l) => l.dtype) }),
		...(s.levels && { levels: s.levels.map((l) => l.name) }),
		columns: [{ name: name ?? s.name ?? '', dtype: s.dtype }],
		rows: s.index.map((label, i) => ({ id: s.ids[i], label, cells: [s.values[i]] }))
	};
}

/** The view of any value (a scalar has no table). */
export function valueView(v: PdValue): View | null {
	if (v.kind === 'frame') return frameView(v);
	if (v.kind === 'series') return seriesView(v);
	return null;
}

// --- frame helpers ---

function takeRows<T extends Frame | Series>(v: T, positions: number[]): T {
	const index = positions.map((p) => v.index[p]);
	const ids = positions.map((p) => v.ids[p]);
	if (v.kind === 'series')
		return { ...v, index, ids, values: positions.map((p) => v.values[p]) } as T;
	return {
		...v,
		index,
		ids,
		columns: (v as Frame).columns.map((c) => ({ ...c, values: positions.map((p) => c.values[p]) }))
	} as T;
}

type Lambda = Val & { kind: 'lambda' };
/** agg's argument: a value, or a list, dict or tuple whose items may be lambdas. */
type FuncSpec =
	| Exclude<Val, { kind: 'list' | 'tuple' | 'dict' }>
	| { kind: 'list' | 'tuple'; items: (Value | Lambda)[] }
	| { kind: 'dict'; entries: [Scalar, Value | Lambda][] };
/** A function in groupby's agg: a name pandas knows, or a lambda. */
type GroupFunc = AggFunc | Lambda;

/** A lambda that pandas calls with one argument (a group): any other arity is a TypeError. */
function oneArg(f: Lambda): Lambda {
	if (f.params.length === 0)
		throw runtime('TypeError', '<lambda>() takes 0 positional arguments but 1 was given');
	if (f.params.length > 1)
		throw runtime(
			'TypeError',
			`<lambda>() missing ${f.params.length - 1} required positional argument${f.params.length > 2 ? 's' : ''}: ${f.params
				.slice(1)
				.map((p) => `'${p}'`)
				.join(' and ')}`
		);
	return f;
}

/**
 * The dtype of the values a Python function returned once per group: datetimes and timedeltas
 * stay what they are; everything else is inferred as pandas infers a list of Python objects.
 */
function resultsDtype(rs: Scalar[]): Dtype {
	const set = new Set(rs.filter((r) => r.value !== null).map((r) => r.dtype));
	const only = set.size === 1 ? [...set][0] : null;
	if (only === 'datetime64[us]' || only === 'timedelta64[us]') return only;
	if (set.has('datetime64[us]') || set.has('timedelta64[us]') || set.has('category'))
		throw new TeachError('unsupported', 'results of mixed time types');
	return inferDtype(
		rs.map((r) => r.value),
		rs.map((r) => r.dtype === 'float64')
	);
}

/** numpy's dtype for stacked arrays of numbers and bools. */
const stackDtype = (a: Dtype, b: Dtype): Dtype =>
	a === b ? a : a === 'float64' || b === 'float64' ? 'float64' : 'int64';
const castTo = (v: Value, dtype: Dtype): Value =>
	typeof v === 'boolean' && dtype !== 'bool' ? Number(v) : v;

function getColumn(f: Frame, name: Label): Column {
	const c = f.columns.find((x) => x.name === name);
	if (!c) throw runtime('KeyError', pyRepr(name));
	return c;
}

const columnSeries = (f: Frame, c: Column): Series => ({
	...series(c.name, c.dtype, f.index, f.ids, c.values),
	indexName: f.indexName,
	...(f.indexDtype && { indexDtype: f.indexDtype }),
	...(f.levels && { levels: f.levels })
});

function selectColumns(f: Frame, names: Label[]): Frame {
	const missing = names.filter((n) => !f.columns.some((c) => c.name === n));
	if (missing.length === names.length && names.length)
		throw runtime(
			'KeyError',
			`"None of [Index([${names.map(pyRepr).join(', ')}], dtype='${typeof names[0] === 'string' ? 'str' : 'int64'}')] are in the [columns]"`
		);
	if (missing.length)
		throw runtime('KeyError', `"[${missing.map(pyRepr).join(', ')}] not in index"`);
	return { ...f, columns: names.map((n) => getColumn(f, n)) };
}

/** A row of a frame as a Series (`df.loc[label]`): its dtype is the columns' common type. */
function rowSeries(f: Frame, pos: number): Series {
	const dtypes = new Set(f.columns.map((c) => c.dtype));
	let dtype: Dtype = 'object';
	if (dtypes.size === 1) dtype = [...dtypes][0];
	else if ([...dtypes].every((d) => d === 'int64' || d === 'float64')) dtype = 'float64';
	const label = f.index[pos];
	return series(
		f.indexDtype === 'datetime64[us]' && typeof label === 'number'
			? formatDatetime(label)
			: (label as string | null),
		dtype,
		f.columns.map((c) => c.name),
		f.columns.map((_, j) => j),
		f.columns.map((c) => c.values[pos])
	);
}

export function pyRepr(v: Value | Label): string {
	if (Array.isArray(v)) return `(${v.map(pyRepr).join(', ')})`;
	if (typeof v === 'string') return `'${v.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
	if (v === null) return 'None';
	if (typeof v === 'boolean') return v ? 'True' : 'False';
	return String(v);
}

// --- the evaluator ---

class Runner {
	steps: Step[] = [];
	/** Inside `df.query("…")`: the frame whose columns the names refer to. */
	private queryFrame: Frame | null = null;
	constructor(
		private code: string,
		private tables: Map<string, Frame>
	) {}

	text(span: Span): string {
		let t = this.code.slice(span.start, span.end).replace(/\s+/g, ' ').trim();
		// The span of the last call in `(chain…)` includes the chain's closing paren: drop it.
		const count = (c: string) => t.split(c).length - 1;
		while (t.endsWith(')') && count(')') > count('(')) t = t.slice(0, -1).trimEnd();
		return t;
	}

	/** Inside a lambda called once per value (map/apply): no steps. */
	private silent = 0;
	private step(s: Step) {
		if (!this.silent) this.steps.push(s);
	}

	eval(e: Expr, env: Env, spine: boolean): Val {
		switch (e.type) {
			case 'num':
				return { kind: 'scalar', dtype: e.float ? 'float64' : 'int64', value: e.value };
			case 'str':
				return scalarOf(e.value);
			case 'const':
				return scalarOf(e.value);
			case 'list':
				return {
					kind: 'list',
					items: e.items.map((x) => this.literal(this.eval(x, env, false), x))
				};
			case 'dict':
				return {
					kind: 'dict',
					entries: e.entries.map(({ key, value }) => {
						const k = this.eval(key, env, false);
						const v = this.eval(value, env, false);
						if (k.kind !== 'scalar' || v.kind !== 'scalar')
							throw new TeachError('unsupported', 'a dict of other than single values');
						return [k, v] as [Scalar, Scalar];
					})
				};
			case 'tuple':
				return {
					kind: 'tuple',
					items: e.items.map((x) => {
						const v = this.eval(x, env, false);
						if (v.kind !== 'scalar')
							throw new TeachError('unsupported', 'a tuple of other than values');
						return v.value;
					})
				};
			case 'name':
				return this.name(e, env, spine);
			case 'lambda':
				return { kind: 'lambda', params: e.params, body: e.body, env };
			case 'attr':
				return this.attr(e, env, spine);
			case 'call':
				return this.call(e, env, spine);
			case 'subscript':
				return this.subscript(e, env, spine);
			case 'binop': {
				const l = this.operand(e.left, env);
				const r = this.operand(e.right, env);
				return this.compute(e, e.op, l, r);
			}
			case 'unary': {
				const v = this.eval(e.operand, env, false);
				if (e.op === 'not' && this.queryFrame && v.kind === 'series')
					return this.unaryStep(e, '~', v);
				if (e.op === 'not') {
					if (v.kind === 'series' || v.kind === 'frame') throw ambiguous(v.kind);
					if (v.kind !== 'scalar') throw new TeachError('unsupported', `not with a ${v.kind}`);
					return scalarOf(!truthy(v.value));
				}
				if (v.kind === 'scalar') {
					if (typeof v.value !== 'number')
						throw runtime('TypeError', `bad operand type for unary ${e.op}: '${typeName(v)}'`);
					return scalarOf(e.op === '-' ? -v.value : e.op === '~' ? ~v.value : v.value);
				}
				if (v.kind !== 'series')
					throw new TeachError('unsupported', `unary ${e.op} on a ${typeName(v)}`);
				return this.unaryStep(e, e.op, v);
			}
			case 'compare': {
				if (this.queryFrame) return this.queryCompare(e, env);
				// Python chains a < b < c as (a < b) and (b < c).
				let left = this.operand(e.left, env);
				let leftExpr = e.left;
				let result: Val | null = null;
				for (const [i, { op, right }] of e.ops.entries()) {
					if (op === 'in' || op === 'not in' || op === 'is' || op === 'is not')
						throw new TeachError('unsupported', `the '${op}' operator`);
					const r = this.operand(right, env);
					const span = { start: leftExpr.span.start, end: right.span.end };
					const part = this.compute({ span, left: leftExpr, right }, op, left, r);
					if (result && result.kind !== 'scalar') throw ambiguous(result.kind);
					if (i > 0 && result?.kind === 'scalar' && !truthy(result.value)) return result;
					result = part;
					if (i < e.ops.length - 1 && part.kind === 'series') throw ambiguous('series');
					left = r;
					leftExpr = right;
				}
				return result!;
			}
			case 'boolop': {
				if (this.queryFrame) return this.queryBoolop(e, env);
				let last: Val | null = null;
				for (const x of e.values) {
					const v = this.eval(x, env, false);
					if (v.kind === 'series' || v.kind === 'frame') throw ambiguous(v.kind);
					if (v.kind !== 'scalar') throw new TeachError('unsupported', `${e.op} with a ${v.kind}`);
					last = v;
					if (e.op === 'and' ? !truthy(v.value) : truthy(v.value)) return v;
				}
				return last!;
			}
		}
	}

	private unaryStep(e: Expr & { type: 'unary' }, op: '-' | '+' | '~', v: Series): Series {
		const out = unaryOp(op, v);
		out.name = v.name;
		this.step({
			kind: 'compute',
			span: e.span,
			label: e.op,
			op,
			view: this.operandView([[v, e.operand]], out, e),
			out
		});
		return out;
	}

	/**
	 * A comparison inside query(): a chain `20 < temp_c < 22` is combined with `&` (pandas' python
	 * engine), and `in` / `not in`, or `==` / `!=` with a list, mean `isin`.
	 */
	private queryCompare(e: Expr & { type: 'compare' }, env: Env): Series | Scalar {
		let acc: Series | Scalar | null = null;
		let left = e.left;
		for (const { op, right } of e.ops) {
			const span = { start: left.span.start, end: right.span.end };
			let part: Series | Scalar;
			if (op === 'is' || op === 'is not')
				throw new TeachError('unsupported', `the '${op}' operator`);
			if (
				op === 'in' ||
				op === 'not in' ||
				(right.type === 'list' && (op === '==' || op === '!='))
			) {
				const l = this.operand(left, env);
				const list = this.eval(right, env, false);
				if (l.kind !== 'series' || list.kind !== 'list')
					throw new TeachError('unsupported', `'${op}' other than a column and a list`);
				const values = list.items;
				const isin = l.values.map((v) => v !== null && values.some((x) => x === v));
				const negate = op === 'not in' || op === '!=';
				const out: Series = { ...l, dtype: 'bool', values: isin.map((x) => x !== negate) };
				const cmp = { span, left, right };
				this.step({
					kind: 'compute',
					span,
					label: `${op} ${this.text(right.span)}`,
					op: negate ? 'notin' : 'isin',
					view: this.operandView([[l, left]], out, cmp),
					out
				});
				part = out;
			} else {
				part = this.compute(
					{ span, left, right },
					op,
					this.operand(left, env),
					this.operand(right, env)
				);
			}
			if (acc) {
				const whole = { start: e.left.span.start, end: right.span.end };
				acc = this.combine(
					'&',
					acc,
					part,
					{ start: e.left.span.start, end: left.span.end },
					span,
					whole
				);
			} else acc = part;
			left = right;
		}
		return acc!;
	}

	/** `and` / `or` (also written `&` / `|`) inside query(): elementwise on boolean Series. */
	private queryBoolop(e: Expr & { type: 'boolop' }, env: Env): Series | Scalar {
		const op = e.op === 'and' ? '&' : '|';
		let acc = this.operand(e.values[0], env);
		e.values.slice(1).forEach((x, i) => {
			const v = this.operand(x, env);
			const accSpan = { start: e.span.start, end: e.values[i].span.end };
			acc = this.combine(op, acc, v, accSpan, x.span, { start: e.span.start, end: x.span.end });
		});
		return acc;
	}

	/** `l op r` for two already computed operands, recorded as a compute step. */
	private combine(
		op: '&' | '|',
		l: Series | Scalar,
		r: Series | Scalar,
		lSpan: Span,
		rSpan: Span,
		span: Span
	): Series | Scalar {
		const fake = (sp: Span): Expr => ({ type: 'name', name: '', span: sp });
		const left = fake(lSpan);
		const right = fake(rSpan);
		if (l.kind === 'scalar' && r.kind === 'scalar') return scalarOp(op, l, r);
		const out = elementwise(op, l, r);
		const operands: [Operand, Expr][] = [
			[l, left],
			[r, right]
		];
		this.step({
			kind: 'compute',
			span,
			label: e2label(this.code, lSpan, rSpan),
			op,
			view: this.operandView(operands, out, { span }),
			out
		});
		return out;
	}

	private literal(v: Val, e: Expr): Value {
		if (v.kind !== 'scalar')
			throw new TeachError('unsupported', `a list of ${typeName(v)}s (${this.text(e.span)})`);
		return v.value;
	}

	private operand(e: Expr, env: Env): Operand {
		const v = this.eval(e, env, false);
		if (v.kind === 'series' || v.kind === 'scalar') return v;
		if (v.kind === 'frame') throw new TeachError('unsupported', 'operators on a whole DataFrame');
		throw new TeachError('unsupported', `an operator with a ${v.kind}`);
	}

	/** An elementwise operation, recorded as a compute step (or plain Python on two scalars). */
	private compute(
		e: { span: Span; left: Expr; right: Expr },
		op: ElemOp,
		l: Operand,
		r: Operand
	): Series | Scalar {
		if (l.kind === 'scalar' && r.kind === 'scalar') return scalarOp(op, l, r);
		const out = elementwise(op, l, r);
		const operands: [Operand, Expr][] = [
			[l, e.left],
			[r, e.right]
		];
		this.step({
			kind: 'compute',
			span: e.span,
			label: this.operatorLabel(op, l, r, e),
			op,
			view: this.operandView(operands, out, e),
			out
		});
		return out;
	}

	private operatorLabel(op: string, l: Operand, r: Operand, e: { left: Expr; right: Expr }) {
		if (r.kind === 'scalar') return `${op} ${this.text(e.right.span)}`;
		if (l.kind === 'scalar') return `${this.text(e.left.span)} ${op}`;
		return op;
	}

	/** Operand series side by side with the result (named by their code). */
	private operandView(operands: [Operand, Expr][], out: Series, e: { span: Span }): View {
		const cols = operands.filter((o): o is [Series, Expr] => o[0].kind === 'series');
		return {
			...(out.indexDtype && { indexDtype: out.indexDtype }),
			columns: [
				...cols.map(([s, x]) => ({
					name: this.text(x.span),
					dtype: s.dtype,
					role: 'used' as const
				})),
				{ name: this.text(e.span), dtype: out.dtype, role: 'new' as const }
			],
			rows: out.index.map((label, i) => ({
				id: out.ids[i],
				label,
				cells: [...cols.map(([s]) => s.values[i]), out.values[i]]
			}))
		};
	}

	private name(e: Expr & { type: 'name' }, env: Env, spine: boolean): Val {
		const bound = env.get(e.name);
		if (bound) return bound;
		if (this.queryFrame) {
			const c = this.queryFrame.columns.find((x) => x.name === e.name);
			if (c) return columnSeries(this.queryFrame, c);
			if (e.name === 'index') throw new TeachError('unsupported', '`index` in query()');
			throw runtime('UndefinedVariableError', `name '${e.name}' is not defined`);
		}
		const f = this.tables.get(e.name);
		if (!f) {
			if (e.name === 'pd') return { kind: 'module', name: 'pd' };
			if (e.name === 'np') throw new TeachError('unsupported', 'np.… functions');
			if (e.name === 'int' || e.name === 'float' || e.name === 'str')
				return { kind: 'type', name: e.name };
			if (e.name === 'len') return { kind: 'function', name: 'len' };
			throw runtime('NameError', `name '${e.name}' is not defined`);
		}
		if (spine)
			this.step({
				kind: 'source',
				span: e.span,
				label: e.name,
				names: [e.name],
				view: frameView(f),
				out: f
			});
		return f;
	}

	private attr(e: Expr & { type: 'attr' }, env: Env, spine: boolean): Val {
		const obj = this.eval(e.object, env, spine);
		if (obj.kind === 'module') {
			if (
				e.name === 'to_numeric' ||
				e.name === 'cut' ||
				e.name === 'merge' ||
				e.name === 'concat' ||
				e.name === 'crosstab' ||
				e.name === 'to_datetime' ||
				e.name === 'Timestamp' ||
				e.name === 'Timedelta' ||
				e.name === 'read_csv'
			)
				return { kind: 'function', name: e.name };
			throw new TeachError('unsupported', `pd.${e.name}`);
		}
		if (obj.kind === 'accessor' && obj.which === 'dt') return this.dtAttr(e, obj.target);
		if (obj.kind === 'accessor') {
			if (isStrMethod(e.name)) return { kind: 'method', name: `str.${e.name}`, target: obj.target };
			throw new TeachError('unsupported', `.str.${e.name}`);
		}
		if (obj.kind === 'rolling' && obj.ewm) {
			if (e.name === 'mean') return { kind: 'rmethod', name: e.name, target: obj };
			if (['sum', 'std', 'var', 'corr', 'cov', 'online', 'agg', 'aggregate'].includes(e.name))
				throw new TeachError('unsupported', `.ewm(…).${e.name}`);
			throw runtime(
				'AttributeError',
				`'ExponentialMovingWindow' object has no attribute '${e.name}'`
			);
		}
		if (obj.kind === 'rolling') {
			if ((rollFuncs as string[]).includes(e.name))
				return { kind: 'rmethod', name: e.name, target: obj };
			throw new TeachError('unsupported', `.rolling(…).${e.name}`);
		}
		if (obj.kind === 'groupby') {
			if (obj.resample && !RESAMPLE_METHODS.includes(e.name)) {
				if (GROUP_METHODS.includes(e.name) || GROUP_KNOWN.includes(e.name))
					throw new TeachError('unsupported', `.${e.name}() after resample`);
			} else if (GROUP_METHODS.includes(e.name))
				return { kind: 'gmethod', name: e.name, target: obj };
			if (obj.selection === null && obj.frame.columns.some((c) => c.name === e.name))
				return this.groupSelect(
					obj,
					e.name,
					{ start: e.nameSpan.start - 1, end: e.span.end },
					spine
				);
			if (GROUP_KNOWN.includes(e.name))
				throw new TeachError('unsupported', `.${e.name}() on a ${groupTypeName(obj)}`);
			throw runtime(
				'AttributeError',
				`'${groupTypeName(obj)}' object has no attribute '${e.name}'`
			);
		}
		if (obj.kind === 'series' && e.name === 'str') {
			if (obj.dtype !== 'str')
				throw runtime(
					'AttributeError',
					obj.dtype === 'object'
						? 'Can only use .str accessor with string values!'
						: `Can only use .str accessor with string values, not ${obj.dtype === 'int64' ? 'integer' : obj.dtype === 'float64' ? 'floating' : 'boolean'}`
				);
			return { kind: 'accessor', which: 'str', target: obj };
		}
		if (obj.kind === 'series' && e.name === 'dt') {
			if (!isTime(obj.dtype))
				throw runtime('AttributeError', 'Can only use .dt accessor with datetimelike values');
			return { kind: 'accessor', which: 'dt', target: obj };
		}
		if (obj.kind !== 'frame' && obj.kind !== 'series')
			throw new TeachError('unsupported', `.${e.name} on a ${typeName(obj)}`);
		if (e.name === 'loc' || e.name === 'iloc')
			return { kind: 'indexer', which: e.name, target: obj };
		if (METHODS[obj.kind].includes(e.name)) return { kind: 'method', name: e.name, target: obj };
		if (obj.kind === 'frame') {
			const c = obj.columns.find((x) => x.name === e.name);
			if (c) {
				const out = columnSeries(obj, c);
				if (spine) this.columnsStep(e.span, `.${e.name}`, obj, [c.name], out);
				return out;
			}
		}
		if (KNOWN_ATTRS.includes(e.name)) throw new TeachError('unsupported', `.${e.name}`);
		throw runtime('AttributeError', `'${typeName(obj)}' object has no attribute '${e.name}'`);
	}

	private columnsStep(span: Span, label: string, f: Frame, names: string[], out: PdValue) {
		const v = frameView(f);
		for (const c of v.columns) if (names.includes(c.name)) c.role = 'used';
		this.step({ kind: 'columns', span, label, names, view: v, out });
	}

	private subscript(e: Expr & { type: 'subscript' }, env: Env, spine: boolean): Val {
		const obj = this.eval(e.object, env, spine);
		const span = { start: e.object.span.end, end: e.span.end };
		const label = this.text(span);
		if (obj.kind === 'indexer') return this.indexer(e, obj, env, label);
		if (obj.kind === 'accessor' && obj.which === 'dt')
			throw new TeachError('unsupported', '.dt[…]');
		if (obj.kind === 'accessor') return this.strSubscript(e, obj.target, env);
		if (obj.kind === 'groupby') {
			const key =
				e.keys.length === 1 && e.keys[0].type !== 'slice' ? this.eval(e.keys[0], env, false) : null;
			if (obj.selection !== null || !key || (key.kind !== 'scalar' && key.kind !== 'list'))
				throw new TeachError('unsupported', `this […] on a ${groupTypeName(obj)}`);
			const names = key.kind === 'scalar' ? key.value : key.items;
			return this.groupSelect(obj, names as string | string[], span, spine);
		}
		if (obj.kind !== 'frame' && obj.kind !== 'series')
			throw new TeachError('unsupported', `[…] on a ${typeName(obj)}`);
		if (e.keys.length !== 1) throw new TeachError('unsupported', '[a, b] outside .loc/.iloc');
		const keyExpr = e.keys[0];
		if (keyExpr.type === 'slice') {
			throw new TeachError('unsupported', 'slices in [] (use .iloc or .loc)');
		}
		const key = this.eval(keyExpr, env, false);
		if (key.kind === 'series' && key.dtype === 'bool') return this.filter(span, label, obj, key);
		if (obj.kind === 'series')
			throw new TeachError('unsupported', 'Series[…] other than a mask (use .loc / .iloc)');
		if (key.kind === 'scalar') {
			if (key.value === null || typeof key.value === 'boolean')
				throw runtime('KeyError', pyRepr(key.value));
			const c = getColumn(obj, key.value);
			const out = columnSeries(obj, c);
			if (spine) this.columnsStep(span, label, obj, [c.name], out);
			return out;
		}
		if (key.kind === 'list') {
			if (key.items.some((x) => typeof x === 'boolean'))
				throw new TeachError('unsupported', 'a list of True/False (use a boolean Series)');
			const out = selectColumns(obj, key.items as Label[]);
			if (spine) this.columnsStep(span, label, obj, key.items as string[], out);
			return out;
		}
		throw new TeachError('unsupported', `[${typeName(key)}]`);
	}

	/** `obj[mask]`: keeps the rows where the mask is True. */
	private filter<T extends Frame | Series>(
		span: Span,
		label: string,
		obj: T,
		mask: Series,
		cols?: string[]
	): T {
		checkMaskIndex(obj, mask);
		const positions = mask.values.flatMap((v, i) => (v ? [i] : []));
		let out = takeRows(obj, positions);
		const view = obj.kind === 'frame' ? frameView(obj as Frame) : seriesView(obj as Series);
		view.rows.forEach((r, i) => {
			r.verdict = mask.values[i] === true;
			r.state = r.verdict ? 'kept' : 'dropped';
		});
		if (cols) {
			for (const c of view.columns) if (cols.includes(c.name)) c.role = 'used';
		}
		if (cols && out.kind === 'frame') out = selectColumns(out as Frame, cols) as T;
		this.step({
			kind: label.startsWith('.iloc') ? 'iloc' : label.startsWith('.loc') ? 'loc' : 'filter',
			span,
			label,
			view,
			out
		});
		return out;
	}

	private indexer(
		e: Expr & { type: 'subscript' },
		ix: { which: 'loc' | 'iloc'; target: Frame | Series },
		env: Env,
		label: string
	): Val {
		const obj = ix.target;
		const fullLabel = `.${ix.which}${label}`;
		const span = { start: e.object.span.end - ix.which.length - 1, end: e.span.end };
		if (e.keys.length > 2 || (obj.kind === 'series' && e.keys.length > 1))
			throw runtime('IndexingError', 'Too many indexers');
		const [rowKey, colKey] = e.keys;
		const rowVal = rowKey.type === 'slice' ? rowKey : this.eval(rowKey, env, false);
		const colVal = colKey
			? colKey.type === 'slice'
				? colKey
				: this.eval(colKey, env, false)
			: undefined;

		// Columns first: a list/slice gives a frame, one label gives a Series.
		let colNames: string[] | undefined;
		let oneColumn = false;
		if (colVal !== undefined && obj.kind === 'frame') {
			const names = obj.columns.map((c) => c.name);
			if (isSlice(colVal)) {
				const [a, b] =
					ix.which === 'iloc'
						? this.positions(colVal, names.length, env)
						: this.labelSlice(colVal, names, env, 'columns');
				colNames = names.slice(a, b);
			} else if (colVal.kind === 'list') {
				colNames =
					ix.which === 'iloc'
						? colVal.items.map((p) => names[this.position(p, names.length, 'columns')])
						: selectColumns(obj, colVal.items as Label[]).columns.map((c) => c.name);
			} else if (colVal.kind === 'scalar') {
				const name =
					ix.which === 'iloc'
						? names[this.position(colVal.value, names.length, 'columns')]
						: getColumn(obj, colVal.value as Label).name;
				colNames = [name];
				oneColumn = true;
			} else
				throw new TeachError('unsupported', `.${ix.which} with a ${typeName(colVal)} for columns`);
		}

		// Rows
		let positions: number[];
		let oneRow = false;
		const n = obj.index.length;
		const dates =
			ix.which === 'loc' && obj.indexDtype === DT ? this.dateRows(obj, rowVal, env) : null;
		if (dates) {
			positions = dates.positions;
			oneRow = dates.oneRow;
		} else if (isSlice(rowVal)) {
			const [a, b, step] =
				ix.which === 'iloc'
					? this.positions(rowVal, n, env)
					: [...this.labelSlice(rowVal, obj.index, env, 'index'), 1];
			positions = [];
			if (step > 0) for (let p = a; p < b; p += step) positions.push(p);
			else for (let p = a; p > b; p += step) positions.push(p);
		} else if (rowVal.kind === 'series' && rowVal.dtype === 'bool') {
			const filtered = this.filter(span, fullLabel, obj, rowVal, colNames);
			return oneColumn ? columnSeries(filtered as Frame, (filtered as Frame).columns[0]) : filtered;
		} else if (rowVal.kind === 'list') {
			if (rowVal.items.some((x) => typeof x === 'boolean'))
				throw new TeachError('unsupported', 'a list of True/False (use a boolean Series)');
			positions =
				ix.which === 'iloc'
					? rowVal.items.map((p) => this.position(p, n, 'rows', true))
					: rowVal.items.map((l) => {
							const p = obj.index.indexOf(l as Label);
							if (p < 0) throw runtime('KeyError', `"[${pyRepr(l)}] not in index"`);
							return p;
						});
		} else if (rowVal.kind === 'scalar') {
			if (ix.which === 'iloc') positions = [this.position(rowVal.value, n, 'rows')];
			else {
				const p = obj.index.indexOf(rowVal.value as Label);
				if (p < 0 || obj.index.lastIndexOf(rowVal.value as Label) !== p)
					throw p < 0
						? runtime('KeyError', pyRepr(rowVal.value))
						: new TeachError('unsupported', 'a label that appears more than once');
				positions = [p];
			}
			oneRow = true;
		} else throw new TeachError('unsupported', `.${ix.which}[${typeName(rowVal)}]`);

		const keep = new Set(positions);
		const view = obj.kind === 'frame' ? frameView(obj) : seriesView(obj);
		view.rows.forEach((r, i) => (r.state = keep.has(i) ? 'kept' : 'dropped'));
		if (colNames) for (const c of view.columns) if (colNames.includes(c.name)) c.role = 'used';

		let out: PdValue = takeRows(obj, positions);
		if (out.kind === 'frame' && colNames) out = selectColumns(out, colNames);
		if (oneRow && oneColumn) {
			const c = (out as Frame).columns[0];
			out = { kind: 'scalar', dtype: c.dtype, value: c.values[0] };
		} else if (oneRow) {
			out =
				out.kind === 'frame'
					? rowSeries(out, 0)
					: { kind: 'scalar', dtype: out.dtype, value: out.values[0] };
		} else if (oneColumn) out = columnSeries(out as Frame, (out as Frame).columns[0]);
		this.step({ kind: ix.which, span, label: fullLabel, view, out });
		return out;
	}

	/**
	 * `.loc` on a DatetimeIndex with date text: a slice takes every row from the start of the first
	 * text's period to the end of the second's ("2041-03-11" ends at 23:59:59.999999). One text
	 * coarser than the index (a day on hourly data) selects its whole period; one as fine as the
	 * index is a single label. null when the key isn't date text.
	 */
	private dateRows(
		obj: Frame | Series,
		key: Val | Slice,
		env: Env
	): { positions: number[]; oneRow: boolean } | null {
		const times = obj.index as (number | null)[];
		const parse = (v: Value | undefined) => {
			if (typeof v !== 'string') return undefined;
			const p = parseIso(v);
			if (!p) throw new TeachError('unsupported', `the date text ${pyRepr(v)}`);
			return p;
		};
		const within = (lo: number, hi: number) =>
			times.flatMap((t, i) => (t !== null && t >= lo && t < hi ? [i] : []));
		if (isSlice(key)) {
			if (key.step) throw new TeachError('unsupported', 'a step in a .loc slice');
			const a = this.sliceBound(key.start, env);
			const b = this.sliceBound(key.stop, env);
			const pa = parse(a ?? undefined);
			const pb = parse(b ?? undefined);
			if ((a != null && !pa) || (b != null && !pb)) return null;
			// An unsorted index: pandas takes a mask, but only when both bounds are labels in the index
			// (the end of a period, 06:30:59.999999, never is).
			if (times.some((t, i) => i > 0 && (t === null || t < times[i - 1]!))) {
				if (pb || (pa && !times.includes(pa.us)))
					throw runtime(
						'KeyError',
						"'Value based partial slicing on non-monotonic DatetimeIndexes with non-existing keys is not allowed.'"
					);
				return { positions: within(pa ? pa.us : -Infinity, Infinity), oneRow: false };
			}
			return {
				positions: within(pa ? pa.us : -Infinity, pb ? pb.us + pb.period : Infinity),
				oneRow: false
			};
		}
		if (key.kind !== 'scalar') return null;
		const p = parse(key.value ?? undefined);
		if (!p) return null;
		if (coarser(p.reso, resolutionOf(times))) {
			const positions = within(p.us, p.us + p.period);
			if (!positions.length) throw runtime('KeyError', pyRepr(key.value));
			return { positions, oneRow: false };
		}
		const at = times.indexOf(p.us);
		if (at < 0) throw runtime('KeyError', pyRepr(key.value));
		if (times.lastIndexOf(p.us) !== at)
			throw new TeachError('unsupported', 'a label that appears more than once');
		return { positions: [at], oneRow: true };
	}

	/** One position for .iloc (negative counts from the end). */
	private position(v: Value, n: number, axis: 'rows' | 'columns', inList = false): number {
		if (typeof v !== 'number' || !Number.isInteger(v))
			throw runtime('TypeError', `Cannot index by location index with a non-integer key`);
		const p = v < 0 ? v + n : v;
		if (p < 0 || p >= n)
			throw runtime(
				'IndexError',
				inList || axis === 'columns'
					? 'positional indexers are out-of-bounds'
					: 'single positional indexer is out-of-bounds'
			);
		return p;
	}

	private sliceBound(e: Expr | undefined, env: Env): Value | undefined {
		if (!e) return undefined;
		const v = this.eval(e, env, false);
		if (v.kind !== 'scalar') throw new TeachError('unsupported', `a ${typeName(v)} in a slice`);
		return v.value;
	}

	/** Python slice semantics: [start, stop, step] positions. */
	private positions(s: Slice, n: number, env: Env): [number, number, number] {
		const int = (v: Value | undefined) => {
			if (v === undefined || v === null) return undefined;
			if (typeof v !== 'number' || !Number.isInteger(v))
				throw runtime(
					'TypeError',
					'slice indices must be integers or None or have an __index__ method'
				);
			return v;
		};
		const step = int(this.sliceBound(s.step, env)) ?? 1;
		if (step === 0) throw runtime('ValueError', 'slice step cannot be zero');
		const clamp = (v: number | undefined, dflt: number, lo: number, hi: number) => {
			if (v === undefined) return dflt;
			if (v < 0) v += n;
			return Math.min(Math.max(v, lo), hi);
		};
		const a = clamp(
			int(this.sliceBound(s.start, env)),
			step > 0 ? 0 : n - 1,
			step > 0 ? 0 : -1,
			step > 0 ? n : n - 1
		);
		const b = clamp(
			int(this.sliceBound(s.stop, env)),
			step > 0 ? n : -1,
			step > 0 ? 0 : -1,
			step > 0 ? n : n - 1
		);
		return [a, b, step];
	}

	/** .loc slices by label: both ends included. */
	private labelSlice(
		s: Slice,
		labels: Label[],
		env: Env,
		axis: 'index' | 'columns'
	): [number, number] {
		if (s.step) throw new TeachError('unsupported', 'a step in a .loc slice');
		if (labels.some(Array.isArray)) throw new TeachError('unsupported', 'a slice of a MultiIndex');
		const flat = labels as Value[];
		const sorted = flat.every((l, i) => i === 0 || compareValues(flat[i - 1], l) <= 0);
		const find = (v: Value | undefined, end: boolean) => {
			if (v === undefined || v === null) return end ? labels.length : 0;
			const p = end ? labels.lastIndexOf(v as Label) : labels.indexOf(v as Label);
			if (p >= 0) return end ? p + 1 : p;
			if (axis === 'columns') throw runtime('KeyError', pyRepr(v));
			// A missing label works on a sorted index: pandas searches for where it would be.
			if (!sorted || typeof v !== typeof labels[0])
				throw runtime(
					'KeyError',
					`Cannot get ${end ? 'right' : 'left'} slice bound for non-monotonic index with a missing label ${pyRepr(v)}`
				);
			const at = flat.findIndex((l) => compareValues(l, v) > 0);
			return at < 0 ? labels.length : at;
		};
		const a = find(this.sliceBound(s.start, env), false);
		const b = find(this.sliceBound(s.stop, env), true);
		return [a, Math.max(a, b)];
	}

	private call(e: Expr & { type: 'call' }, env: Env, spine: boolean): Val {
		const fn = this.eval(e.func, env, spine);
		if (fn.kind === 'lambda') {
			if (e.args.length !== fn.params.length || e.kwargs.length)
				throw new TeachError('unsupported', 'calling a lambda with other arguments');
			const inner = new Map(fn.env);
			fn.params.forEach((p, i) => inner.set(p, this.eval(e.args[i], env, false)));
			return this.eval(fn.body, inner, false);
		}
		if (fn.kind === 'function' && fn.name === 'len') {
			if (e.args.length !== 1 || e.kwargs.length)
				throw runtime('TypeError', `len() takes exactly one argument (${e.args.length} given)`);
			const v = this.eval(e.args[0], env, false);
			if (v.kind === 'frame' || v.kind === 'series') return scalarOf(v.index.length);
			if (v.kind === 'list') return scalarOf(v.items.length);
			if (v.kind === 'scalar' && typeof v.value === 'string') return scalarOf([...v.value].length);
			throw runtime('TypeError', `object of type '${typeName(v)}' has no len()`);
		}
		if (fn.kind === 'function' && fn.name === 'merge') return this.mergeCall(e, env, null);
		if (fn.kind === 'function' && fn.name === 'concat') return this.concatCall(e, env);
		if (fn.kind === 'function' && fn.name === 'crosstab') return this.crosstabCall(e, env);
		if (fn.kind === 'function' && fn.name === 'to_datetime') return this.toDatetimeCall(e, env);
		if (fn.kind === 'function' && (fn.name === 'Timestamp' || fn.name === 'Timedelta'))
			return this.timeScalar(e, env, fn.name);
		if (fn.kind === 'function' && fn.name === 'read_csv') return this.readCsv(e, env, spine);
		if (fn.kind === 'function' && fn.name === 'cut') return this.cutCall(e, env);
		if (fn.kind === 'function') return this.toNumeric(e, env);
		if (fn.kind === 'rmethod') return this.rollCall(e, fn.name as RollFunc, fn.target, env);
		if (fn.kind === 'gmethod') return this.groupCall(e, fn.name, fn.target, env);
		if (fn.kind === 'type') throw new TeachError('unsupported', `${fn.name}(…)`);
		if (fn.kind !== 'method') {
			if (e.func.type === 'name' && !env.has(e.func.name))
				throw new TeachError('unsupported', `the function ${e.func.name}()`);
			throw runtime('TypeError', `'${typeName(fn)}' object is not callable`);
		}
		const attrE = e.func as Expr & { type: 'attr' };
		// `.str.lower()`: the chip and highlight cover the accessor too.
		const accessorE =
			fn.name.startsWith('str.') || fn.name.startsWith('dt.')
				? (attrE.object as Expr & { type: 'attr' })
				: null;
		const span = { start: (accessorE ?? attrE).nameSpan.start - 1, end: e.span.end };
		const label = this.text(span);
		const t = fn.target;
		if (fn.name === 'pipe') return this.pipe(t, e, env);
		// assign evaluates its own keyword arguments (lambdas see the frame built so far).
		if (fn.name === 'assign') {
			if (t.kind !== 'frame')
				throw runtime('AttributeError', "'Series' object has no attribute 'assign'");
			return this.assign(t, e, env, span, label);
		}
		if (fn.name === 'merge' || fn.name === 'join') {
			if (t.kind !== 'frame') throw new TeachError('unsupported', `Series.${fn.name}()`);
			return fn.name === 'merge' ? this.mergeCall(e, env, t) : this.joinCall(e, env, t);
		}
		const args = new Args(this, e, env, fn.name);
		if (accessorE && fn.name.startsWith('dt.'))
			return this.dtMethod(e, fn.name.slice(3), t as Series, args, accessorE.object, label);
		if (accessorE)
			return this.strMethod(e, fn.name.slice(4), t as Series, args, accessorE.object, label);
		const objE = attrE.object;
		switch (fn.name) {
			case 'head':
			case 'tail': {
				const n = args.int('n', 0, 5);
				args.done();
				const len = t.index.length;
				const count = n >= 0 ? Math.min(n, len) : Math.max(len + n, 0);
				const positions = Array.from({ length: count }, (_, i) =>
					fn.name === 'head' ? i : len - count + i
				);
				const keep = new Set(positions);
				const view = t.kind === 'frame' ? frameView(t) : seriesView(t);
				view.rows.forEach((r, i) => (r.state = keep.has(i) ? 'kept' : 'dropped'));
				const out = takeRows(t, positions);
				this.step({ kind: fn.name, span, label, view, out });
				return out;
			}
			case 'sort_values':
				return this.sortValues(t, args, span, label);
			case 'value_counts':
				if (t.kind !== 'series')
					throw new TeachError('unsupported', 'DataFrame.value_counts() (one row per combination)');
				return this.valueCounts(t, args, span, label);
			case 'query': {
				if (t.kind !== 'frame')
					throw runtime('AttributeError', "'Series' object has no attribute 'query'");
				const expr = e.args[0];
				args.scalar('expr', 0);
				args.done();
				return this.query(t, expr, span, label);
			}
			case 'isna':
			case 'isnull':
			case 'notna':
			case 'notnull': {
				args.done();
				const na = fn.name === 'isna' || fn.name === 'isnull';
				if (t.kind === 'frame') {
					const out: Frame = {
						...t,
						columns: t.columns.map((c) => ({
							name: c.name,
							dtype: 'bool',
							values: c.values.map((v) => (v === null) === na)
						}))
					};
					const view = frameView(out);
					for (const c of view.columns) c.role = 'new';
					this.step({ kind: 'compute', span, label, op: fn.name, view, out });
					return out;
				}
				const out: Series = {
					...t,
					dtype: 'bool',
					values: t.values.map((v) => (v === null) === na)
				};
				this.methodStep(e, t, out, label, fn.name);
				return out;
			}
			case 'between': {
				if (t.kind !== 'series')
					throw runtime('AttributeError', "'DataFrame' object has no attribute 'between'");
				const left = args.scalar('left', 0);
				const right = args.scalar('right', 1);
				const inclusive = args.choice('inclusive', 2, ['both', 'neither', 'left', 'right'], 'both');
				args.done();
				const lo = elementwise(inclusive === 'both' || inclusive === 'left' ? '>=' : '>', t, left);
				const hi = elementwise(
					inclusive === 'both' || inclusive === 'right' ? '<=' : '<',
					t,
					right
				);
				const out = elementwise('&', lo, hi);
				out.name = t.name;
				this.methodStep(e, t, out, label, fn.name);
				return out;
			}
			case 'isin': {
				const values = args.list('values', 0);
				args.done();
				if (t.kind !== 'series') throw new TeachError('unsupported', 'DataFrame.isin()');
				const out: Series = {
					...t,
					dtype: 'bool',
					values: t.values.map((v) => v !== null && values.some((x) => x === v))
				};
				this.methodStep(e, t, out, label, fn.name);
				return out;
			}
			case 'where':
			case 'mask':
				return this.where(e, fn.name, t, args, env, objE, label);
			case 'map':
			case 'apply':
				return this.mapApply(e, fn.name, t, args, objE, label);
			case 'fillna':
			case 'ffill':
			case 'bfill':
				return this.fill(e, fn.name, t, args, objE, span, label);
			case 'dropna':
				return this.dropna(t, args, span, label);
			case 'drop_duplicates':
			case 'duplicated':
				return this.dedupe(e, fn.name, t, args, objE, span, label);
			case 'rename':
				return this.rename(t, args, span, label);
			case 'drop':
				return this.drop(t, args, span, label);
			case 'astype':
			case 'round':
			case 'abs':
			case 'rank':
				return this.seriesMethod(e, fn.name, t, args, objE, label);
			case 'nlargest':
			case 'nsmallest':
				return this.nlargest(fn.name, t, args, span, label);
			case 'sort_index':
				return this.sortIndex(t, args, span, label);
			case 'reset_index':
				return this.resetIndex(t, args, span, label);
			case 'groupby':
				if (t.kind !== 'frame') throw new TeachError('unsupported', 'Series.groupby()');
				return this.groupby(t, args, span, label);
			case 'set_index':
				if (t.kind !== 'frame') throw new TeachError('unsupported', 'Series.set_index()');
				return this.setIndex(t, args, span, label);
			case 'melt':
			case 'pivot':
			case 'pivot_table':
			case 'stack':
				if (t.kind !== 'frame') throw new TeachError('unsupported', `Series.${fn.name}()`);
				return this.reshape(fn.name, t, args, span, label);
			case 'shift':
			case 'diff':
				return this.shiftDiff(e, fn.name, this.requireSeries(t, fn.name), args, objE, label);
			case 'resample':
				return this.resample(t, args, span, label);
			case 'rolling':
				return this.rolling(this.requireSeries(t, 'rolling'), args, span, label);
			case 'expanding':
				return this.expanding(this.requireSeries(t, 'expanding'), args, span, label);
			case 'ewm':
				return this.ewm(this.requireSeries(t, 'ewm'), args, span, label);
			case 'cumsum':
			case 'cummax':
			case 'cummin': {
				const s = this.requireSeries(t, fn.name);
				if (args.has('axis')) throw new TeachError('unsupported', `${fn.name}(axis=…)`);
				const skipna = args.bool('skipna', -1, true);
				args.done();
				if (!skipna) throw new TeachError('unsupported', `${fn.name}(skipna=False)`);
				const r = cumulative(fn.name, s, [s.values.map((_, i) => i)], false);
				const out: Series = { ...s, dtype: r.dtype, values: r.values };
				this.methodStep(e, s, out, label, fn.name, objE);
				return out;
			}
			case 'idxmax':
			case 'idxmin':
				return this.idxExtreme(e, fn.name, this.requireSeries(t, fn.name), args, span, label);
			case 'unstack':
				if (t.kind !== 'series')
					throw new TeachError('unsupported', 'DataFrame.unstack() (gives a column MultiIndex)');
				return this.reshape('unstack', t, args, span, label);
			default: {
				if ((reductions as string[]).includes(fn.name)) {
					if (t.kind === 'frame')
						return this.frameReduce(t, fn.name as Reduction, args, span, label);
					args.done();
					const out = reduce(fn.name as Reduction, t);
					const view = seriesView(t, this.text((e.func as Expr & { type: 'attr' }).object.span));
					view.columns[0].role = 'used';
					this.step({ kind: 'reduce', span, label, op: fn.name, view, out });
					return out;
				}
				throw new TeachError('unsupported', `.${fn.name}()`);
			}
		}
	}

	private methodStep(
		e: Expr & { type: 'call' },
		t: Series,
		out: Series,
		label: string,
		op: string,
		obj: Expr = (e.func as Expr & { type: 'attr' }).object,
		more: [Operand, Expr][] = []
	) {
		this.step({
			kind: 'compute',
			span: e.span,
			label,
			op,
			view: this.operandView([[t, obj], ...more], out, e),
			out
		});
	}

	/**
	 * `s.value_counts()`: each distinct value once (in order of first appearance, NaN as one value
	 * with dropna=False), with how often it occurs; then a stable sort by count, so ties keep
	 * that order (pandas sorts with kind="stable"). normalize divides by the total.
	 */
	private valueCounts(t: Series, args: Args, span: Span, label: string): Series {
		const normalize = args.bool('normalize', 0, false);
		const sort = args.bool('sort', 1, true);
		const ascending = args.bool('ascending', 2, false);
		if (args.has('bins')) throw new TeachError('unsupported', 'value_counts(bins=…)');
		noCategory([t.dtype], 'value_counts()');
		const dropna = args.bool('dropna', 4, true);
		args.done();
		const slot = new Map<Value, number>();
		const keys: Value[] = [];
		const counts: number[] = [];
		const firstId: number[] = [];
		const rowSlot = t.values.map((v, i) => {
			if (v === null && dropna) return -1;
			let k = slot.get(v);
			if (k === undefined) {
				k = keys.length;
				slot.set(v, k);
				keys.push(v);
				counts.push(0);
				firstId.push(t.ids[i]);
			}
			counts[k]++;
			return k;
		});
		const order = keys.map((_, k) => k);
		if (sort) order.sort((a, b) => (ascending ? counts[a] - counts[b] : counts[b] - counts[a]));
		const total = counts.reduce((a, b) => a + b, 0);
		const out: Series = {
			kind: 'series',
			name: normalize ? 'proportion' : 'count',
			indexName: t.name,
			dtype: normalize ? 'float64' : 'int64',
			index: order.map((k) => keys[k]),
			ids: order.map((k) => firstId[k]),
			values: order.map((k) => (normalize ? counts[k] / total : counts[k])),
			...(isTime(t.dtype) && { indexDtype: t.dtype })
		};
		const position = new Map(order.map((k, i) => [k, i]));
		const view = seriesView(t);
		view.columns[0].role = 'used';
		view.rows.forEach((r, i) => {
			if (rowSlot[i] >= 0) r.group = position.get(rowSlot[i]);
			else r.state = 'dropped';
		});
		this.step({ kind: 'count', span, label, op: out.name!, view, out });
		return out;
	}

	/**
	 * `df.query("…")`: the string is parsed as an expression whose names are the frame's columns.
	 * Its spans point into the string, so the steps highlight the part of the query they compute.
	 */
	private query(f: Frame, expr: Expr, span: Span, label: string): Frame {
		const raw = this.code.slice(expr.span.start, expr.span.end);
		const quote = raw.search(/['"]/);
		if (expr.type !== 'str' || raw.slice(quote + 1, -1) !== expr.value)
			throw new TeachError('unsupported', 'a query string with escapes or several parts');
		const start = expr.span.start + quote + 1;
		const ast = parse(' '.repeat(start) + expr.value, { query: true });
		const outer = this.queryFrame;
		this.queryFrame = f;
		let mask: Val;
		try {
			mask = this.eval(ast, new Map(), false);
		} finally {
			this.queryFrame = outer;
		}
		if (mask.kind !== 'series' || mask.dtype !== 'bool')
			throw new TeachError('unsupported', 'a query that is not a True/False condition');
		return this.filter(span, label, f, mask);
	}

	private sortValues(t: Frame | Series, args: Args, span: Span, label: string): Val {
		let keys: Value[][];
		let names: string[];
		if (t.kind === 'frame') {
			const by = args.labels('by', 0);
			names = by as string[];
			keys = by.map((b) => getColumn(t, b).values);
			noCategory(
				by.map((b) => getColumn(t, b).dtype),
				'sort_values()'
			);
		} else {
			names = [t.name ?? ''];
			keys = [t.values];
			noCategory([t.dtype], 'sort_values()');
		}
		const asc = args.bools('ascending', t.kind === 'frame' ? 1 : -1, true, keys.length);
		args.choice('kind', -1, ['quicksort', 'mergesort', 'heapsort', 'stable'], 'quicksort');
		const kind = args.get('kind');
		const naPosition = args.choice('na_position', -1, ['first', 'last'], 'last') as
			'first' | 'last';
		if (args.has('ignore_index') || args.has('inplace') || args.has('key') || args.has('axis'))
			throw new TeachError('unsupported', 'this sort_values() argument');
		args.done();
		const { order, ties } = sortOrder(keys, asc, naPosition);
		const stable =
			kind?.kind === 'scalar' && (kind.value === 'stable' || kind.value === 'mergesort');
		const out = takeRows(t, order);
		const view = valueView(out)!;
		for (const c of view.columns) {
			const k = names.indexOf(c.name);
			if (k >= 0 && (t.kind === 'frame' || k === 0)) {
				c.role = 'key';
				c.ascending = asc[k];
			}
		}
		this.step({
			kind: 'sort',
			span,
			label,
			view,
			out,
			ties: ties && !stable,
			keys: names.map((name, k) => ({ name, ascending: asc[k] }))
		});
		return out;
	}

	// --- chapter 3: computing columns ---

	private requireSeries(t: Frame | Series, method: string): Series {
		if (t.kind !== 'series') throw new TeachError('unsupported', `DataFrame.${method}()`);
		return t;
	}

	/** `s.str.lower()` and the other `.str` methods: one compute step. */
	private strMethod(
		e: Expr & { type: 'call' },
		name: string,
		t: Series,
		args: Args,
		objE: Expr,
		label: string
	): Series {
		const a: StrArgs = {};
		switch (name) {
			case 'strip':
			case 'lstrip':
			case 'rstrip':
				a.chars = args.optStr('to_strip', 0);
				break;
			case 'contains':
				a.pat = args.str('pat', 0);
				a.case = args.bool('case', 1, true);
				if (args.has('flags') || args.has('na'))
					throw new TeachError('unsupported', 'flags= or na= in str.contains()');
				a.regex = args.bool('regex', 4, true);
				break;
			case 'startswith':
			case 'endswith':
				a.pat = args.str('pat', 0);
				break;
			case 'replace':
				a.pat = args.str('pat', 0);
				a.repl = args.str('repl', 1);
				if (args.has('n') || args.has('flags'))
					throw new TeachError('unsupported', 'n= or flags= in str.replace()');
				a.case = args.optBool('case', -1);
				a.regex = args.bool('regex', -1, false);
				break;
			case 'slice':
				a.start = args.optInt('start', 0);
				a.stop = args.optInt('stop', 1);
				a.step = args.optInt('step', 2);
				break;
			case 'get':
				a.i = args.int('i', 0, 0);
				break;
		}
		args.done();
		const out = strOp(name as Parameters<typeof strOp>[0], t, a);
		this.methodStep(e, t, out, label, `str.${name}`, objE);
		return out;
	}

	/** `s.str[…]`: one position (like .str.get) or a slice (like .str.slice). */
	private strSubscript(e: Expr & { type: 'subscript' }, t: Series, env: Env): Series {
		if (e.keys.length !== 1) throw new TeachError('unsupported', '.str[a, b]');
		const key = e.keys[0];
		const accessorE = e.object as Expr & { type: 'attr' };
		const span = { start: accessorE.nameSpan.start - 1, end: e.span.end };
		const a: StrArgs = {};
		let name: 'get' | 'slice';
		const int = (v: Value | undefined) => {
			if (v === undefined || v === null) return null;
			if (typeof v !== 'number' || !Number.isInteger(v))
				throw new TeachError('unsupported', '.str[…] with other than whole numbers');
			return v;
		};
		if (key.type === 'slice') {
			name = 'slice';
			a.start = int(this.sliceBound(key.start, env));
			a.stop = int(this.sliceBound(key.stop, env));
			a.step = int(this.sliceBound(key.step, env));
		} else {
			name = 'get';
			const v = this.eval(key, env, false);
			if (v.kind !== 'scalar') throw new TeachError('unsupported', `.str[${typeName(v)}]`);
			a.i = int(v.value) ?? 0;
		}
		const out = strOp(name, t, a);
		this.step({
			kind: 'compute',
			span,
			label: this.text(span),
			op: `str.${name}`,
			view: this.operandView([[t, accessorE.object]], out, { span }),
			out
		});
		return out;
	}

	/** Calls a one-parameter lambda with a value (no steps are recorded inside). */
	private callLambda(f: Val & { kind: 'lambda' }, arg: Val): Val {
		if (f.params.length !== 1)
			throw new TeachError('unsupported', 'a lambda with other than one parameter');
		const inner = new Map(f.env);
		inner.set(f.params[0], arg);
		this.silent++;
		try {
			return this.eval(f.body, inner, false);
		} finally {
			this.silent--;
		}
	}

	/** `s.where(cond, other)` keeps values where cond is True; `s.mask(cond, other)` replaces them. */
	private where(
		e: Expr & { type: 'call' },
		name: 'where' | 'mask',
		target: Frame | Series,
		args: Args,
		env: Env,
		objE: Expr,
		label: string
	): Series {
		const t = this.requireSeries(target, name);
		let cond = args.val('cond', 0);
		if (!cond)
			throw runtime('TypeError', `${name}() missing 1 required positional argument: 'cond'`);
		if (cond.kind === 'lambda') cond = this.callLambda(cond, t);
		if (cond.kind !== 'series' || cond.dtype !== 'bool')
			throw new TeachError(
				'unsupported',
				`${name}() with a condition that is not a boolean Series`
			);
		checkMaskIndex(t, cond);
		let other = args.val('other', 1);
		if (other?.kind === 'lambda') other = this.callLambda(other, t);
		if (args.has('inplace') || args.has('axis') || args.has('level'))
			throw new TeachError('unsupported', `this ${name}() argument`);
		args.done();
		const c = cond;
		const replace = c.values.map((v) => (name === 'where' ? v !== true : v === true));
		let out: Series;
		const more: [Operand, Expr][] = [
			[c, e.args[0] ?? e.kwargs.find((k) => k.name === 'cond')!.value]
		];
		if (!other || other.kind === 'scalar') {
			out = replaceValues(t, replace, other ? other.value : null);
		} else if (other.kind === 'series') {
			checkMaskIndex(t, other);
			const o = other;
			const any = replace.some(Boolean);
			let dtype: Dtype = t.dtype;
			if (any && o.dtype !== t.dtype)
				dtype = isNumeric(t.dtype) && isNumeric(o.dtype) ? 'float64' : 'object';
			out = { ...t, dtype, values: t.values.map((v, i) => (replace[i] ? o.values[i] : v)) };
			more.push([o, e.args[1] ?? e.kwargs.find((k) => k.name === 'other')!.value]);
		} else throw new TeachError('unsupported', `other= that is a ${typeName(other)}`);
		this.methodStep(e, t, out, label, name, objE, more);
		return out;
	}

	/** `s.map(dict | lambda)` and `s.apply(lambda)`: a Python call per value, then dtype inference. */
	private mapApply(
		e: Expr & { type: 'call' },
		name: 'map' | 'apply',
		target: Frame | Series,
		args: Args,
		objE: Expr,
		label: string
	): Series {
		if (target.kind === 'frame')
			throw new TeachError(
				'unsupported',
				`DataFrame.${name}() (it runs on every ${name === 'apply' ? 'column or row' : 'cell'})`
			);
		const t = target;
		const f = args.val(name === 'map' ? 'arg' : 'func', 0);
		if (!f) throw runtime('TypeError', `${name}() missing 1 required positional argument`);
		const naAction = name === 'map' ? args.choice('na_action', 1, ['ignore'], 'none') : 'none';
		args.done();
		const elem = (v: Value): Scalar => ({
			kind: 'scalar',
			dtype: v === null ? 'float64' : t.dtype === 'object' ? literalDtype(v) : t.dtype,
			value: v
		});
		let results: Scalar[];
		if (f.kind === 'dict') {
			if (name === 'apply') throw new TeachError('unsupported', 'apply() with a dict');
			results = t.values.map((v) => {
				const hit = f.entries.find(([k]) => v !== null && k.value === v);
				return hit ? hit[1] : elem(null);
			});
		} else if (f.kind === 'lambda') {
			results = t.values.map((v) => {
				if (v === null && naAction === 'ignore') return elem(null);
				const r = this.callLambda(f, elem(v));
				if (r.kind !== 'scalar')
					throw new TeachError('unsupported', `a function that returns a ${typeName(r)}`);
				return r;
			});
		} else if (f.kind === 'type') {
			throw new TeachError('unsupported', `${name}(${f.name}) (use .astype(${f.name}))`);
		} else throw new TeachError('unsupported', `${name}() with a ${typeName(f)}`);
		const values = results.map((r) => r.value);
		const dtype = inferDtype(
			values,
			results.map((r) => r.dtype === 'float64')
		);
		const out: Series = { ...t, dtype, values };
		this.methodStep(e, t, out, label, name, objE);
		return out;
	}

	/** astype / round / abs / rank: Series in, Series out. */
	private seriesMethod(
		e: Expr & { type: 'call' },
		name: 'astype' | 'round' | 'abs' | 'rank',
		target: Frame | Series,
		args: Args,
		objE: Expr,
		label: string
	): Series {
		const t = this.requireSeries(target, name);
		let out: Series;
		switch (name) {
			case 'astype': {
				const d = args.val('dtype', 0);
				args.done();
				const to =
					d?.kind === 'type'
						? d.name
						: d?.kind === 'scalar' && typeof d.value === 'string'
							? d.value
							: undefined;
				const map: Record<string, 'int64' | 'float64' | 'str'> = {
					int: 'int64',
					int64: 'int64',
					float: 'float64',
					float64: 'float64',
					str: 'str'
				};
				if (!to || !map[to]) throw new TeachError('unsupported', `astype(${to ?? '…'})`);
				out = astype(t, map[to]);
				break;
			}
			case 'round':
				out = roundSeries(t, args.int('decimals', 0, 0));
				args.done();
				break;
			case 'abs':
				args.done();
				if (!isNumeric(t.dtype))
					throw runtime('TypeError', `bad operand type for abs(): '${t.dtype}'`);
				out = { ...t, values: t.values.map((v) => (v === null ? null : Math.abs(v as number))) };
				break;
			case 'rank': {
				const method = args.choice(
					'method',
					1,
					['average', 'min', 'max', 'first', 'dense'],
					'average'
				) as RankMethod;
				if (args.has('numeric_only') || args.has('axis'))
					throw new TeachError('unsupported', 'this rank() argument');
				const naOption = args.choice('na_option', 3, ['keep', 'top', 'bottom'], 'keep') as
					'keep' | 'top' | 'bottom';
				const ascending = args.bool('ascending', 4, true);
				const pct = args.bool('pct', 5, false);
				args.done();
				if (t.dtype === 'object') throw new TeachError('unsupported', 'rank() of mixed values');
				noCategory([t.dtype], 'rank()');
				out = {
					...t,
					dtype: 'float64',
					values: rank(t.values, method, ascending, naOption, pct) as Value[]
				};
				break;
			}
		}
		this.methodStep(e, t, out, label, name, objE);
		return out;
	}

	/** `pd.to_numeric(s, errors=…)`. */
	private toNumeric(e: Expr & { type: 'call' }, env: Env): Series {
		const args = new Args(this, e, env, 'to_numeric');
		const s = args.val('arg', 0);
		const errors = args.choice('errors', 1, ['raise', 'coerce'], 'raise') as 'raise' | 'coerce';
		if (args.has('downcast')) throw new TeachError('unsupported', 'downcast=');
		args.done();
		if (s?.kind !== 'series')
			throw new TeachError('unsupported', 'to_numeric() of other than a Series');
		const out = toNumeric(s, errors);
		const argE = e.args[0] ?? e.kwargs.find((k) => k.name === 'arg')!.value;
		this.methodStep(e, s, out, this.text(e.span), 'to_numeric', argE);
		return out;
	}

	/**
	 * `pd.cut(s, bins=[…], labels=[…] | False, right=…)` with explicit edges. The edges must be a list
	 * literal: whether they print as ints or floats depends on how they are written (`20` vs `20.0`).
	 */
	private cutCall(e: Expr & { type: 'call' }, env: Env): Series {
		const args = new Args(this, e, env, 'cut');
		const s = args.val('x', 0);
		const binsE = e.args[1] ?? e.kwargs.find((k) => k.name === 'bins')?.value;
		const bins = args.val('bins', 1);
		const labelsV = args.val('labels', -1);
		const right = args.bool('right', -1, true);
		for (const k of ['retbins', 'precision', 'include_lowest', 'duplicates', 'ordered'])
			if (args.has(k)) throw new TeachError('unsupported', `cut(${k}=…)`);
		args.done();
		if (s?.kind !== 'series') throw new TeachError('unsupported', 'cut() of other than a Series');
		if (!bins) throw runtime('TypeError', "cut() missing 1 required positional argument: 'bins'");
		const nums = (x: Expr): { value: number; float: boolean } | null =>
			x.type === 'num'
				? x
				: x.type === 'unary' && x.op === '-' && x.operand.type === 'num'
					? { value: -x.operand.value, float: x.operand.float }
					: null;
		const edges = binsE?.type === 'list' ? binsE.items.map(nums) : null;
		if (!edges || edges.some((x) => x === null) || edges.length < 2)
			throw new TeachError('unsupported', 'cut() with bins other than a list of numbers');
		let labels: string[] | false | null = null;
		if (labelsV?.kind === 'scalar' && labelsV.value === false) labels = false;
		else if (labelsV?.kind === 'list' && labelsV.items.every((x) => typeof x === 'string'))
			labels = labelsV.items as string[];
		else if (labelsV && !(labelsV.kind === 'scalar' && labelsV.value === null))
			throw new TeachError('unsupported', 'cut() with labels other than text');
		const out = cut(
			s,
			edges.map((x) => x!.value),
			edges.some((x) => x!.float),
			labels,
			right
		);
		const argE = e.args[0] ?? e.kwargs.find((k) => k.name === 'x')!.value;
		this.methodStep(e, s, out, this.text(e.span), 'cut', argE);
		return out;
	}

	// --- chapter 4: missing data & cleaning ---

	/** `fillna(value)`, `ffill()`, `bfill()`: on a Series a compute step, on a frame a fill step. */
	private fill(
		e: Expr & { type: 'call' },
		name: 'fillna' | 'ffill' | 'bfill',
		t: Frame | Series,
		args: Args,
		objE: Expr,
		span: Span,
		label: string
	): Frame | Series {
		let value: Val | undefined;
		if (name === 'fillna') {
			value = args.val('value', 0);
			if (args.has('method'))
				throw new TeachError('unsupported', 'fillna(method=…) (use ffill / bfill)');
			if (!value) throw runtime('ValueError', "Must specify a fill 'value'.");
		}
		if (args.has('limit') || args.has('axis') || args.has('inplace'))
			throw new TeachError('unsupported', `this ${name}() argument`);
		args.done();
		const fillSeries = (s: Series, v: Val | undefined): Series => {
			if (!v) return fillDirection(s, name as 'ffill' | 'bfill');
			if (v.kind !== 'scalar')
				throw new TeachError('unsupported', `fillna() with a ${typeName(v)}`);
			return replaceValues(
				s,
				s.values.map((x) => x === null),
				v.value
			);
		};
		if (t.kind === 'series') {
			if (value?.kind === 'dict')
				throw new TeachError('unsupported', 'Series.fillna() with a dict');
			const out = fillSeries(t, value);
			this.methodStep(e, t, out, label, name, objE);
			return out;
		}
		const perColumn = (c: Column): Val | undefined => {
			if (value?.kind !== 'dict') return value;
			const hit = value.entries.find(([k]) => k.value === c.name);
			return hit?.[1];
		};
		if (value?.kind === 'series') throw new TeachError('unsupported', 'fillna() with a Series');
		const columns = t.columns.map((c) => {
			if (name === 'fillna' && !perColumn(c)) return c;
			const s = fillSeries(columnSeries(t, c), perColumn(c));
			return { name: c.name, dtype: s.dtype, values: s.values };
		});
		const out: Frame = { ...t, columns };
		const view = frameView(out);
		view.rows.forEach((r, i) => {
			const changed = t.columns.flatMap((c, j) =>
				c.values[i] === null && columns[j].values[i] !== null ? [j] : []
			);
			if (changed.length) r.changed = changed;
		});
		this.step({ kind: 'fill', span, label, op: name, view, out });
		return out;
	}

	/** `dropna()`: rows with a missing value (in `subset`; any or all of them) are dropped. */
	private dropna(t: Frame | Series, args: Args, span: Span, label: string): Frame | Series {
		if (args.has('thresh') || args.has('axis') || args.has('inplace') || args.has('ignore_index'))
			throw new TeachError('unsupported', 'this dropna() argument');
		let keep: boolean[];
		let used: string[] = [];
		if (t.kind === 'series') {
			args.done();
			keep = t.values.map((v) => v !== null);
		} else {
			const how = args.choice('how', -1, ['any', 'all'], 'any');
			const subset = args.has('subset') ? args.labels('subset', -1) : null;
			args.done();
			const cols = subset ? selectColumns(t, subset).columns : t.columns;
			if (subset) used = cols.map((c) => c.name);
			keep = t.index.map((_, i) => {
				const na = cols.map((c) => c.values[i] === null);
				return how === 'any' ? !na.some(Boolean) : !na.every(Boolean);
			});
		}
		const positions = keep.flatMap((k, i) => (k ? [i] : []));
		const out = takeRows(t, positions);
		const view = valueView(t)!;
		view.rows.forEach((r, i) => (r.state = keep[i] ? 'kept' : 'dropped'));
		for (const c of view.columns) if (used.includes(c.name)) c.role = 'used';
		this.step({ kind: 'dropna', span, label, view, out });
		return out;
	}

	/** `drop_duplicates()` drops the rows that repeat another; `duplicated()` marks them. */
	private dedupe(
		e: Expr & { type: 'call' },
		name: 'drop_duplicates' | 'duplicated',
		t: Frame | Series,
		args: Args,
		objE: Expr,
		span: Span,
		label: string
	): Frame | Series {
		if (args.has('inplace') || args.has('ignore_index'))
			throw new TeachError('unsupported', `this ${name}() argument`);
		const subset = t.kind === 'frame' && args.has('subset') ? args.labels('subset', 0) : null;
		const keep = args.keep('keep', t.kind === 'frame' ? 1 : 0);
		args.done();
		const cols =
			t.kind === 'frame' ? (subset ? selectColumns(t, subset).columns : t.columns) : null;
		const keys = cols ? cols.map((c) => c.values) : [(t as Series).values];
		const { dup, set } = duplicates(keys, keep);
		if (name === 'duplicated') {
			const out: Series = {
				kind: 'series',
				name: t.kind === 'series' ? t.name : null,
				dtype: 'bool',
				index: t.index,
				indexName: t.indexName,
				ids: t.ids,
				values: dup
			};
			if (t.kind === 'series') {
				this.methodStep(e, t, out, label, name, objE);
				return out;
			}
			const view = frameView(t);
			view.columns.push({ name: this.text(e.span), dtype: 'bool', role: 'new' });
			view.rows.forEach((r, i) => {
				r.cells.push(dup[i]);
				if (set[i] >= 0) r.group = set[i];
			});
			if (subset) for (const c of view.columns) if (subset.includes(c.name)) c.role = 'used';
			this.step({ kind: 'compute', span: e.span, label, op: name, view, out });
			return out;
		}
		const out = takeRows(
			t,
			dup.flatMap((d, i) => (d ? [] : [i]))
		);
		const view = valueView(t)!;
		view.rows.forEach((r, i) => {
			r.state = dup[i] ? 'dropped' : 'kept';
			if (set[i] >= 0) r.group = set[i];
		});
		if (subset) for (const c of view.columns) if (subset.includes(c.name)) c.role = 'used';
		this.step({ kind: 'dedupe', span, label, view, out });
		return out;
	}

	/** `rename(columns={old: new})`: names that aren't columns are ignored, as in pandas. */
	private rename(t: Frame | Series, args: Args, span: Span, label: string): Frame {
		if (t.kind !== 'frame') throw new TeachError('unsupported', 'Series.rename()');
		const m = args.val('columns', -1);
		if (args.has('index') || args.has('mapper') || args.has('axis') || args.has('inplace'))
			throw new TeachError('unsupported', 'rename() other than columns={…}');
		args.done();
		if (m?.kind !== 'dict')
			throw new TeachError('unsupported', 'rename(columns=…) with other than a dict');
		const renamed: string[] = [];
		const columns = t.columns.map((c) => {
			const hit = m.entries.find(([k]) => k.value === c.name);
			if (!hit) return c;
			if (typeof hit[1].value !== 'string')
				throw new TeachError('unsupported', 'a column name that is not text');
			renamed.push(hit[1].value);
			return { ...c, name: hit[1].value };
		});
		const out: Frame = { ...t, columns };
		const view = frameView(out);
		for (const c of view.columns) if (renamed.includes(c.name)) c.role = 'new';
		this.step({ kind: 'rename', span, label, names: renamed, view, out });
		return out;
	}

	/** `drop(columns=…)` or `drop(index=…)`. */
	private drop(t: Frame | Series, args: Args, span: Span, label: string): Frame | Series {
		if (args.has('labels') || args.has('axis') || args.has('inplace') || args.has('errors'))
			throw new TeachError('unsupported', 'drop() other than columns= or index=');
		const cols = t.kind === 'frame' && args.has('columns') ? args.labels('columns', -1) : [];
		const rows = args.has('index') ? args.labels('index', -1) : [];
		args.done();
		if (!cols.length && !rows.length)
			throw new TeachError('unsupported', 'drop() other than columns= or index=');
		if (t.kind === 'frame') {
			const missing = cols.filter((n) => !t.columns.some((c) => c.name === n));
			if (missing.length)
				throw runtime('KeyError', `"[${missing.map(pyRepr).join(', ')}] not found in axis"`);
		}
		const missingRows = rows.filter((l) => !t.index.includes(l));
		if (missingRows.length)
			throw runtime('KeyError', `"[${missingRows.map(pyRepr).join(', ')}] not found in axis"`);
		const positions = t.index.flatMap((l, i) => (rows.includes(l) ? [] : [i]));
		let out = takeRows(t, positions);
		if (out.kind === 'frame')
			out = { ...out, columns: out.columns.filter((c) => !cols.includes(c.name)) };
		const view = valueView(t)!;
		view.rows.forEach((r) => (r.state = rows.includes(r.label) ? 'dropped' : 'kept'));
		if (!rows.length) view.rows.forEach((r) => (r.state = undefined));
		for (const c of view.columns) if (cols.includes(c.name)) c.role = 'dropped';
		this.step({ kind: 'drop', span, label, names: cols as string[], view, out });
		return out;
	}

	/** `df.sum()` and the other reductions on a frame: one value per column, as a Series. */
	private frameReduce(t: Frame, fn: Reduction, args: Args, span: Span, label: string): Series {
		const numericOnly = args.bool('numeric_only', -1, false);
		args.done();
		const cols = numericOnly
			? t.columns.filter((c) => isNumeric(c.dtype) || c.dtype === 'bool')
			: t.columns;
		const text = cols.filter((c) => c.dtype === 'str' || c.dtype === 'object');
		if (text.length && fn !== 'count') {
			if (fn === 'mean' || fn === 'median')
				throw runtime('TypeError', `Could not convert ${text[0].name} to numeric`);
			throw new TeachError(
				'unsupported',
				`DataFrame.${fn}() with text columns (use numeric_only=True)`
			);
		}
		const results = cols.map((c) => reduce(fn, columnSeries(t, c)));
		const dts = new Set(results.map((r) => r.dtype));
		let dtype: Dtype;
		if (dts.size <= 1) dtype = [...dts][0] ?? 'float64';
		else if ([...dts].every(isNumeric)) dtype = 'float64';
		else throw new TeachError('unsupported', `DataFrame.${fn}() over mixed column types`);
		const out: Series = {
			kind: 'series',
			name: null,
			dtype,
			index: cols.map((c) => c.name),
			ids: cols.map((c) => t.columns.indexOf(c)),
			values: results.map((r) => r.value)
		};
		const view = frameView(t);
		for (const c of view.columns) if (cols.some((x) => x.name === c.name)) c.role = 'used';
		this.step({ kind: 'reduce', span, label, op: fn, view, out });
		return out;
	}

	// --- chapter 5: sorting & ranking ---

	/** `nlargest(n, columns)` / `nsmallest`: the n rows with the largest (smallest) values; NaN rows last. */
	private nlargest(
		name: 'nlargest' | 'nsmallest',
		t: Frame | Series,
		args: Args,
		span: Span,
		label: string
	): Frame | Series {
		const n = args.int('n', 0, 5);
		const cols = t.kind === 'frame' ? args.labels('columns', 1) : null;
		const keep = args.choice('keep', t.kind === 'frame' ? 2 : 1, ['first', 'last', 'all'], 'first');
		args.done();
		const keyCols = cols ? cols.map((c) => getColumn(t as Frame, c)) : null;
		const keys = keyCols ? keyCols.map((c) => c.values) : [(t as Series).values];
		const dtypes = keyCols ? keyCols.map((c) => c.dtype) : [(t as Series).dtype];
		dtypes.forEach((d, k) => {
			if (!isNumeric(d))
				throw runtime(
					'TypeError',
					keyCols
						? `Column ${pyRepr(keyCols[k].name)} has dtype ${d}, cannot use method '${name}' with this dtype`
						: `Cannot use method '${name}' with dtype ${d}`
				);
		});
		if (keys.length > 1 && keys.some((k) => k.includes(null)))
			throw new TeachError('unsupported', `${name}() on several columns with NaN`);
		const sign = name === 'nlargest' ? -1 : 1;
		const present = keys[0].flatMap((v, i) => (v === null ? [] : [i]));
		const cmpKeys = (i: number, j: number) => {
			for (const k of keys) {
				const d = compareValues(k[i], k[j]);
				if (d) return sign * d;
			}
			return 0;
		};
		// Rows with NaN come only after every value, in their original order (whatever keep says).
		const nulls = keys[0].flatMap((v, i) => (v === null ? [i] : []));
		const order = [
			...[...present].sort((i, j) => cmpKeys(i, j) || (keep === 'last' ? j - i : i - j)),
			...nulls
		];
		const tied = (i: number, j: number) =>
			keys[0][i] === null || keys[0][j] === null ? keys[0][i] === keys[0][j] : cmpKeys(i, j) === 0;
		let take = order.slice(0, Math.max(n, 0));
		if (keep === 'all' && take.length && n < order.length) {
			const last = take.at(-1)!;
			take = [...take, ...order.slice(n).filter((i) => tied(i, last))];
		}
		const out = takeRows(t, take);
		// The view: every row in the order of the keys (NaN last), the first n kept.
		const kept = new Set(take);
		const rest = t.index.map((_, i) => i).filter((i) => !kept.has(i));
		const restSorted = [...rest].sort((i, j) => {
			const a = keys[0][i];
			const b = keys[0][j];
			if (a === null || b === null) return (a === null ? 1 : 0) - (b === null ? 1 : 0) || i - j;
			return cmpKeys(i, j) || i - j;
		});
		const view = valueView(takeRows(t, [...take, ...restSorted]))!;
		view.rows.forEach((r, i) => (r.state = i < take.length ? 'kept' : 'dropped'));
		const keyNames = cols ?? [(t as Series).name ?? ''];
		for (const c of view.columns)
			if (t.kind === 'series' || keyNames.includes(c.name)) {
				c.role = 'key';
				c.ascending = name === 'nsmallest';
			}
		this.step({
			kind: 'nlargest',
			span,
			label,
			op: name,
			view,
			out,
			keys: keyNames.map((k) => ({ name: k as string, ascending: name === 'nsmallest' }))
		});
		return out;
	}

	/** `sort_index()`: rows ordered by their index labels. */
	private sortIndex(t: Frame | Series, args: Args, span: Span, label: string): Frame | Series {
		const ascending = args.bool('ascending', -1, true);
		const naPosition = args.choice('na_position', -1, ['first', 'last'], 'last') as
			'first' | 'last';
		if (
			args.has('axis') ||
			args.has('level') ||
			args.has('inplace') ||
			args.has('key') ||
			args.has('ignore_index')
		)
			throw new TeachError('unsupported', 'this sort_index() argument');
		args.done();
		const levels = t.levels
			? t.levels.map((_, k) => t.index.map((l) => (l as Value[])[k]))
			: [t.index as Value[]];
		for (const level of levels) {
			const types = new Set(level.filter((l) => l !== null).map((l) => typeof l));
			if (types.size > 1) throw new TeachError('unsupported', 'an index of mixed types');
		}
		const { order, ties } = sortOrder(
			levels,
			levels.map(() => ascending),
			naPosition
		);
		const out = takeRows(t, order);
		this.step({
			kind: 'sort',
			span,
			label,
			view: valueView(out)!,
			out,
			ties,
			op: 'sort_index',
			keys: [{ name: 'index', ascending }]
		});
		return out;
	}

	/** `reset_index()`: a fresh 0, 1, 2, … index; the old one becomes a column unless drop=True. */
	private resetIndex(t: Frame | Series, args: Args, span: Span, label: string): Frame | Series {
		const drop = args.bool('drop', 1, false);
		if (args.has('level') || args.has('inplace') || args.has('names') || args.has('name'))
			throw new TeachError('unsupported', 'this reset_index() argument');
		args.done();
		const index = t.index.map((_, i) => i);
		const base = { ...t, index, indexName: null };
		delete base.levels;
		delete base.indexDtype;
		let out: Frame | Series;
		let added: string[] = [];
		if (drop) out = base as Frame | Series;
		else {
			// A MultiIndex gives one column per level (an unnamed level is level_0, level_1, …).
			const indexCols: Column[] = t.levels
				? t.levels.map((l, k) => ({
						name: l.name ?? `level_${k}`,
						dtype: l.dtype,
						values: t.index.map((x) => (x as Value[])[k])
					}))
				: [
						{
							name: t.indexName ?? 'index',
							dtype: t.indexDtype ?? inferDtype(t.index as Value[]),
							values: t.index as Value[]
						}
					];
			added = indexCols.map((c) => c.name);
			const names = t.kind === 'frame' ? t.columns.map((c) => c.name) : [t.name];
			const clash = added.find((a) => names.includes(a));
			if (clash) throw runtime('ValueError', `cannot insert ${clash}, already exists`);
			if (t.kind === 'series' && t.name === null)
				throw new TeachError('unsupported', 'reset_index() of a Series without a name');
			const rest =
				t.kind === 'frame' ? t.columns : [{ name: t.name!, dtype: t.dtype, values: t.values }];
			out = {
				kind: 'frame',
				index,
				indexName: null,
				ids: t.ids,
				columns: [...indexCols, ...rest]
			};
			if (t.kind === 'frame' && t.columnsName !== undefined) out.columnsName = t.columnsName;
		}
		if (out.kind === 'frame' && out.indexName === null) delete out.indexName;
		if (out.kind === 'series' && out.indexName === null) delete out.indexName;
		const view = valueView(out)!;
		for (let k = 0; k < added.length; k++) view.columns[k].role = 'new';
		this.step({ kind: 'reset_index', span, label, names: added, view, out });
		return out;
	}

	// --- chapter 6: grouping ---

	/** `df.groupby(by, as_index=, sort=, dropna=)`: rows sorted into groups, shown coloured by group. */
	private groupby(t: Frame, args: Args, span: Span, label: string): GroupBy {
		const by = args.labels('by', 0);
		const asIndex = args.bool('as_index', -1, true);
		const sort = args.bool('sort', -1, true);
		const dropna = args.bool('dropna', -1, true);
		const groupKeys = args.bool('group_keys', -1, true);
		if (args.has('level') || args.has('axis') || args.has('observed'))
			throw new TeachError('unsupported', 'this groupby() argument');
		args.done();
		if (!by.length) throw runtime('ValueError', 'No group keys passed!');
		for (const b of by)
			if (!t.columns.some((c) => c.name === b)) throw runtime('KeyError', pyRepr(b));
		const keys = by.map((b) => getColumn(t, b));
		noCategory(
			keys.map((c) => c.dtype),
			'groupby()'
		);
		const gb: GroupBy = {
			kind: 'groupby',
			frame: t,
			g: makeGrouping(t, keys, sort, dropna),
			selection: null,
			asIndex,
			...(!groupKeys && { noGroupKeys: true })
		};
		this.step({
			kind: 'group',
			span,
			label,
			names: by as string[],
			view: this.groupedView(gb, t.columns, [], 'groups', false),
			out: t
		});
		return gb;
	}

	/**
	 * The rows of a groupby, group after group (rows in no group last, dropped): the keys, then
	 * `cols` (read by the step), then `extra` columns (computed by it).
	 */
	private groupedView(
		gb: GroupBy,
		cols: Column[],
		extra: Column[] = [],
		order: 'groups' | 'table' = 'groups',
		read = true
	): View {
		const { frame: f, g } = gb;
		const keyNames = g.keys.map((c) => c.name);
		const rest = cols.filter((c) => !keyNames.includes(c.name));
		const shown = [...g.keys, ...rest, ...extra];
		const positions =
			order === 'groups'
				? [...g.members.flat(), ...g.rowGroup.flatMap((p, i) => (p < 0 ? [i] : []))]
				: f.index.map((_, i) => i);
		return {
			indexName: f.indexName,
			...(f.indexDtype && { indexDtype: f.indexDtype }),
			columns: [
				...g.keys.map((c) => ({ name: c.name, dtype: c.dtype, role: 'group' as const })),
				...rest.map((c) => ({
					name: c.name,
					dtype: c.dtype,
					...(read && { role: 'used' as const })
				})),
				...extra.map((c) => ({ name: c.name, dtype: c.dtype, role: 'new' as const }))
			],
			rows: positions.map((i) => ({
				id: f.ids[i],
				label: f.index[i],
				cells: shown.map((c) => c.values[i]),
				...(g.rowGroup[i] >= 0 ? { group: g.rowGroup[i] } : { state: 'dropped' as const })
			}))
		};
	}

	/** `g["kg"]`, `g[["kg", "grade"]]` or `g.kg`: the columns to aggregate; the groups stay. */
	private groupSelect(gb: GroupBy, names: string | string[], span: Span, spine: boolean): GroupBy {
		const list = typeof names === 'string' ? [names] : names;
		for (const n of list)
			if (!gb.frame.columns.some((c) => c.name === n))
				throw runtime(
					'KeyError',
					typeof names === 'string'
						? `'Column not found: ${n}'`
						: `"Columns not found: ${pyRepr(n)}"`
				);
		const out: GroupBy = { ...gb, selection: names };
		if (spine)
			this.step({
				kind: 'columns',
				span,
				label: this.text(span),
				op: 'groupby',
				names: list,
				view: this.groupedView(gb, this.groupValueColumns(out)),
				out: gb.frame
			});
		return out;
	}

	/** The columns an aggregation runs on: the selection, else every column that isn't a key. */
	private groupValueColumns(gb: GroupBy): Column[] {
		if (typeof gb.selection === 'string') return [getColumn(gb.frame, gb.selection)];
		if (gb.selection) return gb.selection.map((n) => getColumn(gb.frame, n));
		const keyNames = gb.g.keys.map((c) => c.name);
		return gb.frame.columns.filter((c) => !keyNames.includes(c.name));
	}

	/**
	 * One row per group: the keys as the index (several keys: a MultiIndex), or with as_index=False
	 * as columns in front of a fresh 0, 1, 2, … index.
	 */
	private groupResult(
		gb: GroupBy,
		cols: Column[],
		asSeries: string | null | false
	): Frame | Series {
		const { g } = gb;
		const n = g.groupKeys.length;
		const ids = Array.from({ length: n }, (_, i) => i);
		const levels = this.keyLevels(gb);
		const keyDtype = (_: Column, k: number) => levels[k].dtype;
		if (!gb.asIndex) {
			const keyCols = g.keys.map((c, k) => ({
				name: c.name,
				dtype: keyDtype(c, k),
				values: g.groupKeys.map((key) => key[k])
			}));
			const clash = cols.find((c) => keyCols.some((k) => k.name === c.name));
			if (clash)
				throw new TeachError('unsupported', `a result column named like a key (${clash.name})`);
			return { kind: 'frame', index: ids, ids, columns: [...keyCols, ...cols] };
		}
		const index =
			g.keys.length === 1 ? g.groupKeys.map((key) => key[0]) : g.groupKeys.map((key) => [...key]);
		const idx =
			g.keys.length === 1
				? { indexName: g.keys[0].name, indexDtype: keyDtype(g.keys[0], 0) }
				: { levels };
		if (asSeries !== false) {
			const c = cols[0];
			return {
				kind: 'series',
				name: asSeries,
				dtype: c.dtype,
				index,
				ids,
				values: c.values,
				...idx
			};
		}
		return { kind: 'frame', index, ids, columns: cols, ...idx };
	}

	/** A method of a groupby object: an aggregation, agg, transform or filter. */
	private groupCall(e: Expr & { type: 'call' }, name: string, gb: GroupBy, env: Env): Val {
		const attrE = e.func as Expr & { type: 'attr' };
		const span = { start: attrE.nameSpan.start - 1, end: e.span.end };
		const label = this.text(span);
		if (name === 'filter') return this.groupFilter(e, gb, env, span, label);
		if (name === 'apply') return this.groupApply(e, gb, env, span, label);
		if (name === 'agg' || name === 'aggregate') return this.groupAgg(e, gb, env, span, label);
		const args = new Args(this, e, env, name);
		if (name === 'transform') return this.groupTransform(gb, args, span, label);
		if (name === 'shift' || name === 'diff') return this.groupShift(gb, name, args, span, label);
		if (name === 'cumsum' || name === 'cummax' || name === 'cummin')
			return this.groupCumulative(gb, name, args, span, label);
		return this.groupAggregate(gb, name as AggFunc, args, span, label);
	}

	/** `g.sum()`, `g.mean()`, `g.size()`, …: one value per group and column. */
	private groupAggregate(gb: GroupBy, fn: AggFunc, args: Args, span: Span, label: string): Val {
		const takesNumericOnly = !['count', 'size', 'nunique'].includes(fn);
		const numericOnly = takesNumericOnly ? args.bool('numeric_only', -1, false) : false;
		args.done();
		const series = typeof gb.selection === 'string';
		let cols = this.groupValueColumns(gb);
		if (numericOnly) cols = cols.filter((c) => isNumeric(c.dtype) || c.dtype === 'bool');
		let out: Frame | Series;
		let used = cols;
		if (fn === 'size') {
			used = [];
			const size = { name: 'size', ...aggregate('size', gb.g.keys[0], gb.g.members) };
			out = this.groupResult(
				gb,
				[size],
				gb.asIndex ? (series ? (gb.selection as string) : null) : false
			);
		} else {
			const results = cols.map((c) => ({ name: c.name, ...aggregate(fn, c, gb.g.members) }));
			out = this.groupResult(gb, results, series && gb.asIndex ? (gb.selection as string) : false);
		}
		this.step({
			kind: 'aggregate',
			span,
			label,
			op: fn,
			names: used.map((c) => c.name),
			view: this.groupedView(gb, used),
			out
		});
		return out;
	}

	/**
	 * `agg("mean")`, `agg(["mean", "max"])` (one column per function), `agg({"kg": "sum"})`, and
	 * named aggregation: `agg(total=("kg", "sum"))` (on a SeriesGroupBy: `agg(total="sum")`).
	 * Each function can also be a lambda, called once per group with the group's values.
	 */
	private groupAgg(
		e: Expr & { type: 'call' },
		gb: GroupBy,
		env: Env,
		span: Span,
		label: string
	): Val {
		const series = typeof gb.selection === 'string';
		// The arguments are read here, not by Args: a list, dict or tuple in them may hold lambdas.
		const funcE = e.args[0] ?? e.kwargs.find((k) => k.name === 'func')?.value;
		if (e.args.length > 1 || (e.args.length && e.kwargs.some((k) => k.name === 'func')))
			throw new TeachError('unsupported', 'agg() with more than one function argument');
		const func = funcE && this.funcSpec(funcE, env);
		const namedE = e.kwargs.filter((k) => k.name !== 'func');
		const namedVals = new Map(namedE.map((k) => [k.name, this.funcSpec(k.value, env)]));
		const named = namedE.map((k) => k.name);
		const fnOf = (v: Value | Val): GroupFunc => {
			if (typeof v === 'object' && v !== null) {
				if (v.kind === 'lambda') return oneArg(v);
				if (v.kind !== 'scalar') throw new TeachError('unsupported', `agg() with a ${typeName(v)}`);
				v = v.value;
			}
			if (typeof v === 'string' && isAggFunc(v)) return v;
			if (typeof v === 'string' && !GROUP_KNOWN.includes(v))
				throw runtime('AttributeError', `'${groupTypeName(gb)}' object has no attribute '${v}'`);
			throw new TeachError('unsupported', `agg(${pyRepr(v)})`);
		};
		// [output name, function, column]
		let specs: [string, GroupFunc, Column][];
		if (func && named.length)
			throw new TeachError('unsupported', 'agg() with a function and names');
		if (func?.kind === 'scalar') {
			return this.groupAggregate(
				gb,
				fnOf(func.value) as AggFunc,
				new Args(this, { ...e, args: [], kwargs: [] }, new Map(), 'agg'),
				span,
				label
			);
		}
		if (func?.kind === 'lambda') {
			// one call per group and column; the results keep the columns' names
			const f = oneArg(func);
			const cols = this.groupValueColumns(gb);
			const results = cols.map((c) => ({ name: c.name, ...this.aggLambda(f, c, gb) }));
			const out = this.groupResult(
				gb,
				results,
				series && gb.asIndex ? (gb.selection as string) : false
			);
			this.step({
				kind: 'aggregate',
				span,
				label,
				op: 'lambda',
				names: cols.map((c) => c.name),
				view: this.groupedView(gb, cols),
				out
			});
			return out;
		}
		if (func?.kind === 'list') {
			if (!series)
				throw new TeachError(
					'unsupported',
					'a list of functions on a DataFrameGroupBy (gives a column MultiIndex)'
				);
			const col = this.groupValueColumns(gb)[0];
			const items = func.items;
			// pandas numbers the lambdas of a list with more than one function: <lambda_0>, …
			let lambdas = 0;
			specs = items.map((v) => {
				const fn = fnOf(v);
				const name =
					typeof fn !== 'string'
						? items.length > 1
							? `<lambda_${lambdas++}>`
							: '<lambda>'
						: String(v);
				return [name, fn, col];
			});
		} else if (func?.kind === 'dict') {
			if (series) throw new TeachError('unsupported', 'a dict in SeriesGroupBy.agg()');
			specs = func.entries.map(([k, v]) => {
				if (typeof k.value !== 'string')
					throw new TeachError('unsupported', 'a column name that is not text');
				const col = gb.frame.columns.find((c) => c.name === k.value);
				if (!col) throw runtime('KeyError', `"Column(s) [${pyRepr(k.value)}] do not exist"`);
				return [k.value, fnOf(v), col];
			});
		} else if (!func && named.length) {
			specs = named.map((n) => {
				const v = namedVals.get(n)!;
				if (series) {
					if (v.kind !== 'scalar' && v.kind !== 'lambda')
						throw new TeachError('unsupported', `${n}= that is not a function name`);
					return [n, fnOf(v), this.groupValueColumns(gb)[0]];
				}
				const items = v.kind === 'tuple' ? v.items : [];
				if (items.length !== 2 || typeof items[0] !== 'string')
					throw runtime('TypeError', `Must provide 'func' or tuples of '(column, aggfunc).`);
				const col = gb.frame.columns.find((c) => c.name === items[0]);
				if (!col) throw runtime('KeyError', `"Column(s) [${pyRepr(items[0])}] do not exist"`);
				return [n, fnOf(items[1]), col];
			});
		} else if (!func) {
			throw runtime('TypeError', `Must provide 'func' or tuples of '(column, aggfunc).`);
		} else throw new TeachError('unsupported', `agg() with a ${typeName(func as Val)}`);
		const results = specs.map(([name, fn, col]) => ({
			name,
			...(typeof fn === 'string' ? aggregate(fn, col, gb.g.members) : this.aggLambda(fn, col, gb))
		}));
		const out = this.groupResult(gb, results, false);
		const used = [...new Set(specs.map((x) => x[2]))];
		this.step({
			kind: 'aggregate',
			span,
			label,
			op: 'agg',
			names: used.map((c) => c.name),
			view: this.groupedView(gb, used),
			out
		});
		return out;
	}

	/** An argument of agg: a list, dict or tuple may hold lambdas next to function names. */
	private funcSpec(e: Expr, env: Env): FuncSpec {
		const item = (x: Expr): Value | Lambda => {
			const v = this.eval(x, env, false);
			if (v.kind === 'lambda') return v;
			return this.literal(v, x);
		};
		if (e.type === 'list') return { kind: 'list', items: e.items.map(item) };
		if (e.type === 'tuple') return { kind: 'tuple', items: e.items.map(item) };
		if (e.type === 'dict')
			return {
				kind: 'dict',
				entries: e.entries.map(({ key, value }) => {
					const k = this.eval(key, env, false);
					if (k.kind !== 'scalar')
						throw new TeachError('unsupported', 'a dict of other than single values');
					return [k, item(value)];
				})
			};
		const v = this.eval(e, env, false);
		if (v.kind === 'list' || v.kind === 'tuple' || v.kind === 'dict')
			throw new TeachError('unsupported', `agg() with a ${typeName(v)} from a variable`);
		return v;
	}

	/**
	 * A lambda in agg: called once per group with the group's values of `col` (a Series), it must
	 * return one value. The dtype is inferred from the results, as pandas does (not kept from `col`).
	 */
	private aggLambda(f: Lambda, col: Column, gb: GroupBy): { dtype: Dtype; values: Value[] } {
		const s = columnSeries(gb.frame, col);
		const results = gb.g.members.map((rows) => {
			const r = this.callLambda(f, takeRows(s, rows));
			if (r.kind === 'series' || r.kind === 'frame') {
				if (r.index.length === 1)
					throw new TeachError('unsupported', 'an agg function that returns one row');
				throw runtime('ValueError', 'Must produce aggregated value');
			}
			if (r.kind !== 'scalar')
				throw new TeachError('unsupported', `an agg function that returns a ${typeName(r)}`);
			return r;
		});
		return { dtype: resultsDtype(results), values: results.map((r) => r.value) };
	}

	/**
	 * `g.apply(lambda g: …)`: calls the function once per group with the group's rows (a DataFrame
	 * without the key columns; on a SeriesGroupBy the column's values) and combines what it returns:
	 * one value per group → a Series on the group keys; a Series with the same labels in every group
	 * → a DataFrame with those labels as columns (DataFrameGroupBy); otherwise the returned tables
	 * stacked, each row's label with its group key in front (`group_keys=False`: without; and if
	 * every result kept its group's rows, back in the table's order).
	 */
	private groupApply(
		e: Expr & { type: 'call' },
		gb: GroupBy,
		env: Env,
		span: Span,
		label: string
	): Frame | Series {
		const args = new Args(this, e, env, 'apply');
		const func = args.val('func', 0);
		if (args.optBool('include_groups', -1) === true)
			throw runtime('ValueError', 'include_groups=True is no longer allowed.');
		args.done();
		if (!func) throw runtime('TypeError', `apply() missing 1 required positional argument: 'func'`);
		if (func.kind !== 'lambda')
			throw new TeachError('unsupported', 'apply() with other than a lambda');
		if (!gb.asIndex) throw new TeachError('unsupported', 'apply() with as_index=False');
		const f = oneArg(func);
		const frame = gb.frame;
		const keyNames = gb.g.keys.map((c) => c.name);
		const target: Frame | Series =
			typeof gb.selection === 'string'
				? columnSeries(frame, getColumn(frame, gb.selection))
				: gb.selection
					? selectColumns(
							frame,
							gb.selection.filter((n) => !keyNames.includes(n))
						)
					: { ...frame, columns: frame.columns.filter((c) => !keyNames.includes(c.name)) };
		const cols = target.kind === 'series' ? [getColumn(frame, target.name!)] : target.columns;
		const groups = gb.g.members.map((rows) => takeRows(target, rows));
		const results = groups.map((g) => this.callLambda(f, g));
		const n = results.length;
		const view = this.groupedView(gb, cols);
		const finish = (out: Frame | Series, op: string, outGroups: number[]) => {
			this.step({
				kind: 'apply',
				span,
				label,
				op,
				view,
				out,
				outGroups,
				...(target.kind === 'series' && { names: [target.name!] })
			});
			return out;
		};
		if (!n) throw new TeachError('unsupported', 'apply() on no groups');
		const asSeries = typeof gb.selection === 'string' ? gb.selection : null;
		// one value per group
		if (results.every((r) => r.kind === 'scalar')) {
			const rs = results as Scalar[];
			const out = this.groupResult(
				gb,
				[{ name: asSeries ?? '', dtype: resultsDtype(rs), values: rs.map((r) => r.value) }],
				asSeries
			);
			return finish(
				out,
				'value',
				rs.map((_, i) => i)
			);
		}
		const kinds = new Set(results.map((r) => r.kind));
		if (kinds.size !== 1 || !(kinds.has('series') || kinds.has('frame')))
			throw new TeachError(
				'unsupported',
				'an apply function that returns different kinds of results'
			);
		const parts = results as (Frame | Series)[];
		if (parts.some((p) => p.levels))
			throw new TeachError('unsupported', 'an apply function that returns a MultiIndex');
		const sameLabels = (a: Label[], b: Label[]) =>
			a.length === b.length && a.every((x, i) => x === b[i]);
		// DataFrameGroupBy, every group a Series with the same labels: the labels become the columns
		if (
			kinds.has('series') &&
			asSeries === null &&
			parts.every((p) => sameLabels(p.index, parts[0].index))
		) {
			const ss = parts as Series[];
			const labels = ss[0].index;
			if (!labels.every((l) => typeof l === 'string'))
				throw new TeachError('unsupported', 'columns that are not text');
			// numpy stacks the values: numbers and bools share one dtype; anything else is object
			const basic = ss.every((x) => isNumeric(x.dtype) || x.dtype === 'bool');
			if (!basic)
				throw new TeachError('unsupported', 'stacking Series of mixed types (an object row)');
			const dtype = ss.map((x) => x.dtype).reduce(stackDtype);
			const columns = labels.map((l, j) => ({
				name: l as string,
				dtype,
				values: ss.map((x) => castTo(x.values[j], dtype))
			}));
			const out = this.groupResult(gb, columns, false) as Frame;
			const names = new Set(ss.map((x) => x.name));
			if (names.size === 1 && [...names][0] !== null) out.columnsName = [...names][0];
			return finish(
				out,
				'columns',
				ss.map((_, i) => i)
			);
		}
		// stacked: the rows of every result, group after group
		const outGroups = parts.flatMap((p, k) => p.index.map(() => k));
		const index = parts.flatMap((p) => p.index);
		const rowIds = parts.flatMap((p) => p.ids);
		const ids = new Set(rowIds).size === rowIds.length ? rowIds : rowIds.map((_, i) => i);
		const indexNames = new Set(parts.map((p) => p.indexName ?? null));
		const innerName = indexNames.size === 1 ? [...indexNames][0] : null;
		let labels: Label[] = index;
		let shape: Pick<Frame, 'levels' | 'indexName' | 'indexDtype'> = {
			...(innerName !== null && { indexName: innerName }),
			...(parts[0].indexDtype && { indexDtype: parts[0].indexDtype })
		};
		let order = index.map((_, i) => i);
		let op = 'stack';
		if (!gb.noGroupKeys) {
			// the group's key (one value per key) in front of each row's own label
			const levels = this.keyLevels(gb);
			const innerDtype =
				parts[0].indexDtype ?? (index.every((l) => typeof l === 'string') ? 'str' : 'int64');
			labels = index.map((l, i) => [...gb.g.groupKeys[outGroups[i]], l as Value]);
			shape = { levels: [...levels, { name: innerName, dtype: innerDtype }] };
		} else {
			// group_keys=False: the rows' own labels; if every result kept its group's rows (same
			// labels, same order), pandas puts the rows back in the table's order
			op = 'flat';
			const kept = parts.every((p, k) => sameLabels(p.index, groups[k].index));
			if (kept) {
				op = 'restore';
				// result row `at` is row members[k][j] of the table
				let at = 0;
				order = gb.g.members
					.flatMap((rows) => rows.map((r) => ({ r, at: at++ })))
					.sort((a, b) => a.r - b.r)
					.map((x) => x.at);
			}
		}
		const pick = <T>(xs: T[]) => order.map((i) => xs[i]);
		if (kinds.has('series')) {
			const ss = parts as Series[];
			const names = new Set(ss.map((x) => x.name));
			const name = asSeries ?? (names.size === 1 ? [...names][0] : null);
			const dtype = ss.map((x) => x.dtype).reduce(commonDtype);
			const out: Series = {
				kind: 'series',
				name,
				dtype,
				index: pick(labels),
				ids: pick(ids),
				values: pick(ss.flatMap((x) => x.values)),
				...shape
			};
			return finish(out, op, pick(outGroups));
		}
		const stacked = concat(parts as Frame[], true).frame;
		const out: Frame = {
			kind: 'frame',
			index: pick(labels),
			ids: pick(ids),
			columns: stacked.columns.map((c) => ({ ...c, values: pick(c.values) })),
			...shape
		};
		return finish(out, op, pick(outGroups));
	}

	/** The levels of a groupby result's index: one per key (an int key with NaN turns float). */
	private keyLevels(gb: GroupBy): Level[] {
		const { g } = gb;
		return g.keys.map((c, k) => {
			const na = g.groupKeys.some((key) => key[k] === null);
			const dtype =
				na && c.dtype === 'int64' ? 'float64' : na && c.dtype === 'bool' ? 'object' : c.dtype;
			return { name: c.name, dtype };
		});
	}

	/** `g["kg"].transform("mean")`: every row gets its group's value; the rows stay where they are. */
	private groupTransform(gb: GroupBy, args: Args, span: Span, label: string): Frame | Series {
		const func = args.val('func', 0);
		args.done();
		if (func?.kind !== 'scalar' || typeof func.value !== 'string')
			throw new TeachError('unsupported', 'transform() with other than a function name');
		const fn = func.value;
		if (!isAggFunc(fn)) throw new TeachError('unsupported', `transform(${pyRepr(fn)})`);
		const f = gb.frame;
		const cols = fn === 'size' ? [gb.g.keys[0]] : this.groupValueColumns(gb);
		const results = cols.map((c) => ({
			name: fn === 'size' ? 'size' : c.name,
			...transformColumn(fn, c, gb.g)
		}));
		let out: Frame | Series;
		if (typeof gb.selection === 'string' || fn === 'size') {
			const r = results[0];
			const name =
				fn === 'size' ? (typeof gb.selection === 'string' ? gb.selection : null) : r.name;
			out = { ...series(name, r.dtype, f.index, f.ids, r.values), indexName: f.indexName };
		} else
			out = { kind: 'frame', index: f.index, indexName: f.indexName, ids: f.ids, columns: results };
		if (out.indexName === undefined) delete out.indexName;
		const extra = results.map((r) => ({ ...r, name: `${r.name} → ${fn}` }));
		this.step({
			kind: 'transform',
			span,
			label,
			op: fn,
			view: this.groupedView(gb, fn === 'size' ? [] : cols, extra, 'table'),
			out
		});
		return out;
	}

	/** `g.filter(lambda g: …)`: keeps the rows of every group for which the function is True. */
	private groupFilter(
		e: Expr & { type: 'call' },
		gb: GroupBy,
		env: Env,
		span: Span,
		label: string
	): Frame | Series {
		const args = new Args(this, e, env, 'filter');
		const func = args.val('func', 0);
		if (args.has('dropna')) throw new TeachError('unsupported', 'filter(dropna=…)');
		args.done();
		if (func?.kind !== 'lambda')
			throw new TeachError('unsupported', 'filter() with other than a lambda');
		const f = gb.frame;
		const target: Frame | Series =
			typeof gb.selection === 'string'
				? columnSeries(f, getColumn(f, gb.selection))
				: gb.selection
					? selectColumns(f, gb.selection)
					: f;
		const verdicts = gb.g.members.map((rows) => {
			const r = this.callLambda(func, takeRows(target, rows));
			if (r.kind !== 'scalar')
				throw new TeachError('unsupported', `a filter function that returns a ${typeName(r)}`);
			if (typeof r.value !== 'boolean')
				throw runtime(
					'TypeError',
					`filter function returned a ${r.dtype === 'int64' ? 'int' : r.dtype === 'float64' ? 'float' : r.dtype}, but expected a scalar bool`
				);
			return r.value;
		});
		const keep = gb.g.rowGroup.map((p) => p >= 0 && verdicts[p]);
		const out = takeRows(
			target,
			keep.flatMap((k, i) => (k ? [i] : []))
		);
		const view = this.groupedView(gb, this.groupValueColumns(gb), [], 'table', false);
		view.rows.forEach((r, i) => {
			const p = gb.g.rowGroup[i];
			r.state = keep[i] ? 'kept' : 'dropped';
			if (p >= 0) r.verdict = verdicts[p];
		});
		this.step({ kind: 'groupfilter', span, label, view, out });
		return out;
	}

	// --- chapter 7: combining tables ---

	/** A frame argument, evaluated on the spine so the table gets its own step. */
	private frameArg(e: Expr | undefined, env: Env, what: string): Frame {
		if (!e) throw runtime('TypeError', `merge() missing 1 required positional argument: '${what}'`);
		const v = this.eval(e, env, true);
		if (v.kind !== 'frame')
			throw new TeachError('unsupported', `${what}= that is a ${typeName(v)} (use a DataFrame)`);
		return v;
	}

	/** `left.merge(right, …)` or `pd.merge(left, right, …)`. */
	private mergeCall(e: Expr & { type: 'call' }, env: Env, self: Frame | null): Frame {
		const n = self ? 1 : 2;
		const take = (name: string, pos: number) =>
			e.args[pos] ?? e.kwargs.find((k) => k.name === name)?.value;
		const left = self ?? this.frameArg(take('left', 0), env, 'left');
		const rightE = take('right', n - 1);
		const right = this.frameArg(rightE, env, 'right');
		const rest = {
			...e,
			args: e.args.slice(n),
			kwargs: e.kwargs.filter((k) => k.name !== 'left' && k.name !== 'right')
		};
		const args = new Args(this, rest, env, 'merge');
		const how = args.choice('how', 0, ['inner', 'left', 'right', 'outer', 'cross'], 'inner') as How;
		const on = args.has('on') ? args.labels('on', -1) : null;
		let leftOn = args.has('left_on') ? args.labels('left_on', -1) : null;
		let rightOn = args.has('right_on') ? args.labels('right_on', -1) : null;
		const suffixes = args.val('suffixes', -1);
		const indicator = args.val('indicator', -1);
		const validate = args.has('validate')
			? args.choice(
					'validate',
					-1,
					['one_to_one', '1:1', 'one_to_many', '1:m', 'many_to_one', 'm:1', 'many_to_many', 'm:m'],
					'many_to_many'
				)
			: null;
		const sort = args.bool('sort', -1, false);
		if (args.has('left_index') || args.has('right_index') || args.has('copy'))
			throw new TeachError('unsupported', 'merge() on the index (use set_index and join)');
		args.done();
		if (on && (leftOn || rightOn))
			throw runtime(
				'MergeError',
				'Can only pass argument "on" OR "left_on" and "right_on", not a combination of both.'
			);
		if (how === 'cross') {
			if (on || leftOn || rightOn)
				throw runtime(
					'MergeError',
					'Can not pass on, right_on, left_on or set right_index=True or left_index=True'
				);
			leftOn = rightOn = [];
		} else if (on) leftOn = rightOn = on;
		else if (leftOn || rightOn) {
			if (!leftOn || !rightOn)
				throw runtime('MergeError', 'Must pass right_on or right_index=True');
			if (leftOn.length !== rightOn.length)
				throw runtime('ValueError', 'len(right_on) must equal len(left_on)');
		} else {
			const common = left.columns
				.map((c) => c.name)
				.filter((name) => right.columns.some((c) => c.name === name));
			if (!common.length)
				throw runtime(
					'MergeError',
					'No common columns to perform merge on. Merge options: left_on=None, right_on=None, left_index=False, right_index=False'
				);
			leftOn = rightOn = common;
		}
		let sfx: [string | null, string | null] = ['_x', '_y'];
		if (suffixes) {
			const items = suffixes.kind === 'tuple' || suffixes.kind === 'list' ? suffixes.items : null;
			if (!items || items.length !== 2 || items.some((x) => x !== null && typeof x !== 'string'))
				throw new TeachError('unsupported', 'suffixes= other than two texts');
			sfx = items as [string | null, string | null];
		}
		let ind: string | null = null;
		if (indicator?.kind === 'scalar') {
			if (typeof indicator.value === 'string') ind = indicator.value;
			else if (indicator.value === true) ind = '_merge';
			else if (indicator.value !== false)
				throw new TeachError('unsupported', 'indicator= other than True/False or a name');
		} else if (indicator)
			throw new TeachError('unsupported', 'indicator= other than True/False or a name');
		const longValidate: Record<string, Validate> = {
			'1:1': 'one_to_one',
			'1:m': 'one_to_many',
			'm:1': 'many_to_one',
			'm:m': 'many_to_many'
		};
		const spec: MergeSpec = {
			how,
			leftOn: leftOn as string[],
			rightOn: rightOn as string[],
			suffixes: sfx,
			indicator: ind,
			validate: validate ? (longValidate[validate] ?? (validate as Validate)) : null,
			sort
		};
		const span = self
			? { start: (e.func as Expr & { type: 'attr' }).nameSpan.start - 1, end: e.span.end }
			: e.span;
		const res = merge(left, right, spec);
		this.mergeSteps(e, left, right, res, how, span, spec.leftOn, 'merge');
		return res.frame;
	}

	/**
	 * Two steps: `match` (the left table, how many right rows each row matches; rows that find none
	 * are lost in an inner or right merge) and `merge` (the result, rows coloured by key).
	 */
	private mergeSteps(
		e: Expr & { type: 'call' },
		left: Frame,
		right: Frame,
		res: ReturnType<typeof merge>,
		how: How,
		span: Span,
		leftKeys: string[],
		op: 'merge' | 'join',
		leftKeyColumn?: Column
	) {
		const rightOnly = res.pairs.filter(([i]) => i === null).length;
		const leftOnly = res.leftMatches.filter((m) => m === 0).length;
		const stats = {
			left: left.index.length,
			right: right.index.length,
			leftOnly,
			rightOnly,
			rows: res.frame.index.length
		};
		if (how !== 'cross') {
			const keyE = e.kwargs.find((k) => k.name === 'on' || k.name === 'left_on');
			const keySpan = keyE
				? { start: keyE.value.span.start - keyE.name.length - 1, end: keyE.value.span.end }
				: span;
			const view = frameView(left);
			const matches: Column = { name: 'matches', dtype: 'int64', values: res.leftMatches };
			if (leftKeyColumn) {
				view.columns.push({ name: leftKeyColumn.name, dtype: leftKeyColumn.dtype, role: 'join' });
				view.rows.forEach((r, i) => r.cells.push(leftKeyColumn.values[i]));
			}
			for (const c of view.columns) if (leftKeys.includes(c.name)) c.role = 'join';
			view.columns.push({ name: matches.name, dtype: 'int64', role: 'new' });
			view.rows.forEach((r, i) => {
				r.cells.push(res.leftMatches[i]);
				const lost = res.leftMatches[i] === 0 && (how === 'inner' || how === 'right');
				r.state = lost ? 'dropped' : 'kept';
			});
			this.step({
				kind: 'match',
				span: keySpan,
				label: keyE ? this.text(keySpan) : 'matches',
				op: how,
				view,
				out: left,
				merge: stats
			});
		}
		const view = frameView(res.frame);
		for (const c of view.columns) {
			if (res.keyColumns.includes(c.name)) c.role = 'join';
			else if (res.rightColumns.includes(c.name)) c.role = 'new';
		}
		view.rows.forEach((r, i) => (r.group = res.keyGroup[i]));
		this.step({
			kind: 'merge',
			span,
			label: this.text(span),
			op: op === 'join' ? 'join' : how,
			view,
			out: res.frame,
			merge: stats
		});
	}

	/**
	 * `left.join(right, on=…, how=…)`: a merge with the right table's index as its key. The result
	 * keeps the left table's index labels.
	 */
	private joinCall(e: Expr & { type: 'call' }, env: Env, left: Frame): Frame {
		const otherE = e.args[0] ?? e.kwargs.find((k) => k.name === 'other')?.value;
		const right = this.frameArg(otherE, env, 'other');
		const rest = {
			...e,
			args: e.args.slice(1),
			kwargs: e.kwargs.filter((k) => k.name !== 'other')
		};
		const args = new Args(this, rest, env, 'join');
		const on = args.has('on') ? args.labels('on', 0) : null;
		const how = args.choice('how', 1, ['left', 'inner'], 'left') as How;
		const lsuffix = args.has('lsuffix') ? args.str('lsuffix', 2) : '';
		const rsuffix = args.has('rsuffix') ? args.str('rsuffix', 3) : '';
		if (args.has('sort') || args.has('validate'))
			throw new TeachError('unsupported', 'this join() argument');
		args.done();
		if (right.levels || left.levels)
			throw new TeachError('unsupported', 'join() with a MultiIndex');
		if (on && on.length !== 1) throw new TeachError('unsupported', 'join() on several columns');
		const LK = '\u0000left';
		const RK = '\u0000right';
		const lkey: Column = on
			? { ...getColumn(left, on[0]), name: LK }
			: {
					name: LK,
					dtype: left.indexDtype ?? inferDtype(left.index as Value[]),
					values: left.index as Value[]
				};
		const rkey: Column = {
			name: RK,
			dtype: right.indexDtype ?? inferDtype(right.index as Value[]),
			values: right.index as Value[]
		};
		const L: Frame = { ...left, columns: [...left.columns, lkey] };
		const R: Frame = { ...right, columns: [...right.columns, rkey] };
		const res = merge(L, R, {
			how,
			leftOn: [LK],
			rightOn: [RK],
			suffixes: [lsuffix || null, rsuffix || null],
			indicator: null,
			validate: null,
			sort: false,
			looseKeys: true
		});
		const columns = res.frame.columns.filter((c) => c.name !== LK && c.name !== RK);
		const index = res.pairs.map(([i]) => left.index[i!]);
		const frame: Frame = { ...res.frame, index, columns };
		if (left.indexName) frame.indexName = left.indexName;
		if (left.indexDtype) frame.indexDtype = left.indexDtype;
		const out = { ...res, frame, keyColumns: on ? [on[0] as string] : [] };
		const span = { start: (e.func as Expr & { type: 'attr' }).nameSpan.start - 1, end: e.span.end };
		this.mergeSteps(e, left, right, out, how, span, on ? [on[0] as string] : [], 'join');
		return frame;
	}

	/** `pd.concat([a, b], ignore_index=…)`: the rows of every frame, one after the other. */
	private concatCall(e: Expr & { type: 'call' }, env: Env): Frame {
		const listE = e.args[0] ?? e.kwargs.find((k) => k.name === 'objs')?.value;
		if (!listE || (listE.type !== 'list' && listE.type !== 'tuple'))
			throw new TeachError('unsupported', 'concat() of other than a list of DataFrames');
		const frames = listE.items.map((x) => {
			const v = this.eval(x, env, true);
			if (v.kind !== 'frame') throw new TeachError('unsupported', `concat() of a ${typeName(v)}`);
			return v;
		});
		const rest = { ...e, args: e.args.slice(1), kwargs: e.kwargs.filter((k) => k.name !== 'objs') };
		const args = new Args(this, rest, env, 'concat');
		const ignoreIndex = args.bool('ignore_index', -1, false);
		if (args.has('axis') || args.has('join') || args.has('keys'))
			throw new TeachError('unsupported', 'this concat() argument');
		args.done();
		if (!frames.length) throw runtime('ValueError', 'No objects to concatenate');
		const { frame, part } = concat(frames, ignoreIndex);
		const view = frameView(frame);
		view.rows.forEach((r, i) => (r.group = part[i]));
		this.step({
			kind: 'concat',
			span: e.span,
			label: this.text(e.span),
			names: [],
			view,
			out: frame
		});
		return frame;
	}

	/** `set_index("col")`: the column becomes the index (several columns: a MultiIndex). */
	private setIndex(t: Frame, args: Args, span: Span, label: string): Frame {
		const keys = args.labels('keys', 0);
		const drop = args.bool('drop', 1, true);
		if (args.has('append') || args.has('inplace') || args.has('verify_integrity') || !drop)
			throw new TeachError('unsupported', 'this set_index() argument');
		args.done();
		const missing = keys.filter((k) => !t.columns.some((c) => c.name === k));
		if (missing.length)
			throw runtime('KeyError', `"None of [${missing.map(pyRepr).join(', ')}] are in the columns"`);
		const cols = keys.map((k) => getColumn(t, k));
		const out: Frame = {
			kind: 'frame',
			index:
				cols.length === 1 ? cols[0].values : t.index.map((_, i) => cols.map((c) => c.values[i])),
			ids: t.ids,
			columns: t.columns.filter((c) => !keys.includes(c.name))
		};
		if (cols.length === 1) {
			out.indexName = cols[0].name;
			out.indexDtype = cols[0].dtype;
		} else out.levels = cols.map((c) => ({ name: c.name, dtype: c.dtype }));
		this.step({
			kind: 'set_index',
			span,
			label,
			names: keys as string[],
			view: frameView(out),
			out
		});
		return out;
	}

	// --- chapter 8: reshaping ---

	/** melt / pivot / pivot_table / stack on a frame, unstack on a Series: one reshape step. */
	private reshape(
		name: 'melt' | 'pivot' | 'pivot_table' | 'stack' | 'unstack',
		t: Frame | Series,
		args: Args,
		span: Span,
		label: string
	): Frame | Series {
		const col = (f: Frame, n: Label) => getColumn(f, n);
		let out: Frame | Series;
		let group: number[] | undefined;
		const names: string[] = [];
		const optName = (n: string, pos: number) => {
			const v = args.val(n, pos);
			if (v === undefined || (v.kind === 'scalar' && v.value === null)) return null;
			if (v.kind === 'scalar' && typeof v.value === 'string') return v.value;
			throw new TeachError('unsupported', `${n}= that is not one column name`);
		};
		const fillValue = () => {
			const v = args.val('fill_value', -1);
			if (v === undefined || (v.kind === 'scalar' && v.value === null)) return undefined;
			if (v.kind !== 'scalar')
				throw new TeachError('unsupported', 'fill_value= that is not a value');
			return v.value;
		};
		switch (name) {
			case 'melt': {
				const f = t as Frame;
				const idVars =
					args.has('id_vars') || args.val('id_vars', 0) ? args.labels('id_vars', 0) : [];
				const valueVars = args.has('value_vars') ? args.labels('value_vars', 1) : null;
				const varName = optName('var_name', 2);
				const valueName = optName('value_name', 3) ?? 'value';
				if (args.has('ignore_index') || args.has('col_level'))
					throw new TeachError('unsupported', 'this melt() argument');
				args.done();
				const r = melt(f, idVars as string[], valueVars as string[] | null, varName, valueName);
				out = r.frame;
				group = r.part;
				names.push(...r.frame.columns.slice(-2).map((c) => c.name));
				break;
			}
			case 'pivot': {
				const f = t as Frame;
				const index = optName('index', -1);
				const columns = optName('columns', -1);
				const values = optName('values', -1);
				args.done();
				if (!columns)
					throw runtime(
						'TypeError',
						"DataFrame.pivot() missing 1 required keyword-only argument: 'columns'"
					);
				if (!index || !values)
					throw new TeachError(
						'unsupported',
						'pivot() without index= and values= (gives a column MultiIndex)'
					);
				out = pivot(f, col(f, index), col(f, columns), col(f, values));
				break;
			}
			case 'pivot_table': {
				const f = t as Frame;
				const values = optName('values', 0);
				const index = optName('index', 1);
				const columns = optName('columns', 2);
				const aggV = args.val('aggfunc', 3);
				const fill = fillValue();
				for (const a of ['margins', 'dropna', 'margins_name', 'observed', 'sort'])
					if (args.has(a)) throw new TeachError('unsupported', `pivot_table(${a}=…)`);
				args.done();
				if (!index || !values)
					throw new TeachError(
						'unsupported',
						'pivot_table() without one index= and one values= column'
					);
				let fn: AggFunc = 'mean';
				if (aggV) {
					if (aggV.kind !== 'scalar' || typeof aggV.value !== 'string' || !isAggFunc(aggV.value))
						throw new TeachError('unsupported', 'aggfunc= other than a function name');
					fn = aggV.value;
				}
				const r = pivotTable(
					f,
					col(f, index),
					columns ? col(f, columns) : null,
					col(f, values),
					fn,
					fill
				);
				out = r.frame;
				break;
			}
			case 'stack':
				if (args.has('level') || args.has('dropna') || args.has('future_stack') || args.has('sort'))
					throw new TeachError('unsupported', 'this stack() argument');
				args.done();
				out = stack(t as Frame);
				break;
			case 'unstack': {
				if (args.has('level')) throw new TeachError('unsupported', 'unstack(level=…)');
				const fill = fillValue();
				args.done();
				out = unstack(t as Series, fill);
				break;
			}
		}
		const view = valueView(out)!;
		if (group) view.rows.forEach((r, i) => (r.group = group[i]));
		for (const c of view.columns) if (names.includes(c.name)) c.role = 'new';
		this.step({ kind: 'reshape', span, label, op: name, names, view, out });
		return out;
	}

	/** `pd.crosstab(a, b)`: counts of every pair of values. */
	private crosstabCall(e: Expr & { type: 'call' }, env: Env): Frame {
		const args = new Args(this, e, env, 'crosstab');
		const a = args.val('index', 0);
		const b = args.val('columns', 1);
		for (const x of ['values', 'aggfunc', 'margins', 'normalize', 'dropna', 'rownames', 'colnames'])
			if (args.has(x)) throw new TeachError('unsupported', `crosstab(${x}=…)`);
		args.done();
		if (a?.kind !== 'series' || b?.kind !== 'series')
			throw new TeachError('unsupported', 'crosstab() of other than two Series');
		if (a.index.length !== b.index.length || a.index.some((l, i) => l !== b.index[i]))
			throw new TeachError('unsupported', 'crosstab() of Series with different indexes');
		const out = crosstab(a, b);
		this.step({
			kind: 'reshape',
			span: e.span,
			label: this.text(e.span),
			op: 'crosstab',
			view: frameView(out),
			out
		});
		return out;
	}

	private assign(t: Frame, e: Expr & { type: 'call' }, env: Env, span: Span, label: string): Val {
		if (e.args.length)
			throw runtime('TypeError', 'DataFrame.assign() takes 1 positional argument but 2 were given');
		let out: Frame = t;
		const added: string[] = [];
		for (const { name, value } of e.kwargs) {
			let v = this.eval(value, env, false);
			if (v.kind === 'lambda') {
				const inner = new Map(v.env);
				if (v.params.length !== 1)
					throw new TeachError('unsupported', 'a lambda with other than one parameter');
				inner.set(v.params[0], out);
				v = this.eval(v.body, inner, false);
			}
			let col: Column;
			if (v.kind === 'series') {
				if (v.index.length !== out.index.length || v.index.some((l, i) => l !== out.index[i]))
					throw new TeachError('unsupported', 'a Series with a different index (pandas aligns it)');
				col = { name, dtype: v.dtype, values: v.values };
			} else if (v.kind === 'scalar') {
				col = { name, dtype: v.dtype, values: out.index.map(() => v.value) };
			} else if (v.kind === 'list') {
				if (v.items.length !== out.index.length)
					throw runtime(
						'ValueError',
						`Length of values (${v.items.length}) does not match length of index (${out.index.length})`
					);
				const dt = new Set(v.items.map(literalDtype));
				const dtype: Dtype =
					dt.size === 1
						? [...dt][0]
						: [...dt].every((d) => d === 'int64' || d === 'float64')
							? 'float64'
							: 'object';
				col = { name, dtype, values: v.items };
			} else throw new TeachError('unsupported', `assigning a ${typeName(v)}`);
			const i = out.columns.findIndex((c) => c.name === name);
			const columns = [...out.columns];
			if (i >= 0) columns[i] = col;
			else columns.push(col);
			out = { ...out, columns };
			added.push(name);
		}
		const view = frameView(out);
		for (const c of view.columns) if (added.includes(c.name)) c.role = 'new';
		this.step({ kind: 'assign', span, label, names: added, view, out });
		return out;
	}
	// --- chapter 9: time series ---

	/** `pd.read_csv("readings.csv", parse_dates=[…], index_col=…)`: a table, as pandas reads it. */
	private readCsv(e: Expr & { type: 'call' }, env: Env, spine: boolean): Frame {
		const args = new Args(this, e, env, 'read_csv');
		const file = args.str('filepath_or_buffer', 0);
		const parseDates = args.has('parse_dates') ? args.labels('parse_dates', -1) : [];
		const indexCol = args.optStr('index_col', -1);
		args.done();
		const name = file.replace(/\.csv$/, '');
		const table = file.endsWith('.csv') ? this.tables.get(name) : undefined;
		if (!table)
			throw runtime('FileNotFoundError', `[Errno 2] No such file or directory: '${file}'`);
		let out: Frame = table;
		for (const p of parseDates) {
			const c = out.columns.find((x) => x.name === p);
			if (!c) throw runtime('ValueError', `Missing column provided to 'parse_dates': '${p}'`);
			if (c.dtype !== 'str')
				throw new TeachError('unsupported', `parse_dates on a ${c.dtype} column`);
			const parsed: Column = { name: c.name, dtype: DT, values: parseDateTexts(c.values) };
			out = { ...out, columns: out.columns.map((x) => (x === c ? parsed : x)) };
		}
		if (indexCol !== null) {
			const c = out.columns.find((x) => x.name === indexCol);
			if (!c) throw runtime('ValueError', `Index ${indexCol} invalid`);
			out = {
				kind: 'frame',
				index: c.values,
				indexName: c.name,
				indexDtype: c.dtype,
				ids: out.ids,
				columns: out.columns.filter((x) => x !== c)
			};
		}
		if (spine)
			this.step({
				kind: 'source',
				span: e.span,
				label: this.text(e.span),
				names: [name],
				op: 'read_csv',
				view: frameView(out),
				out
			});
		return out;
	}

	/** `pd.to_datetime(s)`: ISO date text → datetime64[us]; NaN becomes NaT. */
	private toDatetimeCall(e: Expr & { type: 'call' }, env: Env): Series | Scalar {
		const args = new Args(this, e, env, 'to_datetime');
		const v = args.val('arg', 0);
		args.done();
		if (v?.kind === 'scalar') {
			if (typeof v.value !== 'string')
				throw new TeachError('unsupported', 'to_datetime() of other than text');
			return { kind: 'scalar', dtype: DT, value: toDatetime(v.value) };
		}
		if (v?.kind !== 'series')
			throw new TeachError('unsupported', 'to_datetime() of other than a Series');
		let out: Series;
		if (v.dtype === DT) out = { ...v };
		else if (v.dtype === 'str') out = { ...v, dtype: DT, values: parseDateTexts(v.values) };
		else throw new TeachError('unsupported', `to_datetime() of ${v.dtype} values`);
		const argE = e.args[0] ?? e.kwargs.find((k) => k.name === 'arg')!.value;
		this.methodStep(e, v, out, this.text(e.span), 'to_datetime', argE);
		return out;
	}

	/** `pd.Timestamp("2041-03-14 06:00")`, `pd.Timedelta("1h")`. */
	private timeScalar(
		e: Expr & { type: 'call' },
		env: Env,
		name: 'Timestamp' | 'Timedelta'
	): Scalar {
		const args = new Args(this, e, env, name);
		const text = args.str(name === 'Timestamp' ? 'ts_input' : 'value', 0);
		args.done();
		return name === 'Timestamp'
			? { kind: 'scalar', dtype: DT, value: toDatetime(text) }
			: { kind: 'scalar', dtype: TD, value: parseTimedelta(text) };
	}

	/** `.dt.hour` and the other fields: int32 (float64 when there is a NaT), one compute step. */
	private dtAttr(e: Expr & { type: 'attr' }, t: Series): Val {
		if (['day_name', 'floor', 'normalize', 'total_seconds'].includes(e.name))
			return { kind: 'method', name: `dt.${e.name}`, target: t };
		const field = DT_FIELDS[e.name];
		if (!field || t.dtype !== DT) throw new TeachError('unsupported', `.dt.${e.name}`);
		const out: Series = {
			...t,
			dtype: t.values.includes(null) ? 'float64' : 'int32',
			values: t.values.map((v) => (v === null ? null : dtField(v as number, field)))
		};
		const accessorE = e.object as Expr & { type: 'attr' };
		const span = { start: accessorE.nameSpan.start - 1, end: e.span.end };
		this.step({
			kind: 'compute',
			span,
			label: this.text(span),
			op: 'dt',
			view: this.operandView([[t, accessorE.object]], out, { span }),
			out
		});
		return out;
	}

	/** `.dt.day_name()`, `.dt.floor("h")`, `.dt.normalize()`, `.dt.total_seconds()`. */
	private dtMethod(
		e: Expr & { type: 'call' },
		name: string,
		t: Series,
		args: Args,
		objE: Expr,
		label: string
	): Series {
		const map = (dtype: Dtype, f: (v: number) => Value): Series => ({
			...t,
			dtype,
			values: t.values.map((v) => (v === null ? null : f(v as number)))
		});
		let out: Series;
		if (name === 'total_seconds') {
			args.done();
			if (t.dtype !== TD) throw new TeachError('unsupported', '.dt.total_seconds() of datetimes');
			out = map('float64', (v) => v / 1e6);
		} else {
			if (t.dtype !== DT) throw new TeachError('unsupported', `.dt.${name}() of durations`);
			if (name === 'day_name') {
				args.done();
				out = map('str', dayName);
			} else if (name === 'floor') {
				const freq = parseFreq(args.str('freq', 0));
				args.done();
				out = map(DT, (v) => floorTo(v, freq));
			} else {
				args.done();
				out = map(DT, (v) => floorTo(v, parseFreq('D')));
			}
		}
		this.methodStep(e, t, out, label, `dt.${name}`, objE);
		return out;
	}

	/** `s.shift(n)`, `s.diff(n)`: one compute step. */
	private shiftDiff(
		e: Expr & { type: 'call' },
		name: 'shift' | 'diff',
		t: Series,
		args: Args,
		objE: Expr,
		label: string
	): Series {
		const periods = args.int('periods', 0, 1);
		args.done();
		const positions = t.values.map((_, i) => i);
		const r = shifted(name, t, [positions], periods);
		const out: Series = { ...t, dtype: r.dtype, values: r.values };
		this.methodStep(e, t, out, label, name, objE);
		return out;
	}

	/** `g["temp_c"].shift()` / `.diff()`: within each group, in table order. */
	private groupShift(
		gb: GroupBy,
		name: 'shift' | 'diff',
		args: Args,
		span: Span,
		label: string
	): Series {
		const periods = args.int('periods', 0, 1);
		args.done();
		if (typeof gb.selection !== 'string')
			throw new TeachError('unsupported', `${name}() on a DataFrameGroupBy`);
		const f = gb.frame;
		const col = getColumn(f, gb.selection);
		const s = columnSeries(f, col);
		const r = shifted(name, s, gb.g.members, periods);
		const out: Series = { ...s, dtype: r.dtype, values: r.values };
		this.step({
			kind: 'transform',
			span,
			label,
			op: name,
			view: this.groupedView(
				gb,
				[col],
				[{ name: `${col.name} → ${name}`, dtype: r.dtype, values: r.values }],
				'table'
			),
			out
		});
		return out;
	}

	/** `g["kg"].cumsum()` / `cummax()` / `cummin()`: a running value within each group, in table order. */
	private groupCumulative(
		gb: GroupBy,
		name: 'cumsum' | 'cummax' | 'cummin',
		args: Args,
		span: Span,
		label: string
	): Series {
		args.done();
		if (typeof gb.selection !== 'string')
			throw new TeachError('unsupported', `${name}() on a DataFrameGroupBy`);
		const f = gb.frame;
		const col = getColumn(f, gb.selection);
		const s = columnSeries(f, col);
		const r = cumulative(name, s, gb.g.members, true);
		const out: Series = { ...s, dtype: r.dtype, values: r.values };
		this.step({
			kind: 'transform',
			span,
			label,
			op: name,
			view: this.groupedView(
				gb,
				[col],
				[{ name: `${col.name} → ${name}`, dtype: r.dtype, values: r.values }],
				'table'
			),
			out
		});
		return out;
	}

	/** `s.idxmax()` / `s.idxmin()`: the index label of the first largest (smallest) value. */
	private idxExtreme(
		e: Expr & { type: 'call' },
		name: 'idxmax' | 'idxmin',
		t: Series,
		args: Args,
		span: Span,
		label: string
	): Scalar {
		if (args.has('axis')) throw new TeachError('unsupported', `${name}(axis=…)`);
		const skipna = args.bool('skipna', 1, true);
		args.done();
		if (!isNumeric(t.dtype)) throw new TeachError('unsupported', `${name}() of ${t.dtype} values`);
		if (t.levels) throw new TeachError('unsupported', `${name}() with a MultiIndex`);
		if (!skipna && t.values.includes(null))
			throw runtime('ValueError', `Encountered an NA value with skipna=False`);
		let best = -1;
		t.values.forEach((v, i) => {
			if (v === null) return;
			if (best < 0 || (name === 'idxmax' ? v > t.values[best]! : v < t.values[best]!)) best = i;
		});
		if (best < 0) throw runtime('ValueError', `Encountered all NA values`);
		const l = t.index[best] as Value;
		const out: Scalar = { kind: 'scalar', dtype: t.indexDtype ?? literalDtype(l), value: l };
		const view = seriesView(t, this.text((e.func as Expr & { type: 'attr' }).object.span));
		view.columns[0].role = 'used';
		this.step({ kind: 'reduce', span, label, op: name, view, out });
		return out;
	}

	/** `s.expanding()`: every row's window runs from the first row to it; computed by the next call. */
	private expanding(t: Series, args: Args, span: Span, label: string): Rolling {
		const minp = args.int('min_periods', 0, 1);
		args.done();
		if (!isNumeric(t.dtype))
			throw new TeachError('unsupported', `expanding() over ${t.dtype} values`);
		const n = t.index.length;
		const bounds: Bounds = {
			start: Array(n).fill(0),
			end: Array.from({ length: n }, (_, i) => i + 1)
		};
		return { kind: 'rolling', target: t, bounds, minp, label, span };
	}

	/**
	 * `s.ewm(span=3)`: every row's window reaches back to the first row, with weights that shrink
	 * by a factor (1 - alpha) per row; computed by `.mean()`.
	 */
	private ewm(t: Series, args: Args, span: Span, label: string): Rolling {
		const com = args.optNum('com', 0);
		const sp = args.optNum('span', 1);
		const halflife = args.val('halflife', 2);
		const alpha = args.optNum('alpha', 3);
		const minp = args.int('min_periods', 4, 0);
		const adjust = args.bool('adjust', 5, true);
		const ignoreNa = args.bool('ignore_na', 6, false);
		if (args.has('times')) throw new TeachError('unsupported', 'ewm(times=…)');
		args.done();
		let hl: number | null = null;
		if (halflife !== undefined && !(halflife.kind === 'scalar' && halflife.value === null)) {
			if (halflife.kind !== 'scalar')
				throw new TeachError('unsupported', 'halflife= that is not a number');
			if (typeof halflife.value === 'string')
				throw runtime(
					'ValueError',
					'halflife can only be a timedelta convertible argument if times is not None.'
				);
			if (typeof halflife.value !== 'number')
				throw new TeachError('unsupported', 'halflife= that is not a number');
			hl = halflife.value;
		}
		const c = centerOfMass({ com, span: sp, halflife: hl, alpha });
		if (!isNumeric(t.dtype)) throw new TeachError('unsupported', `ewm() over ${t.dtype} values`);
		const n = t.index.length;
		const bounds: Bounds = {
			start: Array(n).fill(0),
			end: Array.from({ length: n }, (_, i) => i + 1)
		};
		const ewm: Ewm = { com: c, adjust, ignoreNa, minp: Math.max(minp, 1) };
		return { kind: 'rolling', target: t, bounds, minp: ewm.minp, ewm, label, span };
	}

	/**
	 * `df.pipe(lambda d: …)`: calls the function with the frame. The lambda's body runs on the
	 * spine, so its steps show as if it were written in the chain.
	 */
	private pipe(t: Frame | Series, e: Expr & { type: 'call' }, env: Env): Val {
		if (e.args.length !== 1 || e.kwargs.length)
			throw new TeachError('unsupported', 'pipe() with other than one function');
		const f = this.eval(e.args[0], env, false);
		if (f.kind !== 'lambda') throw new TeachError('unsupported', 'pipe() with other than a lambda');
		if (f.params.length !== 1)
			throw runtime(
				'TypeError',
				`<lambda>() takes ${f.params.length} positional argument${f.params.length === 1 ? '' : 's'} but 1 was given`
			);
		const inner = new Map(f.env);
		inner.set(f.params[0], t);
		return this.eval(f.body, inner, true);
	}

	/**
	 * `resample("D")` on a DatetimeIndex (or `on="taken_at"`): a groupby whose groups are time bins,
	 * empty bins included. Nothing is computed until an aggregation.
	 */
	private resample(t: Frame | Series, args: Args, span: Span, label: string): GroupBy {
		const rule = args.str('rule', 0);
		const on = args.optStr('on', -1);
		args.done();
		const freq = parseFreq(rule);
		let frame: Frame;
		let keyName: string;
		let times: Value[];
		const notDatetime = (what: string) =>
			runtime(
				'TypeError',
				`Only valid with DatetimeIndex, TimedeltaIndex or PeriodIndex, but got an instance of '${what}'`
			);
		if (on !== null) {
			if (t.kind !== 'frame') throw new TeachError('unsupported', 'Series.resample(on=…)');
			const c = getColumn(t, on);
			if (c.dtype !== DT) throw notDatetime('Index');
			frame = t;
			keyName = on;
			times = c.values;
		} else {
			if (t.indexDtype !== DT)
				throw notDatetime(
					t.levels ? 'MultiIndex' : t.index.every((l, i) => l === i) ? 'RangeIndex' : 'Index'
				);
			if (!t.indexName)
				throw new TeachError('unsupported', 'resample() on an index without a name');
			if (t.kind === 'series' && t.name === null)
				throw new TeachError('unsupported', 'resample() of a Series without a name');
			frame =
				t.kind === 'frame'
					? t
					: {
							kind: 'frame',
							index: t.index,
							indexName: t.indexName,
							indexDtype: DT,
							ids: t.ids,
							columns: [{ name: t.name!, dtype: t.dtype, values: t.values }]
						};
			keyName = t.indexName;
			times = t.index as Value[];
		}
		const { starts, bin } = resampleBins(times, freq);
		const key: Column = {
			name: keyName,
			dtype: DT,
			values: bin.map((b) => (b < 0 ? null : starts[b]))
		};
		const members = starts.map(() => [] as number[]);
		bin.forEach((b, i) => {
			if (b >= 0) members[b].push(i);
		});
		const gb: GroupBy = {
			kind: 'groupby',
			frame,
			g: { keys: [key], rowGroup: bin, groupKeys: starts.map((s) => [s]), members },
			selection: t.kind === 'series' ? t.name : null,
			asIndex: true,
			resample: rule
		};
		this.step({
			kind: 'group',
			span,
			label,
			op: 'resample',
			names: [keyName],
			bins: starts.length,
			view: this.groupedView(gb, frame.columns, [], 'groups', false),
			out: t
		});
		return gb;
	}

	/** `s.rolling(3)` / `s.rolling("3h")`: the window of every row; computed by the next call. */
	private rolling(t: Series, args: Args, span: Span, label: string): Rolling {
		const w = args.val('window', 0);
		const minp = args.optInt('min_periods', 1);
		const center = args.bool('center', 2, false);
		args.done();
		if (!isNumeric(t.dtype))
			throw new TeachError('unsupported', `rolling() over ${t.dtype} values`);
		let bounds: Bounds;
		let dflt: number;
		if (w?.kind === 'scalar' && typeof w.value === 'number' && Number.isInteger(w.value)) {
			if (w.value < 0) throw runtime('ValueError', 'window must be an integer 0 or greater');
			if (minp !== null && minp > w.value)
				throw runtime('ValueError', `min_periods ${minp} must be <= window ${w.value}`);
			bounds = fixedBounds(t.index.length, w.value, center);
			dflt = w.value;
		} else if (w?.kind === 'scalar' && typeof w.value === 'string') {
			if (t.indexDtype !== DT)
				throw runtime('ValueError', 'window must be an integer 0 or greater');
			if (center) throw new TeachError('unsupported', 'center=True with a time window');
			bounds = timeBounds(t.index as number[], parseFreq(w.value));
			dflt = 1;
		} else throw new TeachError('unsupported', 'a window that is not a number or a duration');
		return { kind: 'rolling', target: t, bounds, minp: minp ?? dflt, label, span };
	}

	/** `.rolling(3).mean()` and the other window aggregations: one window step. */
	private rollCall(e: Expr & { type: 'call' }, fn: RollFunc, r: Rolling, env: Env): Series {
		new Args(this, e, env, fn).done();
		const t = r.target;
		const xs = t.values as (number | null)[];
		const values = r.ewm ? ewmMean(xs, r.ewm) : roll(fn, xs, r.bounds, r.minp);
		const out: Series = { ...t, dtype: 'float64', values };
		const span = { start: r.span.start, end: e.span.end };
		const view = seriesView(t);
		view.columns[0].role = 'used';
		view.columns.push({ name: this.text(span), dtype: 'float64', role: 'new' });
		view.rows.forEach((row, i) => row.cells.push(values[i]));
		this.step({
			kind: 'window',
			span,
			label: this.text(span),
			op: fn,
			view,
			out,
			windows: r.bounds,
			...(r.ewm && {
				ewm: { alpha: 1 / (1 + r.ewm.com), weights: ewmWeights(xs, r.ewm) }
			})
		});
		return out;
	}
}

const DT: Dtype = 'datetime64[us]';
const TD: Dtype = 'timedelta64[us]';

const DT_FIELDS: Record<string, DtField> = {
	year: 'year',
	month: 'month',
	day: 'day',
	hour: 'hour',
	minute: 'minute',
	second: 'second',
	dayofweek: 'dayofweek',
	day_of_week: 'dayofweek',
	weekday: 'dayofweek'
};

/**
 * Date texts as datetimes. pandas 3 takes the format of the first value for all of them, so texts
 * in different shapes ("2041-03-14" next to "2041-03-14 06:00") are left to the Python panel.
 */
function parseDateTexts(values: Value[]): Value[] {
	const shapes = new Set<string>();
	const out = values.map((v) => {
		if (v === null) return null;
		const p = parseIso(v as string);
		if (!p) return toDatetime(v as string);
		shapes.add(p.reso + ((v as string).includes('T') ? 'T' : ''));
		return p.us;
	});
	if (shapes.size > 1)
		throw new TeachError(
			'unsupported',
			"date texts in different formats (pandas 3 reads them with the first one's format)"
		);
	return out;
}

/**
 * `cumsum` / `cummax` / `cummin` within each run of positions: the running sum (largest, smallest
 * value) so far. NaN stays NaN and is skipped. A Series adds in order, as numpy's cumsum does; a
 * groupby adds with Kahan compensation, as pandas' group_cumsum does.
 */
function cumulative(
	name: 'cumsum' | 'cummax' | 'cummin',
	s: Series,
	runs: number[][],
	kahan: boolean
): { dtype: Dtype; values: Value[] } {
	if (!isNumeric(s.dtype)) throw new TeachError('unsupported', `${name}() of ${s.dtype} values`);
	const values: Value[] = s.values.map(() => null);
	for (const run of runs) {
		let acc: number | null = null;
		let comp = 0;
		for (const p of run) {
			const v = s.values[p] as number | null;
			if (v === null) continue;
			if (acc === null) acc = v;
			else if (name === 'cumsum') {
				if (kahan) {
					const y = v - comp;
					const t: number = acc + y;
					comp = t - acc - y;
					acc = t;
				} else acc += v;
			} else acc = name === 'cummax' ? Math.max(acc, v) : Math.min(acc, v);
			values[p] = acc;
		}
	}
	return { dtype: s.dtype, values };
}

/**
 * `shift(n)` / `diff(n)` within each run of positions (the whole Series, or each group): a value
 * moves n rows down (up for negative n), or is subtracted from the value n rows on. The gaps are
 * NaN, so ints become float64 (bool: object); diff of datetimes gives durations.
 */
function shifted(
	name: 'shift' | 'diff',
	s: Series,
	runs: number[][],
	n: number
): { dtype: Dtype; values: Value[] } {
	let dtype: Dtype;
	if (name === 'shift') {
		if (n === 0) return { dtype: s.dtype, values: [...s.values] };
		dtype = isInt(s.dtype) ? 'float64' : s.dtype === 'bool' ? 'object' : s.dtype;
	} else {
		if (isNumeric(s.dtype)) dtype = 'float64';
		else if (s.dtype === DT || s.dtype === TD) dtype = TD;
		else if (s.dtype === 'str' || s.dtype === 'object')
			throw runtime('TypeError', `unsupported operand type(s) for -: 'str' and 'str'`);
		else throw new TeachError('unsupported', `diff() of ${s.dtype} values`);
		if (n === 0) throw new TeachError('unsupported', 'diff(0)');
	}
	const values: Value[] = s.values.map(() => null);
	for (const run of runs)
		run.forEach((p, k) => {
			const from = k - n;
			if (from < 0 || from >= run.length) return;
			const prev = s.values[run[from]];
			const cur = s.values[p];
			if (name === 'shift') values[p] = prev;
			else values[p] = prev === null || cur === null ? null : (cur as number) - (prev as number);
		});
	return { dtype, values };
}

const METHODS = {
	frame: [
		'head',
		'tail',
		'sort_values',
		'assign',
		'query',
		'isna',
		'isnull',
		'notna',
		'notnull',
		'dropna',
		'fillna',
		'ffill',
		'bfill',
		'drop_duplicates',
		'duplicated',
		'rename',
		'drop',
		'nlargest',
		'nsmallest',
		'sort_index',
		'reset_index',
		'groupby',
		'merge',
		'join',
		'set_index',
		'melt',
		'pivot',
		'pivot_table',
		'stack',
		'resample',
		'pipe',
		...reductions
	],
	series: [
		'unstack',
		'cumsum',
		'cummax',
		'cummin',
		'expanding',
		'ewm',
		'idxmax',
		'idxmin',
		'pipe',
		'shift',
		'diff',
		'resample',
		'rolling',
		'where',
		'mask',
		'map',
		'apply',
		'fillna',
		'ffill',
		'bfill',
		'dropna',
		'drop_duplicates',
		'duplicated',
		'astype',
		'round',
		'abs',
		'rank',
		'nlargest',
		'nsmallest',
		'sort_index',
		'reset_index',
		'head',
		'tail',
		'sort_values',
		'value_counts',
		'isna',
		'isnull',
		'notna',
		'notnull',
		'between',
		'isin',
		...reductions
	]
};
/** Methods of a groupby object the engine models. */
const GROUP_METHODS: string[] = [
	...aggFuncs,
	'agg',
	'aggregate',
	'transform',
	'filter',
	'apply',
	'shift',
	'diff',
	'cumsum',
	'cummax',
	'cummin'
];
/** Methods of a resampler the engine models (the bins' aggregations). */
const RESAMPLE_METHODS: string[] = [...aggFuncs, 'agg', 'aggregate'];
/** groupby methods pandas has that the engine doesn't model (unsupported, not an error). */
const GROUP_KNOWN = [
	'std',
	'var',
	'describe',
	'head',
	'tail',
	'nth',
	'cumcount',
	'rank',
	'idxmax',
	'idxmin',
	'value_counts',
	'nlargest',
	'nsmallest',
	'quantile',
	'prod',
	'any',
	'all',
	'ngroups',
	'groups',
	'get_group',
	'pipe',
	'rolling',
	'ewm',
	'resample',
	'ohlc',
	'sem'
];

/** pandas attributes the engine knows but doesn't model yet (reported as unsupported, not as an error). */
const KNOWN_ATTRS = [
	'shape',
	'columns',
	'index',
	'dtypes',
	'dtype',
	'values',
	'size',
	'T',
	'str',
	'dt',
	'cat',
	'groupby',
	'merge',
	'describe',
	'info',
	'unique',
	'nunique',
	'apply',
	'map',
	'where',
	'mask',
	'fillna',
	'dropna',
	'isna',
	'notna',
	'rename',
	'drop',
	'copy',
	'round',
	'abs',
	'astype',
	'nlargest',
	'nsmallest',
	'rank',
	'sort_index',
	'reset_index',
	'set_index',
	'pivot_table',
	'melt',
	'agg',
	'std',
	'var',
	'cumsum',
	'any',
	'all',
	'to_frame',
	'drop_duplicates',
	'duplicated',
	'clip',
	'idxmax',
	'idxmin',
	'sample',
	'iterrows',
	'itertuples',
	'loc',
	'iloc',
	'at',
	'iat',
	'plot',
	'to_csv',
	'replace',
	'eq',
	'ne',
	'lt',
	'gt',
	'le',
	'ge',
	'sum',
	'mean',
	'min',
	'max',
	'count',
	'median',
	'between',
	'isin'
];

/** Arguments of a method call, by position or keyword. */
class Args {
	private used = new Set<string>();
	private values = new Map<string, Val>();
	private positional: Val[];
	constructor(
		runner: Runner,
		private e: Expr & { type: 'call' },
		env: Env,
		private method: string
	) {
		this.positional = e.args.map((a) => runner.eval(a, env, false));
		for (const k of e.kwargs) this.values.set(k.name, runner.eval(k.value, env, false));
	}
	has(name: string) {
		return this.values.has(name);
	}
	get(name: string): Val | undefined {
		return this.values.get(name);
	}
	private take(name: string, pos: number): Val | undefined {
		this.used.add(name);
		if (pos >= 0 && pos < this.positional.length) {
			if (this.values.has(name))
				throw runtime('TypeError', `${this.method}() got multiple values for argument '${name}'`);
			this.used.add(`#${pos}`);
			return this.positional[pos];
		}
		return this.values.get(name);
	}
	/** Any argument, or undefined when it isn't given. */
	val(name: string, pos: number): Val | undefined {
		return this.take(name, pos);
	}
	str(name: string, pos: number): string {
		const v = this.scalar(name, pos);
		if (typeof v.value !== 'string')
			throw new TeachError('unsupported', `${name}= that is not text`);
		return v.value;
	}
	optStr(name: string, pos: number): string | null {
		const v = this.take(name, pos);
		if (v === undefined || (v.kind === 'scalar' && v.value === null)) return null;
		if (v.kind === 'scalar' && typeof v.value === 'string') return v.value;
		throw new TeachError('unsupported', `${name}= that is not text`);
	}
	optInt(name: string, pos: number): number | null {
		const v = this.take(name, pos);
		if (v === undefined || (v.kind === 'scalar' && v.value === null)) return null;
		if (v.kind === 'scalar' && typeof v.value === 'number' && Number.isInteger(v.value))
			return v.value;
		throw new TeachError('unsupported', `${name}= that is not a whole number`);
	}
	optNum(name: string, pos: number): number | null {
		const v = this.take(name, pos);
		if (v === undefined || (v.kind === 'scalar' && v.value === null)) return null;
		if (v.kind === 'scalar' && typeof v.value === 'number') return v.value;
		throw new TeachError('unsupported', `${name}= that is not a number`);
	}
	optBool(name: string, pos: number): boolean | undefined {
		const v = this.take(name, pos);
		if (v === undefined || (v.kind === 'scalar' && v.value === null)) return undefined;
		if (v.kind === 'scalar' && typeof v.value === 'boolean') return v.value;
		throw new TeachError('unsupported', `${name}= that is not True/False`);
	}
	/** keep="first" | "last" | False (drop_duplicates, duplicated). */
	keep(name: string, pos: number): Keep {
		const v = this.take(name, pos);
		if (v === undefined) return 'first';
		if (v.kind === 'scalar' && (v.value === 'first' || v.value === 'last' || v.value === false))
			return v.value;
		throw runtime('ValueError', 'keep must be either "first", "last" or False');
	}
	int(name: string, pos: number, dflt: number): number {
		const v = this.take(name, pos);
		if (v === undefined) return dflt;
		if (v.kind !== 'scalar' || typeof v.value !== 'number' || !Number.isInteger(v.value))
			throw new TeachError('unsupported', `${name}= that is not a whole number`);
		return v.value;
	}
	scalar(name: string, pos: number): Scalar {
		const v = this.take(name, pos);
		if (!v)
			throw runtime(
				'TypeError',
				`${this.method}() missing 1 required positional argument: '${name}'`
			);
		if (v.kind !== 'scalar')
			throw new TeachError('unsupported', `${name}= that is a ${typeName(v)}`);
		return v;
	}
	choice(name: string, pos: number, options: string[], dflt: string): string {
		const v = this.take(name, pos);
		if (v === undefined) return dflt;
		if (v.kind !== 'scalar' || !options.includes(v.value as string))
			throw runtime(
				'ValueError',
				`${name} must be one of ${options.map((o) => `'${o}'`).join(', ')}`
			);
		return v.value as string;
	}
	list(name: string, pos: number): Value[] {
		const v = this.take(name, pos);
		if (!v)
			throw runtime(
				'TypeError',
				`${this.method}() missing 1 required positional argument: '${name}'`
			);
		if (v.kind === 'list') return v.items;
		if (v.kind === 'scalar')
			throw runtime(
				'TypeError',
				`only list-like objects are allowed to be passed to isin(), you passed a \`${literalDtype(v.value) === 'str' ? 'str' : literalDtype(v.value) === 'int64' ? 'int' : literalDtype(v.value)}\``
			);
		throw new TeachError('unsupported', `${name}= that is a ${typeName(v)}`);
	}
	labels(name: string, pos: number): Label[] {
		const v = this.take(name, pos);
		if (!v)
			throw runtime(
				'TypeError',
				`${this.method}() missing 1 required positional argument: '${name}'`
			);
		if (v.kind === 'scalar') return [v.value as Label];
		if (v.kind === 'list') return v.items as Label[];
		throw new TeachError('unsupported', `${name}= that is a ${typeName(v)}`);
	}
	bool(name: string, pos: number, dflt: boolean): boolean {
		const v = this.take(name, pos);
		if (v === undefined) return dflt;
		if (v.kind === 'scalar' && typeof v.value === 'boolean') return v.value;
		throw new TeachError('unsupported', `${name}= that is not True/False`);
	}
	bools(name: string, pos: number, dflt: boolean, n: number): boolean[] {
		const v = this.take(name, pos);
		if (v === undefined) return Array(n).fill(dflt);
		if (v.kind === 'scalar' && typeof v.value === 'boolean') return Array(n).fill(v.value);
		if (v.kind === 'list' && v.items.every((x) => typeof x === 'boolean')) {
			if (v.items.length !== n)
				throw runtime(
					'ValueError',
					`Length of ascending (${v.items.length}) != length of by (${n})`
				);
			return v.items as boolean[];
		}
		throw new TeachError('unsupported', `${name}= that is not True/False`);
	}
	done() {
		for (const k of this.values.keys())
			if (!this.used.has(k))
				throw new TeachError('unsupported', `the argument ${k}= of ${this.method}()`);
		this.positional.forEach((_, i) => {
			if (!this.used.has(`#${i}`))
				throw new TeachError('unsupported', `more positional arguments for ${this.method}()`);
		});
	}
}

/**
 * A category column sorts, groups and counts in the order of its categories, and counts the ones
 * no row has: the engine keeps only the values, so it leaves those operations to pandas.
 */
function noCategory(dtypes: Dtype[], what: string) {
	if (dtypes.includes('category'))
		throw new TeachError(
			'unsupported',
			`${what} on a category column (the order of its categories)`
		);
}

/** The chip label of `a & b` built from spans: the operator between them. */
function e2label(code: string, l: Span, r: Span): string {
	const between = code.slice(l.end, r.start).trim();
	return between === 'and' || between === 'or' ? between : between || '&';
}

const isSlice = (x: Val | Slice): x is Slice => 'type' in x && x.type === 'slice';

function truthy(v: Value): boolean {
	return !(v === null || v === false || v === 0 || v === '');
}

const ambiguous = (kind: string) =>
	runtime(
		'ValueError',
		`The truth value of a ${kind === 'frame' ? 'DataFrame' : 'Series'} is ambiguous. Use a.empty, a.bool(), a.item(), a.any() or a.all().`
	);

/** Python arithmetic and comparison of two scalars. */
function scalarOp(op: ElemOp, l: Scalar, r: Scalar): Scalar {
	const one = (s: Scalar): Series => series(null, s.dtype, [0], [0], [s.value]);
	const s = elementwise(op, one(l), one(r));
	return { kind: 'scalar', dtype: s.dtype, value: s.values[0] };
}

function checkMaskIndex(obj: Frame | Series, mask: Series) {
	if (mask.index.length === obj.index.length && mask.index.every((l, i) => l === obj.index[i]))
		return;
	const labels = new Set(mask.index);
	if (obj.index.some((l) => !labels.has(l)))
		throw runtime(
			'IndexingError',
			'Unalignable boolean Series provided as indexer (index of the boolean Series and of the indexed object do not match).'
		);
	throw new TeachError('unsupported', 'a mask with a different index (pandas reindexes it)');
}

export interface RunOptions {
	tables?: TableDef[];
}

/** Runs `code` (one pandas expression on the Selene tables) and records its steps. */
export function runFrame(code: string, { tables = selene }: RunOptions = {}): FrameRun {
	const ast = parse(code);
	const frames = new Map(tables.map((t) => [t.name, frameFromTable(t)]));
	for (const [file, text] of Object.entries(rawFiles))
		frames.set(file.replace(/\.csv$/, ''), frameFromCsv(text));
	const runner = new Runner(code, frames);
	const v = runner.eval(ast, new Map(), true);
	if (v.kind === 'groupby')
		throw new TeachError(
			'unsupported',
			`a ${groupTypeName(v)} as the result: nothing is computed until you add an aggregation such as .sum()`
		);
	if (v.kind !== 'frame' && v.kind !== 'series' && v.kind !== 'scalar')
		throw new TeachError('unsupported', `a result that is a ${typeName(v)}`);
	const steps = runner.steps;
	const lastSort = [...steps].reverse().find((s) => s.kind === 'sort');
	return { code, steps, result: v, ties: !!lastSort?.ties };
}
