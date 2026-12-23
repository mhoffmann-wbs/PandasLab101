import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('selecting/loc-iloc', () => {
	const out = runSnippet(examples.pick);
	const run = (extra: string) =>
		runSnippet(`${examples.pick}\nprint("---")\n${extra}`).split('---\n')[1];
	const err = (expr: string) =>
		run(`try:\n    ${expr}\nexcept Exception as e:\n    print(type(e).__name__)`).trim();
	const labels = (table: string) =>
		table
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/)[0]);
	const parts = out.split('\n\n');

	it('the filtered table has labels 3 to 11 and 18 to 23: 15 rows', () => {
		expect(run('print(hot.index.tolist(), len(hot))').trim()).toBe(
			'[3, 4, 5, 6, 7, 8, 9, 10, 11, 18, 19, 20, 21, 22, 23] 15'
		);
	});

	it('.loc[5:11] includes label 11: 7 rows, labels 5 to 11', () => {
		expect(labels(parts[0])).toEqual(['5', '6', '7', '8', '9', '10', '11']);
	});

	it('.iloc[5:11] excludes position 11: 6 rows from label 8 to 19', () => {
		expect(labels(parts[1])).toEqual(['8', '9', '10', '11', '18', '19']);
	});

	it('.loc[3:6, [two columns]] has 4 rows and two columns', () => {
		expect(parts[2].trim().split('\n')[0].trim().split(/\s+/)).toEqual(['module_id', 'temp_c']);
		expect(labels(parts[2])).toEqual(['3', '4', '5', '6']);
	});

	it('a missing label is a KeyError, an out-of-range position an IndexError', () => {
		expect(err('hot.loc[0]')).toBe('KeyError');
		expect(err('hot.iloc[99]')).toBe('IndexError');
		expect(err('readings.loc[99]')).toBe('KeyError');
	});

	it('TryThis: hot.iloc[0] is the row with label 3; hot.loc[0:3] returns one row', () => {
		expect(run('print(hot.iloc[0].name, hot.iloc[0]["module_id"])').trim()).toBe('3 TYC');
		expect(run('print(hot.loc[0:3].index.tolist())').trim()).toBe('[3]');
	});

	it('TryThis: iloc[-1] is the last row; iloc[:3, :2] is 3 rows, 2 columns', () => {
		expect(
			run('print(readings.iloc[-1]["reading_id"], readings.iloc[-1]["module_id"])').trim()
		).toBe('30 PLA');
		expect(
			run('print(readings.iloc[:3, :2].shape, list(readings.iloc[:3, :2].columns))').trim()
		).toBe("(3, 2) ['reading_id', 'module_id']");
	});

	it('TryThis: a mask with .loc and two columns returns 8 rows', () => {
		expect(
			run(
				'x = readings.loc[readings["temp_c"] > 25, ["module_id", "temp_c"]]\nprint(x.shape)'
			).trim()
		).toBe('(8, 2)');
	});

	it('more: list in list order, column slice incl. end, text label gives 6 KEP rows', () => {
		const m = runSnippet(examples.more).split('\n\n');
		expect(labels(m[0])).toEqual(['5', '2', '9']);
		expect(m[1].trim().split('\n')[0].trim().split(/\s+/)).toEqual([
			'taken_at',
			'temp_c',
			'humidity_pct'
		]);
		const kep = m[2].trim().split('\n');
		expect(kep[0].trim().split(/\s+/)).toEqual([
			'reading_id',
			'taken_at',
			'temp_c',
			'humidity_pct',
			'co2_ppm'
		]);
		expect(kep.slice(2)).toHaveLength(6);
		expect(kep.slice(2).every((r) => r.startsWith('KEP'))).toBe(true);
	});

	it('more: a missing label in a list is a KeyError; a unique index gives one row', () => {
		const mr = (extra: string) =>
			runSnippet(`${examples.more}\nprint("---")\n${extra}`).split('---\n')[1].trim();
		expect(
			mr('try:\n    readings.loc[[5, 2, 99]]\nexcept Exception as e:\n    print(type(e).__name__)')
		).toBe('KeyError');
		expect(mr('print(type(readings.set_index("reading_id").loc[5]).__name__)')).toBe('Series');
		expect(mr('print(by_module.loc["KEP"].shape)')).toBe('(6, 5)');
	});

	it('on a fresh table labels and positions agree', () => {
		expect(run('print(readings.loc[2:4].equals(readings.iloc[2:5]))').trim()).toBe('True');
	});
});
