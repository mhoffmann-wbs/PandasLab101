import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('groupby/filter', () => {
	const out = runSnippet(examples.big);
	const run = (extra: string) =>
		runSnippet(`${examples.big}\nprint("---")\n${extra}`).split('---\n')[1];

	it('totals per planting: 1, 3, 5, 6 are over 15 kg', () => {
		expect(out).toContain(
			[
				'planting_id',
				'1    27.4',
				'2    10.4',
				'3    26.4',
				'4    12.0',
				'5    41.0',
				'6    22.5',
				'7     2.6',
				'8     4.3',
				'Name: kg, dtype: float64'
			].join('\n')
		);
	});

	it('keeps 7 of 15 rows, all columns, original index labels and order', () => {
		expect(run('print(len(harvests), len(big))').trim()).toBe('15 7');
		expect(run('print(sorted(set(map(int, big["planting_id"]))))').trim()).toBe('[1, 3, 5, 6]');
		expect(run('print(list(big.index), list(big.columns) == list(harvests.columns))').trim()).toBe(
			'[0, 2, 3, 5, 9, 10, 11] True'
		);
	});

	it('the function runs once per planting and gets a DataFrame', () => {
		expect(
			run(
				'calls = []\nharvests.groupby("planting_id").filter(lambda g: calls.append(type(g).__name__) or True)\nprint(len(calls), set(calls))'
			).trim()
		).toBe("8 {'DataFrame'}");
	});

	it('a non-bool return raises TypeError', () => {
		expect(
			run(
				'try:\n    harvests.groupby("planting_id").filter(lambda g: len(g))\nexcept TypeError as e:\n    print("TypeError", e)'
			).trim()
		).toMatch(/^TypeError /);
	});

	it('the transform mask gives the same rows', () => {
		expect(
			run(
				'mask = harvests.groupby("planting_id")["kg"].transform("sum") > 15\nprint(harvests[mask].equals(big))'
			).trim()
		).toBe('True');
	});

	it('TryThis: len(g) >= 2 keeps 6 plantings (13 rows), len(g) >= 3 only planting 3; thresholds 10 and 25', () => {
		const f = (cond: string) =>
			run(
				`x = harvests.groupby("planting_id").filter(lambda g: ${cond})\nprint(sorted(set(map(int, x["planting_id"]))), len(x))`
			).trim();
		expect(f('len(g) >= 2')).toBe('[1, 2, 3, 4, 7, 8] 13');
		expect(f('len(g) >= 3')).toBe('[3] 3');
		expect(f('g["kg"].sum() > 10')).toBe('[1, 2, 3, 4, 5, 6] 11');
		expect(f('g["kg"].sum() > 25')).toBe('[1, 3, 5] 6');
	});

	it('TryThis: the ungraded harvest finds harvests 8 and 14 of planting 8', () => {
		expect(
			run(
				'x = harvests.groupby("planting_id").filter(lambda g: g["grade"].isna().any())\nprint(x["harvest_id"].tolist(), x["planting_id"].tolist())'
			).trim()
		).toBe('[8, 14] [8, 8]');
	});

	it('TryThis: a filter on the mean > 12 keeps plantings 1, 5, 6 (4 rows); planting 3 has mean 8.8', () => {
		expect(
			run(
				'x = harvests.groupby("planting_id").filter(lambda g: g["kg"].mean() > 12)\nprint(sorted(set(map(int, x["planting_id"]))), len(x))\nprint(round(harvests.groupby("planting_id")["kg"].mean()[3], 1))'
			).trim()
		).toBe('[1, 5, 6] 4\n8.8');
	});
});
