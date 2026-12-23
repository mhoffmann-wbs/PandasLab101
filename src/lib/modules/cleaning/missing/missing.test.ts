import { describe, expect, it } from 'vitest';
import { sqlRows } from '#lib/sql/engines/node.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('cleaning/missing', () => {
	const out = runSnippet(examples.missing);
	const parts = out.split('\n\n');
	const run = (extra: string) =>
		runSnippet(`${examples.missing}\nprint("---")\n${extra}`).split('---\n')[1];

	it('isna().sum(): one gap each in temp_c, humidity_pct, co2_ppm', () => {
		expect(parts[0]).toMatch(/temp_c\s+1\nhumidity_pct\s+1\nco2_ppm\s+1/);
		expect(parts[0]).toMatch(/reading_id\s+0\nmodule_id\s+0\ntaken_at\s+0/);
	});

	it('the gap rows are reading 17 (KEP, no CO2) and 27 (PLA, no temp/humidity, co2 823.0)', () => {
		expect(parts[1]).toMatch(/16\s+17\s+KEP\s+2041-03-14 06:40:00\s+20.2\s+57.2\s+NaN/);
		expect(parts[1]).toMatch(/26\s+27\s+PLA\s+2041-03-14 06:20:00\s+NaN\s+NaN\s+823.0/);
	});

	it('harvest 14 has a NaN grade in a str column', () => {
		expect(parts[2]).toMatch(/13\s+14\s+8\s+2041-03-13\s+1.9\s+NaN/);
		expect(run('print(harvests["grade"].dtype)').trim()).toBe('str');
	});

	it('co2_ppm is float64 although the values are whole numbers', () => {
		expect(run('print(readings["co2_ppm"].dtype)').trim()).toBe('float64');
	});

	it('None becomes NaN; == np.nan is False everywhere; isna finds it', () => {
		expect(parts[3]).toMatch(/0\s+1.0\n1\s+NaN\n2\s+3.0\ndtype: float64/);
		expect(parts[3]).toMatch(/0\s+False\n1\s+False\n2\s+False\ndtype: bool/);
		expect(parts[3]).toMatch(/0\s+False\n1\s+True\n2\s+False\ndtype: bool/);
	});

	it('Int64 shows <NA> for the gap and keeps 790 / 780 as integers', () => {
		expect(parts[4]).toMatch(/15\s+790\n16\s+<NA>\n17\s+780\nName: co2_ppm, dtype: Int64/);
	});

	it('TryThis: 29 present, 3 gaps in total, == np.nan counts 0 but isna 1', () => {
		expect(run('print(readings["temp_c"].notna().sum())').trim()).toBe('29');
		expect(run('print(readings.isna().sum().sum())').trim()).toBe('3');
		expect(
			run('print((readings["temp_c"] == np.nan).sum(), readings["temp_c"].isna().sum())').trim()
		).toBe('0 1');
		expect(
			run('print(readings[readings["humidity_pct"].isna()]["reading_id"].tolist())').trim()
		).toBe('[27]');
	});

	it('TryThis: share of gaps is 0.033 in three columns, 0.0 elsewhere', () => {
		const m = run('print(readings.isna().mean().round(3).to_dict())').trim();
		expect(m).toBe(
			"{'reading_id': 0.0, 'module_id': 0.0, 'taken_at': 0.0, 'temp_c': 0.033, 'humidity_pct': 0.033, 'co2_ppm': 0.033}"
		);
	});
});

describe('cleaning/missing: SQL', () => {
	it.each(['postgres', 'sqlite'] as const)(
		'%s: the SQL comparison: = NULL matches no row',
		async (d) => {
			expect(await sqlRows(d, 'SELECT COUNT(*) FROM readings WHERE temp_c = NULL')).toEqual([[0]]);
		}
	);
});
