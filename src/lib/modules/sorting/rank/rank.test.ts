import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('sorting/rank', () => {
	const out = runSnippet(examples.place);
	const run = (extra: string) =>
		runSnippet(`${examples.place}\nprint("---")\n${extra}`).split('---\n')[1].trim();
	// the places of harvests 4 and 11 and of the next value (harvest 7, 6.2 kg) for a rank call
	const tied = (args: string) =>
		run(
			`r = harvests["kg"].rank(${args}).set_axis(harvests["harvest_id"])\nprint(r[4], r[11], r[7])`
		);

	it('prints the 8 biggest by place; the two 8.4s are both 6, the next is 8; dtype float64', () => {
		const [table, dtype] = out.split('\n\n');
		const rows = table
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/));
		expect(rows.map((r) => r[1])).toEqual(['6', '12', '3', '10', '1', '4', '11', '7']);
		expect(rows.map((r) => r[3])).toEqual(['1.0', '2.0', '3.0', '4.0', '5.0', '6.0', '6.0', '8.0']);
		expect(dtype.trim()).toBe('float64');
	});

	it('the method table', () => {
		expect(tied('ascending=False')).toBe('6.5 6.5 8.0');
		expect(tied('method="average", ascending=False')).toBe('6.5 6.5 8.0');
		expect(tied('method="min", ascending=False')).toBe('6.0 6.0 8.0');
		expect(tied('method="max", ascending=False')).toBe('7.0 7.0 8.0');
		expect(tied('method="dense", ascending=False')).toBe('6.0 6.0 7.0');
		expect(tied('method="first", ascending=False')).toBe('6.0 7.0 8.0');
	});

	it('rank without ties is still float64', () => {
		expect(run('print(harvests["kg"].rank(method="first").dtype)')).toBe('float64');
	});

	it('NaN stays NaN; na_option top/bottom ranks it first/last', () => {
		expect(run('print(harvests["grade"].rank()[13])')).toBe('nan');
		expect(run('r = harvests["grade"].rank(na_option="top")\nprint(r[13], r[0])')).toBe('1.0 5.0');
		expect(run('r = harvests["grade"].rank(na_option="bottom")\nprint(r[13], r[0])')).toBe(
			'15.0 4.0'
		);
	});

	it('pct=True: biggest is 1.0, smallest is 1/15', () => {
		expect(
			run(
				'p = harvests["kg"].rank(pct=True)\nprint(p[harvests["kg"].idxmax()], round(p[harvests["kg"].idxmin()], 4))'
			)
		).toBe('1.0 0.0667');
	});

	describe('places within a group', () => {
		const gout = runSnippet(examples.inPlanting);
		const [p3, best] = gout.split('\n\n');
		const cells = (t: string) =>
			t
				.trim()
				.split('\n')
				.slice(1)
				.map((r) => r.trim().split(/\s+/));
		const grun = (extra: string) =>
			runSnippet(`${examples.inPlanting}\nprint("---")\n${extra}`).split('---\n')[1].trim();

		it('planting 3: 9.6 is place 1, harvests 4 and 11 (8.4) get 2 and 3', () => {
			expect(cells(p3).map((r) => [r[1], r[2], r[3]])).toEqual([
				['1', '9.6', '1.0'],
				['4', '8.4', '2.0'],
				['11', '8.4', '3.0']
			]);
		});

		it('place 1 leaves eight rows, one per planting', () => {
			const rows = cells(best);
			expect(rows).toHaveLength(8);
			expect(new Set(rows.map((r) => r[2])).size).toBe(8);
		});

		it('TryThis: method="min" gives 4 and 11 both place 2; no tie for first place', () => {
			expect(
				grun(
					'r = harvests.groupby("planting_id")["kg"].rank(method="min", ascending=False)\nprint(r[3], r[10], (r == 1).sum())'
				)
			).toBe('2.0 2.0 8');
		});

		it('TryThis: smallest per planting; harvest 14 is one of the eight', () => {
			expect(
				grun(
					's = harvests[harvests.groupby("planting_id")["kg"].rank(method="first") == 1]\nprint(len(s), s["harvest_id"].tolist().count(14))'
				)
			).toBe('8 1');
		});
	});
});

describe.skipIf(!hasVenvPython())('sorting/rank: SQL comparison (dense ↔ DENSE_RANK)', () => {
	it('dense: the two 8.4s share 6.0, the next is 7.0', () => {
		const out = runSnippet(String.raw`import pandas as pd
harvests = pd.read_csv("harvests.csv")
place = harvests["kg"].rank(method="dense", ascending=False)
print(place[harvests["harvest_id"].isin([4, 11])].tolist(), place[harvests["kg"] == 6.2].tolist(), place.dtype)`);
		expect(out.trim()).toBe('[6.0, 6.0] [7.0] float64');
	});
});
