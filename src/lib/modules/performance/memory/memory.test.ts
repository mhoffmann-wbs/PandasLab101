import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
// Numeric columns are exact. Pointers, the Index and strings depend on the Python build (the
// browser's Python is 32-bit: text columns there are about half of what .venv measures), so the
// text states and the tests pin only what holds in both: ratios, shares and rough totals.
describe.skipIf(!hasVenvPython())('performance/memory', () => {
	const run = (code: string) => runSnippet(`import pandas as pd\n${code}`);
	const table = (text: string) =>
		Object.fromEntries(
			text
				.trim()
				.split('\n')
				.filter((l) => /^\w+\s+\d+$/.test(l.trim()))
				.map((l) => l.trim().split(/\s+/))
				.map(([k, v]) => [k, Number(v)])
		) as Record<string, number>;

	const measure = runSnippet(examples.measure);
	const [info, plain, deep] = measure.split('\n\n').map((s) => s.trim());
	const plainMem = table(plain);
	const deepMem = table(deep);

	it('float64 costs 8 bytes per row: 837 x 8 = 6696, with and without deep', () => {
		for (const c of ['temp_c', 'humidity_pct', 'co2_ppm']) {
			expect(plainMem[c]).toBe(837 * 8);
			expect(deepMem[c]).toBe(6696);
		}
		// A RangeIndex: well under 200 bytes (132 here, 72 in the browser).
		expect(plainMem.Index).toBeLessThan(200);
		expect(deepMem.Index).toBe(plainMem.Index);
	});

	it('without deep text columns count only pointers; deep costs several times as much, tens of KB', () => {
		// One pointer per row: 8 bytes here (4 in the browser).
		expect(plainMem.module_id).toBe(837 * 8);
		expect(plainMem.taken_at).toBe(837 * 8);
		// Browser: 23,436 and 36,828; here about 43,000 and 57,000.
		for (const c of ['module_id', 'taken_at']) {
			expect(deepMem[c]).toBeGreaterThan(3 * plainMem[c]);
			expect(deepMem[c]).toBeGreaterThan(20_000);
			expect(deepMem[c]).toBeLessThan(100_000);
		}
	});

	it('plain info() reports less than half of info(memory_usage="deep")', () => {
		const kb = (t: string) => Number(t.match(/memory usage: ([\d.]+) KB/)![1]);
		const plainInfo = run('pd.read_csv("readings_week.csv").info()');
		expect(kb(plainInfo)).toBeLessThan(kb(info) / 2);
	});

	it('the two text columns are three quarters of the table or more (browser: 75 percent)', () => {
		const total = Object.values(deepMem).reduce((a, b) => a + b, 0);
		const share = (deepMem.module_id + deepMem.taken_at) / total;
		expect(share).toBeGreaterThan(0.74);
	});

	it('shrink: dtypes, sizes, float32 error', () => {
		const out = runSnippet(examples.shrink);
		const [totals, per, last] = out.split('\n\n').map((s) => s.trim());
		const before = Number(totals.match(/before:\s+(\d+)/)![1]);
		const after = Number(totals.match(/after:\s+(\d+)/)![1]);
		// About 21 KB in both builds (21,317 here, 21,137 in the browser), a quarter or less.
		expect(after).toBeGreaterThan(20_500);
		expect(after).toBeLessThan(21_500);
		expect(after).toBeLessThan(before / 3.7);
		const m = table(per);
		expect(m.taken_at).toBe(6696);
		expect(m.temp_c).toBe(3348);
		expect(m.humidity_pct).toBe(3348);
		expect(m.co2_ppm).toBe(6696);
		expect(m.module_id).toBeLessThan(2000);
		expect(last).toBe('20.7 20.700000762939453');
	});

	it('float32: 21.8 becomes 21.799999237060547; temp_c converted back to float64 is not 20.7', () => {
		const r = run(
			's = pd.Series([21.8]).astype("float32")\nprint(float(s.iloc[0]))\nr = pd.read_csv("readings_week.csv")\nr["temp_c"] = r["temp_c"].astype("float32")\nprint((r["temp_c"].astype("float64") == 20.7).iloc[0])\nprint((r["temp_c"].astype("float64") == 20.700000762939453).iloc[0])'
		).split('\n');
		expect(r[0]).toBe('21.799999237060547');
		expect(r[1]).toBe('False');
		expect(r[2]).toBe('True');
	});

	it('downcast: co2_ppm without the gap is int16, 1672 bytes instead of 6688; one value is missing', () => {
		const out = runSnippet(examples.downcast).trim().split('\n');
		expect(out[0]).toBe('float64 6688');
		expect(out[1]).toBe('int16 1672');
		expect(run('print(pd.read_csv("readings_week.csv")["co2_ppm"].isna().sum())').trim()).toBe('1');
	});

	it('with a gap the column stays float64 (to_numeric downcast cannot make an int)', () => {
		const r = run(
			'r = pd.read_csv("readings_week.csv")\nprint(pd.to_numeric(r["co2_ppm"], downcast="integer").dtype)'
		);
		expect(r.trim()).toBe('float64');
	});

	it('int16 range', () => {
		const r = run('import numpy as np\ni = np.iinfo("int16")\nprint(i.min, i.max)');
		expect(r.trim()).toBe('-32768 32767');
	});

	it('read less: about 15 KB (14,793 here, 14,537 in the browser), dtypes as set', () => {
		const out = runSnippet(examples.readLess).trim().split('\n');
		expect(Number(out[1])).toBeGreaterThan(14_000);
		expect(Number(out[1])).toBeLessThan(15_500);
		const dt = out.slice(2).join('\n');
		expect(dt).toMatch(/module_id\s+category/);
		expect(dt).toMatch(/taken_at\s+datetime64\[us\]/);
		expect(dt).toMatch(/temp_c\s+float64/);
	});

	it('module_id has five values in 837 rows; taken_at as datetime64 is 8 bytes per row', () => {
		const r = run(
			'r = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])\nprint(r["module_id"].nunique(), len(r))\nprint(r["taken_at"].memory_usage(index=False))'
		).split('\n');
		expect(r[0]).toBe('5 837');
		expect(r[1]).toBe('6696');
	});

	it('TryThis: Series.memory_usage counts the index (exactly its bytes more), index=False does not', () => {
		const r = run(
			'r = pd.read_csv("readings_week.csv")\ns = r["module_id"]\nprint(s.memory_usage(deep=True) - s.memory_usage(deep=True, index=False) == r.memory_usage()["Index"])\nprint(s.memory_usage(deep=True, index=False) == r.memory_usage(deep=True)["module_id"])'
		).split('\n');
		expect(r[0]).toBe('True');
		expect(r[1]).toBe('True');
	});

	it('TryThis: co2_ppm as float32 saves another 3348 bytes; float16 gives 20.703125', () => {
		const r = run(
			'r = pd.read_csv("readings_week.csv")\nb = r.memory_usage(deep=True).sum()\nr["co2_ppm"] = r["co2_ppm"].astype("float32")\nprint(b - r.memory_usage(deep=True).sum())\nprint(float(r["temp_c"].astype("float16").iloc[0]))'
		).split('\n');
		expect(r[0]).toBe('3348');
		expect(r[1]).toBe('20.703125');
	});
});
