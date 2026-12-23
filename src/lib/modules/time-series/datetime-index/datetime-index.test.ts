import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/datetime-index', () => {
	const out = runSnippet(examples.select);
	const run = (extra: string) =>
		runSnippet(`${examples.select}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('837 rows in the week, 165 for Kepler (3 missing), datetime64[us] index', () => {
		expect(out.split('\n').slice(0, 2)).toEqual(['(837, 4) (165, 4)', 'datetime64[us]']);
		expect(run('print(week.index.name, week.shape[0] == 5 * 168 - 3, 168 - kep.shape[0])')).toBe(
			'taken_at True 3'
		);
		expect(run('print(week.index.is_unique, kep.index.is_unique)')).toBe('False True');
	});

	it('11 March has 21 rows; the missing hours are 13, 14, 15', () => {
		expect(out).toContain('21 [13, 14, 15]');
		expect(run('print(len(kep.loc["2041-03-11"]), type(kep.loc["2041-03-11"]).__name__)')).toBe(
			'21 DataFrame'
		);
	});

	it('slice 12..17 includes both ends: rows at 12:00, 16:00, 17:00', () => {
		expect(out).toMatch(/^2041-03-11 12:00:00\s+KEP\s+20\.0/m);
		expect(out).toMatch(/^2041-03-11 17:00:00\s+KEP\s+19\.6/m);
		expect(
			run(
				's = kep.loc["2041-03-11 12":"2041-03-11 17"]\nprint(len(s), s.index.hour.tolist(), s.index[-1])'
			)
		).toBe('3 [12, 16, 17] 2041-03-11 17:00:00');
	});

	it('an hour text on hourly data is one row as a Series; the day is a table', () => {
		expect(out).toContain('Series');
		expect(run('print(type(one).__name__, one.name)')).toBe('Series 2041-03-11 12:00:00');
		expect(run('print(kep.loc["2041-03-11 12", "temp_c"])')).toBe('20.0');
	});

	it('the hour inside the gap raises KeyError', () => {
		expect(out).toContain("KeyError '2041-03-11 13'");
	});

	it('the full table is sorted by time, so it slices: 9 rows for hours 12 and 13', () => {
		expect(run('print(week.index.is_monotonic_increasing)')).toBe('True');
		// 5 modules at 12:00, 4 at 13:00 (Kepler is missing)
		expect(run('print(week.loc["2041-03-11 12":"2041-03-11 13"].shape)')).toBe('(9, 4)');
	});

	it('a shuffled copy: the slice raises KeyError, sort_index fixes it', () => {
		const r = run(`sh = kep.sample(frac=1, random_state=1)
try:
    sh.loc["2041-03-11 12":"2041-03-11 17"]
except KeyError as err:
    print("KeyError", "non-monotonic" in str(err))
print(sh.sort_index().loc["2041-03-11 12":"2041-03-11 17"].shape)`);
		expect(r).toBe('KeyError True\n(3, 4)');
	});

	it('TryThis: two days, a month, max temperature, one-row slice, full-table hour', () => {
		expect(run('print(len(kep.loc["2041-03-11":"2041-03-12"]))')).toBe('45');
		expect(run('print(len(kep.loc["2041-03"]), len(kep))')).toBe('165 165');
		expect(run('t = kep.loc["2041-03-11", "temp_c"]\nprint(t.max(), t.idxmax().hour)')).toBe(
			'20.1 8'
		);
		expect(
			run(
				's = kep.loc["2041-03-11 12":"2041-03-11 12"]\nprint(type(s).__name__, s.shape)\nprint(type(kep.loc["2041-03-11 12"]).__name__)'
			)
		).toBe('DataFrame (1, 4)\nSeries');
		expect(run('f = week.loc["2041-03-11 12"]\nprint(type(f).__name__, f.shape)')).toBe(
			'DataFrame (5, 4)'
		);
	});
});
