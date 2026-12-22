// Every pandas ↔ SQL comparison a module shows (`<slug>/sql.ts`) must hold: the pandas expression,
// evaluated in .venv on the tables as `pd.read_csv` reads them, and the SQL, run on PGlite and
// SQLite (in MySQL mode: its PostgreSQL equivalent), return the same rows. Values are normalised as
// in missions (`compare.ts`: NaN = NULL, booleans = 1/0, numbers to 9 decimals); column names must
// match. Row order counts when the pair says so or the SQL has a top-level ORDER BY.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { datasetScript, selene } from '#lib/data/index.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import { compareResults, isOrdered } from './compare.ts';
import { resolveSnippet, textFor } from './dialects/snippet.ts';
import { createNodeEngine } from './engines/node.ts';
import type { SqlPair } from './pair.ts';
import type { Cell, Engine, Runnable, StatementResult } from './types.ts';

const files = import.meta.glob<{ default: Record<string, SqlPair> }>('../modules/*/*/sql.ts', {
	eager: true
});
const pairs = Object.entries(files).flatMap(([path, mod]) =>
	Object.entries(mod.default).map(([name, pair]) => ({
		...pair,
		from: `${path.replace('../modules/', '').replace('/sql.ts', '')}#${name}`
	}))
);

const PYTHON = String.raw`
import json, math, warnings
import numpy as np
import pandas as pd

tables = {n: pd.read_csv(f"{n}.csv") for n in NAMES}
tables["pd"] = pd
tables["np"] = np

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

out = []
for code, index in CASES:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            v = eval(code, {}, dict(tables))
        if isinstance(v, pd.Series):
            v = v.to_frame()
        if not isinstance(v, pd.DataFrame):
            v = pd.DataFrame({"value": [v]})
        if index:
            v = v.reset_index()
        out.append({"columns": [str(c) for c in v.columns],
                    "rows": [[cell(x) for x in row] for row in v.itertuples(index=False, name=None)]})
    except Exception as e:
        out.append({"error": f"{type(e).__name__}: {e}"})
print(json.dumps(out))
`;

type PdResult = { columns: string[]; rows: Cell[][] } | { error: string };

const venv = hasVenvPython();
let results: PdResult[] = [];
if (venv && pairs.length) {
	// A JSON string literal is a valid Python string literal; json.loads turns it into the cases.
	const cases = JSON.stringify(JSON.stringify(pairs.map((p) => [p.pandas, !!p.index])));
	const code = PYTHON.replace('NAMES', JSON.stringify(selene.map((t) => t.name))).replace(
		'CASES',
		`json.loads(${cases})`
	);
	results = JSON.parse(runSnippet(code));
}

const engines = {} as Record<Runnable, Engine>;
beforeAll(async () => {
	for (const d of ['postgres', 'sqlite'] as const) {
		engines[d] = await createNodeEngine(d);
		await engines[d].reset(datasetScript(d));
	}
}, 30_000);
afterAll(async () => {
	for (const e of Object.values(engines)) await e.close();
});

function asResult(r: { columns: string[]; rows: Cell[][] }): StatementResult {
	return {
		command: 'SELECT',
		columns: r.columns.map((name) => ({ name, kind: 'other' })),
		rows: r.rows,
		rowsAffected: null
	};
}

describe.skipIf(!venv)('pandas ↔ SQL pairs: same result in pandas, PostgreSQL and SQLite', () => {
	it('finds the pairs', () => expect(pairs.length).toBeGreaterThan(0));

	it.each(pairs.map((p, i) => ({ ...p, i })))('$from', async (pair) => {
		const real = results[pair.i];
		if ('error' in real) throw new Error(`pandas: ${real.error}`);
		const expected = asResult(real);
		const runs: [string, Runnable, string][] = [
			['postgres', 'postgres', textFor(pair.sql, 'postgres')],
			['sqlite', 'sqlite', textFor(pair.sql, 'sqlite')],
			['mysql (as PostgreSQL)', 'postgres', resolveSnippet(pair.sql, 'mysql').run]
		];
		for (const [label, engine, sql] of runs) {
			const out = await engines[engine].exec(sql);
			if (!out.ok) throw new Error(`${label}: ${out.error}\n${sql}`);
			expect(out.results, `${label}: one statement`).toHaveLength(1);
			const actual = out.results[0];
			const ordered = pair.ordered ?? isOrdered(sql);
			const mismatch = compareResults(actual, expected, { ordered, names: true });
			expect(
				mismatch,
				`${label}: ${mismatch}\nSQL: ${JSON.stringify(actual.columns.map((c) => c.name))} ${JSON.stringify(actual.rows.slice(0, 5))}\npandas: ${JSON.stringify(real.columns)} ${JSON.stringify(real.rows.slice(0, 5))}`
			).toBeNull();
		}
	});
});
