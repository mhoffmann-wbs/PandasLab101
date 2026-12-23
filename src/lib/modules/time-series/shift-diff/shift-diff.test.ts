import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/shift-diff', () => {
	const out = runSnippet(examples.change);
	const gaps = runSnippet(examples.gaps);
	const run = (extra: string) =>
		runSnippet(`${examples.change}\nprint("---")\n${extra}`).split('---\n')[1].trim();
	const runGaps = (extra: string) =>
		runSnippet(`${examples.gaps}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('the readings table is six rows per module, module after module', () => {
		expect(
			run(
				'print(readings["module_id"].unique().tolist(), readings["module_id"].value_counts().unique().tolist())'
			)
		).toBe("['TYC', 'COP', 'KEP', 'ARI', 'PLA'] [6]");
		expect(run('print(len(readings))')).toBe('30');
	});

	it('shift() moves values down a row; diff() is x - x.shift()', () => {
		expect(run('print(readings["temp_c"].shift()[1], readings["temp_c"][0])')).toBe('21.8 21.8');
		expect(run('print(pd.isna(readings["temp_c"].shift()[0]))')).toBe('True');
		expect(
			run(
				'print(readings["temp_c"].diff().equals(readings["temp_c"] - readings["temp_c"].shift()))'
			)
		).toBe('True');
	});

	it('on the whole table row 6 (first COP) is compared with the last TYC reading: 24.6 - 22.2 = 2.4', () => {
		expect(out).toMatch(/^6\s+COP\s+24\.6\s+2\.4\s+NaN$/m);
		expect(out).toMatch(/^5\s+TYC\s+22\.2\s+-0\.1\s+-0\.1$/m);
		expect(out).toMatch(/^7\s+COP\s+24\.1\s+-0\.5\s+-0\.5$/m);
		expect(run('print(readings.loc[5, "module_id"], readings.loc[5, "temp_c"])')).toBe('TYC 22.2');
	});

	it('whole and per_module differ only at the four boundary rows 6, 12, 18, 24', () => {
		expect(
			run(
				'a, b = readings["whole"], readings["per_module"]\nprint(readings.index[~((a == b) | (a.isna() & b.isna()))].tolist())'
			)
		).toBe('[6, 12, 18, 24]');
	});

	it('the whole-table diff also invents a -4.8 for KEP and -10.6 for PLA at the boundaries', () => {
		expect(run('print(readings.loc[[12, 18, 24], "whole"].round(2).tolist())')).toBe(
			'[-4.8, 6.1, -10.6]'
		);
	});

	it('grouped diff: the first row of each module is NaN', () => {
		expect(run('print(readings.loc[[0, 6, 12, 18, 24], "per_module"].isna().all())')).toBe('True');
		expect(run('print(readings["whole"].isna().sum())')).toBe('3');
	});

	it('the Plato NaN costs two diffs (rows 26 and 27), so 5 + 2 = 7 NaN in the grouped result', () => {
		expect(out.trim().split('\n').at(-1)).toBe('7');
		expect(
			run(
				'print(readings["per_module"].isna()[[26, 27]].tolist(), readings["temp_c"].isna().sum())'
			)
		).toBe('[True, True] 1');
	});

	it('dtypes: an int column becomes float64 after shift', () => {
		expect(out).toContain('int64 float64');
		expect(run('print(readings["reading_id"].diff().dtype)')).toBe('float64');
	});

	it('timestamps: diff gives timedelta64, 165 rows for KEP, 1 hour everywhere but one 4-hour jump', () => {
		expect(gaps.split('\n')[0]).toBe('timedelta64[us]');
		expect(gaps).toMatch(/0 days 01:00:00\s+163/);
		expect(gaps).toMatch(/NaT\s+1/);
		expect(gaps).toMatch(/0 days 04:00:00\s+1/);
		expect(runGaps('print(len(kep))')).toBe('165');
		expect(runGaps('print(kep["taken_at"].dtype.kind)')).toBe('M');
	});

	it('the jump is at 2041-03-11 16:00, the previous KEP row is 12:00 (logger offline 13:00-15:00)', () => {
		expect(gaps).toMatch(/2041-03-11 16:00:00\s+0 days 04:00:00/);
		expect(runGaps('print(kep["taken_at"].shift()[kep["gap"] > pd.Timedelta("1h")].iloc[0])')).toBe(
			'2041-03-11 12:00:00'
		);
		expect(runGaps('print((kep["gap"] > pd.Timedelta("1h")).sum())')).toBe('1');
	});

	it('TryThis: shift(-1) looks forward; diff(2); gap in hours', () => {
		expect(run('print(readings["temp_c"].shift(-1)[0])')).toBe('21.6');
		expect(run('print(readings["temp_c"].diff(2)[2].round(2))')).toBe('-0.1');
		expect(run('print(readings.groupby("module_id")["temp_c"].diff(2).isna().sum())')).toBe('12');
		expect(runGaps('print(kep["gap"].max() / pd.Timedelta("1h"))')).toBe('4.0');
		expect(runGaps('print(kep["gap"].dt.total_seconds().max() / 3600)')).toBe('4.0');
	});
});
