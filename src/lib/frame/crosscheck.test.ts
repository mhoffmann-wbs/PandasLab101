// The teaching engine is never the source of truth: every expression it visualises must give what
// pandas gives (values, dtypes, index, column names, row order), or raise the same exception. Covers
// the corpus and every module's `frames.ts` (the expressions its step players show). All cases run
// in one Python process in .venv.
//
// Sorting with ties: pandas' default sort (quicksort) may put tied rows in any order, and the order
// differs between platforms, so for a result with ties the sort keys must match row by row and the
// rows as a whole only as a set.
import { describe, expect, it } from 'vitest';
import { rawFiles } from '#lib/data/raw.ts';
import { selene } from '#lib/data/selene.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import { corpus } from './corpus.ts';
import { TeachError } from './errors.ts';
import { runFrame, type FrameRun } from './run.ts';
import type { PdValue, Value } from './types.ts';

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

type Pd =
	| {
			kind: 'frame';
			columns: string[];
			dtypes: string[];
			index: Value[];
			indexName: Value;
			values: Value[][];
	  }
	| {
			kind: 'series';
			name: Value;
			dtype: string;
			index: Value[];
			indexName: Value;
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
    if x is None or x is pd.NA:
        return None
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, (int, np.integer)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        return None if math.isnan(x) else float(x)
    return str(x)

def ser(v):
    if isinstance(v, pd.DataFrame):
        return {"kind": "frame", "columns": [str(c) for c in v.columns],
                "dtypes": [str(d) for d in v.dtypes], "index": [cell(x) for x in v.index],
                "indexName": cell(v.index.name),
                "values": [[cell(x) for x in row] for row in v.itertuples(index=False, name=None)]}
    if isinstance(v, pd.Series):
        return {"kind": "series", "name": cell(v.name), "dtype": str(v.dtype),
                "index": [cell(x) for x in v.index], "indexName": cell(v.index.name),
                "values": [cell(x) for x in v]}
    return {"kind": "scalar", "type": type(v).__name__, "value": cell(v)}

out = []
for code in CASES:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            out.append({"ok": ser(eval(code, {}, dict(tables)))})
    except Exception as e:
        out.append({"error": type(e).__name__, "message": str(e)})
print(json.dumps(out))
`;

function asPd(v: PdValue): Pd {
	if (v.kind === 'frame')
		return {
			kind: 'frame',
			columns: v.columns.map((c) => c.name),
			dtypes: v.columns.map((c) => c.dtype),
			index: v.index,
			indexName: v.indexName ?? null,
			values: v.index.map((_, i) => v.columns.map((c) => c.values[i]))
		};
	if (v.kind === 'series')
		return {
			kind: 'series',
			name: v.name,
			dtype: v.dtype,
			index: v.index,
			indexName: v.indexName ?? null,
			values: v.values
		};
	const type = { int64: 'int64', float64: 'float64', bool: 'bool', str: 'str', object: 'object' }[
		v.dtype
	];
	return { kind: 'scalar', type, value: v.value };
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
		const mine = asPd(run!.result);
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
