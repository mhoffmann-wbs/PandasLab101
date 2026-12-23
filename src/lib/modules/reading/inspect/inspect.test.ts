import { describe, expect, it } from 'vitest';
import { sqlRows } from '#lib/sql/engines/node.ts';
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

	it('harvests: grade has 14 of 15 non-null; describe skips grade; mean 9.77, median 6.2, max 41.0', () => {
		const o = runSnippet(examples.skew);
		const [info, d] = o.split('\n\n');
		expect(info).toContain('RangeIndex: 15 entries, 0 to 14');
		expect(info).toMatch(/grade\s+14 non-null\s+str/);
		expect(info).toMatch(/kg\s+15 non-null\s+float64/);
		expect(d.split('\n')[0].trim().split(/\s+/)).toEqual(['harvest_id', 'planting_id', 'kg']);
		expect(d).toMatch(/mean\s+8\.0+\s+4\.26\d*\s+9\.773\d*/);
		expect(d).toMatch(/50%\s+8\.0+\s+4\.0+\s+6\.2\d*\n/);
		expect(d).toMatch(/75%\s+11\.5\d*\s+6\.5\d*\s+11\.1\d*\n/);
		expect(d).toMatch(/max\s+15\.0+\s+8\.0+\s+41\.0+/);
	});

	it('the 41.0 kg harvest is potatoes (crop 3) from Tycho; mean above median', () => {
		const o = runSnippet(`import pandas as pd
h = pd.read_csv("harvests.csv")
p = pd.read_csv("plantings.csv")
c = pd.read_csv("crops.csv")
row = h.loc[h["kg"].idxmax()]
pl = p[p["planting_id"] == row["planting_id"]].iloc[0]
print(row["kg"], pl["module_id"], c.loc[c["crop_id"] == pl["crop_id"], "species"].iloc[0])
print(h["kg"].mean() > h["kg"].median(), (h["kg"] <= 11.1).sum())`).trim();
		expect(o).toBe('41.0 TYC potato\nTrue 11');
	});

	it('TryThis: crew.describe(include="all") adds the text columns; 4 roles for 6 people', () => {
		const o = runSnippet(
			'import pandas as pd\ncrew = pd.read_csv("crew.csv")\nprint(crew.describe(include="all"))\nprint(crew["role"].nunique(), len(crew))'
		);
		expect(o.split('\n')[0].trim().split(/\s+/)).toEqual([
			'crew_id',
			'name',
			'role',
			'home_country',
			'arrived'
		]);
		expect(o).toMatch(/unique\s+NaN\s+6\s+4\s+6\s+4\n/);
		expect(o).toMatch(/mean\s+3\.5\d*\s+NaN\s+NaN\s+NaN\s+NaN\n/);
		expect(o).toMatch(/count\s+6\.0+\s+6\s+6\s+6\s+6\n/);
		expect(o.trim().split('\n').pop()).toBe('4 6');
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

describe.skipIf(!hasVenvPython())('reading/inspect: SQL comparison (describe ↔ aggregates)', () => {
	it('kg: count 15, mean 9.77, min 1.2, max 41.0', () => {
		const out = runSnippet(String.raw`import pandas as pd
harvests = pd.read_csv("harvests.csv")
print(harvests["kg"].agg(["count", "mean", "min", "max"]).round(2).tolist())`);
		expect(out.trim()).toBe('[15.0, 9.77, 1.2, 41.0]');
	});

	it('STDDEV_SAMP and percentile_cont exist in PostgreSQL; SQLite has no STDDEV_SAMP', async () => {
		const [[sd, q]] = await sqlRows(
			'postgres',
			'SELECT ROUND(STDDEV_SAMP(kg), 2), percentile_cont(0.5) WITHIN GROUP (ORDER BY kg) FROM harvests'
		);
		expect(Number(sd)).toBeGreaterThan(0);
		expect(Number(q)).toBe(6.2);
		await expect(sqlRows('sqlite', 'SELECT STDDEV_SAMP(kg) FROM harvests')).rejects.toThrow();
	});

	it('info() returns None, head() shows 5 rows, describe has 8 numbers, the highest temp_c is ARI', () => {
		expect(
			runSnippet(
				examples.look +
					'\nimport contextlib, io\nwith contextlib.redirect_stdout(io.StringIO()):\n    r = readings.info()\nprint(r is None, len(readings.head()), len(readings.describe()), readings.loc[readings["temp_c"].idxmax(), "module_id"])'
			)
				.trim()
				.split('\n')
				.at(-1)
		).toBe('True 5 8 ARI');
	});
});
