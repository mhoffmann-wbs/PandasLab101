import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('frames/series', () => {
	const out = runSnippet(examples.temp);
	const run = (extra: string) =>
		runSnippet(`${examples.temp}\nprint("---")\n${extra}`).split('---\n')[1];

	it('prints the first six values, the name and the float64 dtype', () => {
		expect(out).toMatch(/^0\s+21\.8\n1\s+21\.6\n2\s+21\.7\n3\s+22\.2\n4\s+22\.3\n5\s+22\.2\n/);
		expect(out).toContain('Name: temp_c, dtype: float64');
	});

	it('prints a RangeIndex of 30 labels, the dtype, the name, three values and label 3', () => {
		const lines = out.trim().split('\n');
		expect(lines.slice(-4)).toEqual(['float64', 'temp_c', '[21.8 21.6 21.7]', '22.2']);
		expect(out).toContain('RangeIndex(start=0, stop=30, step=1)');
	});

	it('label 3 is the fourth reading of Tycho', () => {
		expect(run('print(readings.loc[3, "module_id"], readings.loc[3, "taken_at"])').trim()).toBe(
			'TYC 2041-03-14 06:30:00'
		);
	});

	it('TryThis: label 26 is Plato at 06:20 and is nan', () => {
		expect(run('print(temp.loc[26])').trim()).toBe('nan');
		expect(run('print(readings.loc[26, "module_id"], readings.loc[26, "taken_at"])').trim()).toBe(
			'PLA 2041-03-14 06:20:00'
		);
	});

	it('operations line up by label, not by position', () => {
		// Labels 0, 1, 2 in reverse order plus in order: each label meets itself, so values double.
		expect(run('print((temp.loc[[2, 1, 0]] + temp.loc[[0, 1, 2]]).to_dict())').trim()).toBe(
			'{0: 43.6, 1: 43.2, 2: 43.4}'
		);
	});

	it('TryThis: 30 rows, 29 values', () => {
		expect(run('print(len(temp), temp.count())').trim()).toBe('30 29');
	});

	it('TryThis: co2_ppm is float64 though all values are whole; label 16 is the gap', () => {
		expect(run('print(readings["co2_ppm"].dtype)').trim()).toBe('float64');
		expect(run('print((readings["co2_ppm"].dropna() % 1 == 0).all())').trim()).toBe('True');
		expect(run('print(readings["co2_ppm"].loc[16])').trim()).toBe('nan');
		expect(run('print(readings["co2_ppm"].isna().tolist().index(True))').trim()).toBe('16');
	});

	it('a Series from a dict: text labels in dict order, no name, lookup by label', () => {
		const a = runSnippet(examples.areas).trim().split('\n');
		expect(a.map((l) => l.trim().split(/\s+/))).toEqual([
			['TYC', '42.5'],
			['COP', '38.0'],
			['KEP', '25.0'],
			['dtype:', 'float64'],
			["Index(['TYC',", "'COP',", "'KEP'],", "dtype='str')"],
			['25.0']
		]);
	});

	it('TryThis: the types are Series and DataFrame', () => {
		expect(run('print(type(temp))\nprint(type(readings))').trim()).toBe(
			"<class 'pandas.Series'>\n<class 'pandas.DataFrame'>"
		);
	});
});
