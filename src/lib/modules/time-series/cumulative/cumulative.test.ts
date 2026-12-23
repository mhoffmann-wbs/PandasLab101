import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/cumulative', () => {
	const out = runSnippet(examples.total).trimEnd();
	const run = (extra: string) =>
		runSnippet(`${examples.total}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('harvests are in date order; the first total is 9.6, each row adds its own kg', () => {
		expect(
			run('print(harvests["harvested"].is_monotonic_increasing, ledger["total_kg"].iloc[0])')
		).toBe('True 9.6');
		expect(
			run('print((ledger["total_kg"].diff().iloc[1:].round(9) == harvests["kg"].iloc[1:]).all())')
		).toBe('True');
	});

	it('rows 6-10: the total jumps from 90.5 to 103.1 with harvest 10; label 9, 2041-03-11', () => {
		const [table, tail] = out.split('\n\n');
		expect(table).toMatch(
			/^\s+harvest_id\s+harvested\s+kg\s+total_kg\n6\s+7\s+2041-03-09\s+6\.2\s+86\.7\n7\s+8\s+2041-03-10\s+2\.4\s+89\.1\n8\s+9\s+2041-03-10\s+1\.4\s+90\.5\n9\s+10\s+2041-03-11\s+12\.6\s+103\.1\n10\s+11\s+2041-03-12\s+8\.4\s+111\.5$/
		);
		expect(tail).toBe('9\n2041-03-11');
	});

	it('cumsum skips NaN and carries on', () => {
		expect(run('import numpy as np\nprint(pd.Series([1.0, np.nan, 2.0]).cumsum().tolist())')).toBe(
			'[1.0, nan, 3.0]'
		);
	});

	it('the trap: no True at all gives label 0; any() tells', () => {
		expect(
			run(
				'o = ledger["total_kg"] > 200\nprint(o.idxmax(), o.any(), ledger["total_kg"].iloc[-1].round(1))'
			)
		).toBe('0 False 146.6');
	});

	it('TryThis: heaviest harvest is label 5 (harvest 6, 41 kg); per planting 3: 9.6, 18.0, 26.4', () => {
		expect(
			run(
				'i = harvests["kg"].idxmax()\nprint(i, harvests.loc[i, "harvest_id"], harvests.loc[i, "kg"], harvests["kg"].idxmin())'
			)
		).toBe('5 6 41.0 1');
		expect(
			run(
				'c = harvests.groupby("planting_id")["kg"].cumsum()\nm = harvests["planting_id"] == 3\nprint(harvests.loc[m, "harvest_id"].tolist(), c[m].round(1).tolist())'
			)
		).toBe('[1, 4, 11] [9.6, 18.0, 26.4]');
	});

	const rec = runSnippet(examples.record).trimEnd();

	it('the record: 26.9 until the spike at 2041-03-12 03:00 sets 33.1; 6 changes in 168 hours', () => {
		expect(rec).toBe(
			[
				'taken_at',
				'2041-03-12 01:00:00    26.9',
				'2041-03-12 02:00:00    26.9',
				'2041-03-12 03:00:00    33.1',
				'2041-03-12 04:00:00    33.1',
				'Name: temp_c, dtype: float64',
				'2041-03-12 03:00:00',
				'6',
				'True',
				'26.21'
			].join('\n')
		);
		expect(
			runSnippet(
				`${examples.record}\nprint("---")\nprint(len(ari), record.iloc[-1], ari.max(), (ari.index > "2041-03-12 03:00").sum() > 0)`
			)
				.split('---\n')[1]
				.trim()
		).toBe('168 33.1 33.1 True');
	});
});
