import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis
// tasks. Timings are machine-dependent: only their order and safe ratios are pinned.
describe.skipIf(!hasVenvPython())('performance/vectorise', () => {
	const run = (code: string) => runSnippet(`import pandas as pd\n${code}`);

	it('837 rows, two gaps in temp_c; all three versions are equal', () => {
		const lines = runSnippet(examples.three).split('\n');
		expect(lines[0]).toBe('(837, 5) rows with a gap in temp_c: 2');
		expect(lines[1]).toBe('True True');
	});

	it('timings: iterrows slowest, apply slower than vectorised, big safe ratios', () => {
		// The panel prints one measurement each. Timings are noisy (the test suite runs in parallel),
		// so the claims are checked on the best of 5 runs of each version.
		const lines = runSnippet(examples.three).split('\n');
		expect(lines[5]).toMatch(/^loop \/ vectorised: \d+x$/);
		const best = run(`from time import perf_counter
df = pd.read_csv("readings_week.csv")
def to_f(row):
    return row["temp_c"] * 1.8 + 32
def loop():
    values = {}
    for label, row in df.iterrows():
        values[label] = row["temp_c"] * 1.8 + 32
    return pd.Series(values)
def timed(f):
    times = []
    for _ in range(5):
        start = perf_counter()
        f()
        times.append(perf_counter() - start)
    return min(times)
print(timed(loop), timed(lambda: df.apply(to_f, axis=1)), timed(lambda: df["temp_c"] * 1.8 + 32))`)
			.trim()
			.split(' ')
			.map(Number);
		const [loop, apply, vec] = best;
		expect(loop).toBeGreaterThan(apply);
		expect(apply).toBeGreaterThan(vec * 2);
		expect(loop).toBeGreaterThan(vec * 10);
	});

	it('flag: 280 too warm, NaN counts as False, itertuples counts the same', () => {
		const lines = runSnippet(examples.flag).trim().split('\n');
		expect(lines[0]).toBe('280');
		expect(lines[lines.length - 1]).toBe('280');
		expect(run('print((float("nan") > 24))').trim()).toBe('False');
	});

	it('NaN stays NaN in the formula', () => {
		const r = run(
			'df = pd.read_csv("readings_week.csv")\nf = df["temp_c"] * 1.8 + 32\nprint(f.isna().sum(), df["temp_c"].isna().sum())'
		).trim();
		expect(r).toBe('2 2');
	});

	it('TryThis: Kelvin version stays equal in all three', () => {
		const r = run(
			'df = pd.read_csv("readings_week.csv")\nv = df["temp_c"] + 273.15\nl = pd.Series({i: row["temp_c"] + 273.15 for i, row in df.iterrows()})\na = df.apply(lambda row: row["temp_c"] + 273.15, axis=1)\nprint(l.equals(v), a.equals(v))'
		).trim();
		expect(r).toBe('True True');
	});

	it('TryThis: np.where gives 280 warm and 557 ok including the NaN rows', () => {
		const r = run(
			'import numpy as np\ndf = pd.read_csv("readings_week.csv")\nprint(np.where(df["temp_c"] > 24, "warm", "ok").tolist().count("warm"))\nprint(pd.Series(np.where(df["temp_c"] > 24, "warm", "ok")).value_counts().to_dict())'
		).split('\n');
		expect(r[0]).toBe('280');
		expect(r[1]).toBe("{'ok': 557, 'warm': 280}");
	});
});
