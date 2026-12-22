import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reading/read-csv-options', () => {
	const out = runSnippet(examples.options);
	const run = (code: string) => runSnippet(`import pandas as pd\n${code}`);

	it('usecols keeps three columns; head shows 832 (not 832.0)', () => {
		const head = out.split('\n\n')[0];
		expect(head.split('\n')[0].trim().split(/\s+/)).toEqual(['reading_id', 'taken_at', 'co2_ppm']);
		expect(head).toContain('832');
		expect(head).not.toContain('832.0');
	});

	it('dtypes: reading_id str, taken_at datetime64[us], co2_ppm Int64', () => {
		const dt = out.split('\n\n')[1];
		expect(dt).toMatch(/reading_id\s+str/);
		expect(dt).toMatch(/taken_at\s+datetime64\[us\]/);
		expect(dt).toMatch(/co2_ppm\s+Int64/);
	});

	it('the gap prints as <NA>: reading 17, 06:40', () => {
		const gap = out.split('\n\n')[2];
		expect(gap).toMatch(/16\s+17\s+2041-03-14 06:40:00\s+<NA>/);
		expect(gap.trim().split('\n')).toHaveLength(2);
	});

	it('na_values: earth_manifest Qty "unknown" becomes NaN in row 6; Qty stays str; "n/a" is NaN by default', () => {
		const r = run(
			'm = pd.read_csv("earth_manifest.csv", na_values=["unknown"])\nprint(m["Qty"].isna().tolist())\nprint(m["Qty"].dtype)\nprint(pd.read_csv("earth_manifest.csv")["Shipped"].isna().tolist())\nprint(pd.read_csv("earth_manifest.csv")["Qty"].isna().sum())'
		).split('\n');
		expect(r[0]).toBe('[False, False, False, False, False, False, True]');
		expect(r[1]).toBe('str');
		expect(r[2]).toBe('[False, False, False, False, False, True, False]');
		expect(r[3]).toBe('0');
	});

	it('TryThis: without usecols 6 columns; reading_id then int64 without its dtype entry', () => {
		expect(run('print(pd.read_csv("readings.csv").shape[1])').trim()).toBe('6');
		expect(
			run(
				'r = pd.read_csv("readings.csv", dtype={"co2_ppm": "Int64"})\nprint(r["reading_id"].dtype)'
			).trim()
		).toBe('int64');
	});

	it('TryThis: without the co2_ppm dtype entry the column is float64 with NaN', () => {
		const r = run(
			'r = pd.read_csv("readings.csv", usecols=["reading_id", "co2_ppm"])\nprint(r["co2_ppm"].dtype)\nprint(r.loc[16, "co2_ppm"])'
		).split('\n');
		expect(r[0]).toBe('float64');
		expect(r[1]).toBe('nan');
	});
});
