import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('cleaning/dropna-fillna', () => {
	const out = runSnippet(examples.fix);
	const parts = out.split('\n\n');
	const run = (extra: string) =>
		runSnippet(`${examples.fix}\nprint("---")\n${extra}`).split('---\n')[1];

	it('dropna() drops 2 rows, dropna(subset=temp_c) drops 1', () => {
		expect(parts[0].trim()).toBe('(30, 6) (28, 6) (29, 6)');
	});

	it('the step player: dropna(subset) removes label 26 only', () => {
		expect(
			run(
				'd = readings.dropna(subset=["temp_c"])\nprint(26 in d.index, 25 in d.index, 27 in d.index, 16 in d.index)'
			).trim()
		).toBe('False True True True');
	});

	it('ffill puts the 06:10 value (20.8) into row 26', () => {
		expect(parts[1]).toMatch(/25\s+20.8\s+20.8\n26\s+NaN\s+20.8\n27\s+20.8\s+20.8/);
		expect(run('print(readings.loc[25, "taken_at"])').trim()).toBe('2041-03-14 06:10:00');
	});

	it('the column mean would put 23.0 there; the dict fill leaves only the co2_ppm gap', () => {
		expect(parts[2]).toMatch(/^23.0\n/);
		expect(parts[2]).toMatch(/temp_c\s+0\nhumidity_pct\s+0\nco2_ppm\s+1/);
	});

	it('fillna(0) on a str column gives object, fillna("n/a") stays str', () => {
		expect(parts[3].trim()).toBe('object\nstr');
	});

	it('TryThis: bfill gives 20.8 too (06:30 is 20.8); how="all" keeps all 30 rows', () => {
		expect(run('print(readings["temp_c"].bfill().loc[26])').trim()).toBe('20.8');
		expect(run('print(readings.dropna(how="all").shape)').trim()).toBe('(30, 6)');
	});

	it('TryThis: filling with 0 drags the mean down', () => {
		const m = run(
			'z = readings.fillna({"temp_c": 0, "humidity_pct": 0, "co2_ppm": 0})\nprint(z.isna().sum().sum(), round(readings["temp_c"].mean(), 2), round(z["temp_c"].mean(), 2))'
		).trim();
		expect(m).toBe('0 23.03 22.27');
	});
});
