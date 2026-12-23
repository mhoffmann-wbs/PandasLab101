// The teaching engine is never the source of truth: every expression it visualises must give what
// pandas gives (values, dtypes, index, column names, row order), or raise the same exception. Covers
// the corpus and every module's `frames.ts` (the expressions its step players show). All cases run
// in one Python process in .venv.
//
// Sorting with ties: pandas' default sort (quicksort) may put tied rows in any order, and the order
// differs between platforms, so for a result with ties the sort keys must match row by row and the
// rows as a whole only as a set. ewm results may differ from pandas in the last bits (see nearTo).
import { describe, expect, it } from 'vitest';
import { rawFiles } from '#lib/data/raw.ts';
import { selene } from '#lib/data/selene.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import { corpus } from './corpus.ts';
import { TeachError } from './errors.ts';
import { runFrame, type FrameRun } from './run.ts';
import { formatDatetime, formatTimedelta } from './time.ts';
import type { Dtype, Frame, Label, PdValue, Series, Value } from './types.ts';

const moduleFrames = import.meta.glob<{ default: Record<string, string> }>(
	'../modules/*/*/frames.ts',
	{ eager: true }
);

interface Case {
	code: string;
	error?: string;
	from: string;
}
const cases: Case[] = [
	...corpus.map((c) =>
		typeof c === 'string' ? { code: c, from: 'corpus' } : { ...c, from: 'corpus' }
	),
	...Object.entries(moduleFrames).flatMap(([path, mod]) =>
		Object.entries(mod.default).map(([name, code]) => ({
			code,
			from: `${path.replace('../modules/', '').replace('/frames.ts', '')}#${name}`
		}))
	)
];

/** A MultiIndex label is a list (one value per level); its index name the list of level names. */
type Pd =
	| {
			kind: 'frame';
			columns: string[];
			columnsName: Value;
			dtypes: string[];
			index: Label[];
			indexName: Value | Value[];
			values: Value[][];
	  }
	| {
			kind: 'series';
			name: Value;
			dtype: string;
			index: Label[];
			indexName: Value | Value[];
			values: Value[];
	  }
	| { kind: 'scalar'; type: string; value: Value };
type Outcome = { ok: Pd } | { error: string; message: string };

const PYTHON = String.raw`
import json, math, sys, warnings
import numpy as np
import pandas as pd

tables = {n: pd.read_csv(f"{n}.csv") for n in NAMES}
tables["pd"] = pd

def cell(x):
    if x is None or x is pd.NA or x is pd.NaT:
        return None
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, (int, np.integer)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        return None if math.isnan(x) else float(x)
    return str(x)

def label(x):
    return [cell(y) for y in x] if isinstance(x, tuple) else cell(x)

def index_name(ix):
    return [cell(n) for n in ix.names] if ix.nlevels > 1 else cell(ix.name)

def printed(v):
    # Iterating a category of int intervals yields float ones ((20.0, 25.0]); pandas prints and
    # .iloc gives (20, 25]. Compare what pandas prints.
    return v.astype(object) if isinstance(v.dtype, pd.CategoricalDtype) else v

def ser(v):
    if isinstance(v, pd.DataFrame):
        return {"kind": "frame", "columns": [str(c) for c in v.columns],
                "columnsName": cell(v.columns.name),
                "dtypes": [str(d) for d in v.dtypes], "index": [label(x) for x in v.index],
                "indexName": index_name(v.index),
                "values": [[cell(x) for x in row] for row in
                           pd.DataFrame({i: printed(v.iloc[:, i]) for i in range(v.shape[1])})
                           .itertuples(index=False, name=None)]}
    if isinstance(v, pd.Series):
        return {"kind": "series", "name": cell(v.name), "dtype": str(v.dtype),
                "index": [label(x) for x in v.index], "indexName": index_name(v.index),
                "values": [cell(x) for x in printed(v)]}
    # A Python int/float (len()) and a numpy int64/float64 print the same: compare as dtypes.
    t = type(v).__name__
    return {"kind": "scalar", "type": {"int": "int64", "float": "float64"}.get(t, t), "value": cell(v)}

out = []
for code in CASES:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            # The tables as globals: a lambda in the expression sees pd and the tables.
            out.append({"ok": ser(eval(code, dict(tables)))})
    except Exception as e:
        out.append({"error": type(e).__name__, "message": str(e)})
print(json.dumps(out))
`;

const indexName = (v: Frame | Series) =>
	v.levels ? v.levels.map((l) => l.name) : (v.indexName ?? null);

/** A datetime or duration as Python's str() prints it (the form the Python side sends). */
function plain(x: Value, dtype: Dtype | undefined): Value {
	if (x === null || typeof x !== 'number') return x;
	if (dtype === 'datetime64[us]') return formatDatetime(x);
	if (dtype === 'timedelta64[us]') return formatTimedelta(x);
	return x;
}

function labels(v: Frame | Series): Label[] {
	if (v.levels)
		return v.index.map((l) => (l as Value[]).map((x, k) => plain(x, v.levels![k].dtype)));
	return v.index.map((l) => plain(l as Value, v.indexDtype));
}

function asPd(v: PdValue): Pd {
	if (v.kind === 'frame')
		return {
			kind: 'frame',
			columns: v.columns.map((c) => c.name),
			columnsName: v.columnsName ?? null,
			dtypes: v.columns.map((c) => c.dtype),
			index: labels(v),
			indexName: indexName(v),
			values: v.index.map((_, i) => v.columns.map((c) => plain(c.values[i], c.dtype)))
		};
	if (v.kind === 'series')
		return {
			kind: 'series',
			name: v.name,
			dtype: v.dtype,
			index: labels(v),
			indexName: indexName(v),
			values: v.values.map((x) => plain(x, v.dtype))
		};
	const type =
		v.dtype === 'datetime64[us]'
			? 'Timestamp'
			: v.dtype === 'timedelta64[us]'
				? 'Timedelta'
				: v.dtype;
	return { kind: 'scalar', type, value: plain(v.value, v.dtype) };
}

/** Rows (index label + values) as sortable strings, for comparing results with ties as sets. */
function rowStrings(p: Pd): string[] {
	if (p.kind === 'frame') return p.index.map((l, i) => JSON.stringify([l, p.values[i]])).sort();
	if (p.kind === 'series') return p.index.map((l, i) => JSON.stringify([l, p.values[i]])).sort();
	return [];
}

function keyColumns(p: Pd, run: FrameRun): Value[][] {
	const sort = [...run.steps].reverse().find((s) => s.kind === 'sort')!;
	if (p.kind === 'series') return [p.values];
	if (p.kind !== 'frame') return [];
	return sort
		.keys!.map((k) => p.columns.indexOf(k.name))
		.filter((j) => j >= 0)
		.map((j) => p.values.map((r) => r[j]));
}

/**
 * pandas' ewm on arm64 is compiled with fused multiply-add, so its last bit or two can differ from
 * the plain arithmetic of the engine (and of Pyodide and x86-64), and a halflife goes through V8's
 * Math.exp, which can be an ulp off libm's. For a run with an ewm step, floats
 * within a relative 1e-13 of pandas' count as equal.
 */
function nearTo(mine: Pd, real: Pd): Pd {
	const near = (a: unknown, b: unknown): unknown => {
		if (typeof a === 'number' && typeof b === 'number')
			return Math.abs(a - b) <= 1e-13 * Math.max(1, Math.abs(b)) ? b : a;
		if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => near(x, b[i]));
		return a;
	};
	if (mine.kind !== real.kind || mine.kind === 'scalar') return mine;
	return { ...mine, values: near(mine.values, (real as typeof mine).values) } as Pd;
}

let results: Outcome[] = [];
const venv = hasVenvPython();
if (venv) {
	const names = JSON.stringify([
		...selene.map((t) => t.name),
		...Object.keys(rawFiles).map((f) => f.replace(/\.csv$/, ''))
	]);
	const code = PYTHON.replace('NAMES', names).replace(
		'CASES',
		JSON.stringify(cases.map((c) => c.code))
	);
	results = JSON.parse(runSnippet(code));
}

describe.skipIf(!venv)('teaching engine vs pandas (.venv)', () => {
	it.each(cases.map((c, i) => ({ ...c, i })))('$code ($from)', ({ code, error, i }) => {
		const real = results[i];
		let run: FrameRun | undefined;
		let thrown: TeachError | undefined;
		try {
			run = runFrame(code);
		} catch (e) {
			if (!(e instanceof TeachError)) throw e;
			thrown = e;
		}
		if ('error' in real) {
			expect(error, `pandas raised ${real.error}: ${real.message}`).toBe(real.error);
			expect(thrown?.kind, `engine should raise ${real.error}`).toBe('runtime');
			expect(thrown?.pyType).toBe(real.error);
			return;
		}
		expect(error, 'pandas did not raise').toBeUndefined();
		if (thrown) throw new Error(`engine: ${thrown.kind}: ${thrown.message}`);
		let mine = asPd(run!.result);
		if (run!.steps.some((s) => s.ewm)) mine = nearTo(mine, real.ok);
		if (!run!.ties) {
			expect(mine).toEqual(real.ok);
			return;
		}
		const meta = (p: Pd) => ({ ...p, values: undefined, index: undefined });
		expect(meta(mine)).toEqual(meta(real.ok));
		expect(keyColumns(mine, run!), 'sort keys row by row').toEqual(keyColumns(real.ok, run!));
		expect(rowStrings(mine), 'rows as a set').toEqual(rowStrings(real.ok));
	});
});
