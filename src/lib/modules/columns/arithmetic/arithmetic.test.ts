import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('columns/arithmetic', () => {
	const out = runSnippet(examples.fahrenheit);
	const run = (extra: string) =>
		runSnippet(`${examples.fahrenheit}\nprint("---")\n${extra}`).split('---\n')[1];

	it('Fahrenheit of the first four rows, and nan for row 26', () => {
		const f = out.split('\n\n')[0];
		expect(f).toMatch(/^0\s+71\.24\n1\s+70\.88\n2\s+71\.06\n3\s+71\.96\n/);
		expect(f.trim().split('\n').at(-1)).toBe('nan');
	});

	it('range per crop is 6, 6, 7, 8 as float64', () => {
		const block = out.split('\n\n')[1];
		expect(block).toMatch(/^0\s+6\.0\n1\s+6\.0\n2\s+7\.0\n3\s+8\.0\ndtype: float64\nfloat64$/);
	});

	it('plants is int64, plants / 2 is float64: 12, 15, 30', () => {
		const block = out.split('\n\n')[2];
		expect(block).toMatch(/^int64\n0\s+12\.0\n1\s+15\.0\n2\s+30\.0\nName: plants, dtype: float64$/);
	});

	it('round(1): 71.2, 70.9, 71.1, 72.0', () => {
		const block = out.split('\n\n')[3];
		expect(block).toMatch(/^0\s+71\.2\n1\s+70\.9\n2\s+71\.1\n3\s+72\.0\n/);
	});

	it('TryThis: Kelvin of row 26 is nan', () => {
		expect(run('print((readings["temp_c"] + 273.15).loc[26])').trim()).toBe('nan');
	});

	it('TryThis: swapped range is the negative', () => {
		expect(
			run(
				'print(((crops["temp_min_c"] - crops["temp_max_c"]) == -(crops["temp_max_c"] - crops["temp_min_c"])).all())'
			).trim()
		).toBe('True');
		expect(run('print((crops["temp_min_c"] - crops["temp_max_c"]).head(4).tolist())').trim()).toBe(
			'[-6.0, -6.0, -7.0, -8.0]'
		);
	});

	it('TryThis: round half to even', () => {
		expect(run('print(pd.Series([0.5, 1.5, 2.5, 3.5]).round().tolist())').trim()).toBe(
			'[0.0, 2.0, 2.0, 4.0]'
		);
	});

	it('TryThis: // on int64 stays int64', () => {
		expect(run('print((plantings["plants"] // 2).dtype)').trim()).toBe('int64');
	});

	it('TryThis: CO2 in percent: first value 0.0832, row 16 stays nan', () => {
		expect(
			run(
				'pct = readings["co2_ppm"] / 10_000\nprint(round(pct.iloc[0], 4), pct.loc[16], pct.dtype)'
			).trim()
		).toBe('0.0832 nan float64');
	});
});
