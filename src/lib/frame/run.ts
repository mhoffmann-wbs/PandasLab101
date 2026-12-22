// Evaluates a pandas expression on the Selene tables and records one step per operation, for the
// visuals. Rows keep a stable `id` (their position in the source table) through every step, so the
// UI can animate filtering and sorting.
//
// Which operations become steps: everything except reading a table and selecting a column inside
// an operand. On the "spine" of the expression (the chain `readings[…].sort_values(…).head(3)`)
// those get steps too, so a chain starts with its table. Inside a mask such as
// `readings["temp_c"] > 22`, the comparison is the step, not the column access.

import { selene } from '#lib/data/selene.ts';
import type { TableDef } from '#lib/data/types.ts';
import { runtime, TeachError } from './errors.ts';
import { frameFromTable } from './load.ts';
import {
	compareValues,
	elementwise,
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
import type { Column, Dtype, Frame, Label, PdValue, Scalar, Series, Span, Value } from './types.ts';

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
	| 'count';

/** used: read by the step; new: computed by it; key: a sort key (with its position and direction). */
export interface ViewColumn {
	name: string;
	dtype: Dtype;
	role?: 'used' | 'new' | 'key';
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
	/** count: which result row (distinct value) the row is counted in. */
	group?: number;
}

export interface View {
	columns: ViewColumn[];
	rows: ViewRow[];
	/** The index's name, shown in its header (e.g. after value_counts). */
	indexName?: string | null;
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
	/** sort: the keys in order. */
	keys?: { name: string; ascending: boolean }[];
	/** reduce: which reduction. compute: the operator or method. count: `count` or `proportion`. */
	op?: string;
	/** source: the table name. columns: the names selected. */
	names?: string[];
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
	| { kind: 'indexer'; which: 'loc' | 'iloc'; target: Frame | Series }
	| { kind: 'method'; name: string; target: Frame | Series };

type Env = Map<string, Val>;

const typeName = (v: Val) =>
	v.kind === 'frame' ? 'DataFrame' : v.kind === 'series' ? 'Series' : v.kind;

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

function getColumn(f: Frame, name: Label): Column {
	const c = f.columns.find((x) => x.name === name);
	if (!c) throw runtime('KeyError', pyRepr(name));
	return c;
}

const columnSeries = (f: Frame, c: Column): Series => ({
	...series(c.name, c.dtype, f.index, f.ids, c.values),
	indexName: f.indexName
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
	return series(
		f.index[pos] as string | null,
		dtype,
		f.columns.map((c) => c.name),
		f.columns.map((_, j) => j),
		f.columns.map((c) => c.values[pos])
	);
}

export function pyRepr(v: Value | Label): string {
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
		return this.code.slice(span.start, span.end).replace(/\s+/g, ' ').trim();
	}

	private step(s: Step) {
		this.steps.push(s);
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
			case 'tuple':
				throw new TeachError('unsupported', 'tuples');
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
			if (e.name === 'pd' || e.name === 'np')
				throw new TeachError('unsupported', `${e.name}.… functions`);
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
		if (isSlice(rowVal)) {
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
		const sorted = labels.every((l, i) => i === 0 || compareValues(labels[i - 1], l) <= 0);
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
			const at = labels.findIndex((l) => compareValues(l, v) > 0);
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
		if (fn.kind !== 'method') {
			if (e.func.type === 'name' && !env.has(e.func.name))
				throw new TeachError('unsupported', `the function ${e.func.name}()`);
			throw runtime('TypeError', `'${typeName(fn)}' object is not callable`);
		}
		const span = { start: (e.func as Expr & { type: 'attr' }).nameSpan.start - 1, end: e.span.end };
		const label = this.text(span);
		const args = new Args(this, e, env, fn.name);
		const t = fn.target;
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
			case 'assign': {
				if (t.kind !== 'frame')
					throw runtime('AttributeError', "'Series' object has no attribute 'assign'");
				return this.assign(t, e, env, span, label);
			}
			case 'isna':
			case 'isnull':
			case 'notna':
			case 'notnull': {
				args.done();
				if (t.kind !== 'series') throw new TeachError('unsupported', `DataFrame.${fn.name}()`);
				const na = fn.name === 'isna' || fn.name === 'isnull';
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
			default: {
				if ((reductions as string[]).includes(fn.name)) {
					args.done();
					if (t.kind !== 'series') throw new TeachError('unsupported', `DataFrame.${fn.name}()`);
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
		op: string
	) {
		const obj = (e.func as Expr & { type: 'attr' }).object;
		this.step({
			kind: 'compute',
			span: e.span,
			label,
			op,
			view: this.operandView([[t, obj]], out, e),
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
			values: order.map((k) => (normalize ? counts[k] / total : counts[k]))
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
		} else {
			names = [t.name ?? ''];
			keys = [t.values];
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
}

const METHODS = {
	frame: ['head', 'tail', 'sort_values', 'assign', 'query'],
	series: [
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
	'shift',
	'diff',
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
	const runner = new Runner(code, frames);
	const v = runner.eval(ast, new Map(), true);
	if (v.kind !== 'frame' && v.kind !== 'series' && v.kind !== 'scalar')
		throw new TeachError('unsupported', `a result that is a ${typeName(v)}`);
	const steps = runner.steps;
	const lastSort = [...steps].reverse().find((s) => s.kind === 'sort');
	return { code, steps, result: v, ties: !!lastSort?.ties };
}
