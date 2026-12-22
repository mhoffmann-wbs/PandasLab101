import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reading/inspect', () => {
	const out = runSnippet(examples.look);
	const run = (extra: string) =>
		runSnippet(`${examples.look}\nprint("---")\n${extra}`).split('---\n')[1];

	it('tail(3) shows the last three rows (28 to 30, PLA)', () => {
		const rows = out.split('\n\n')[0].trim().split('\n').slice(1);
		expect(rows.map((r) => r.trim().split(/\s+/).slice(0, 3))).toEqual([
			['27', '28', 'PLA'],
			['28', '29', 'PLA'],
			['29', '30', 'PLA']
		]);
	});

	it('info: 30 entries, 29 non-null for the three sensor columns, dtypes', () => {
		expect(out).toContain('RangeIndex: 30 entries, 0 to 29');
		expect(out).toMatch(/reading_id\s+30 non-null\s+int64/);
		expect(out).toMatch(/taken_at\s+30 non-null\s+str/);
		expect(out).toMatch(/temp_c\s+29 non-null\s+float64/);
		expect(out).toMatch(/humidity_pct\s+29 non-null\s+float64/);
		expect(out).toMatch(/co2_ppm\s+29 non-null\s+float64/);
	});

	it('describe: count 30 vs 29, max temp 31.8, mean 23.03, median 22.2; no text columns', () => {
		const d = out.split('\n\n')[2];
		expect(d).toMatch(/count\s+30\.0+\s+29\.0+\s+29\.0+\s+29\.0+/);
		expect(d).toMatch(/mean\s+15\.5\d*\s+23\.03\d*/);
		expect(d).toMatch(/50%\s+15\.5\d*\s+22\.2\d*/);
		expect(d).toMatch(/max\s+30\.0+\s+31\.8\d*/);
		expect(d).not.toContain('module_id');
		expect(d).not.toContain('taken_at');
	});

	it('TryThis: tail(1) is row 30 of PLA; co2 count is 29; Series.describe works', () => {
		expect(run('print(readings.tail(1)["module_id"].iloc[0])').trim()).toBe('PLA');
		expect(run('print(len(readings.head(10)))').trim()).toBe('10');
		expect(run('print(readings["co2_ppm"].count())').trim()).toBe('29');
		const s = run('print(readings["temp_c"].describe())');
		expect(s).toMatch(/count\s+29\.0/);
		expect(s).toContain('Name: temp_c, dtype: float64');
	});
});
