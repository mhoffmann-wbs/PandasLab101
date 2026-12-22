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
});
