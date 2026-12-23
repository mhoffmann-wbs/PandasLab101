import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('sorting/nlargest', () => {
	const out = runSnippet(examples.top);
	const run = (extra: string) =>
		runSnippet(`${examples.top}\nreadings = pd.read_csv("readings.csv")\nprint("---")\n${extra}`)
			.split('---\n')[1]
			.trim();

	it('the top 5 are rows 5, 11, 2, 9, 0, largest first', () => {
		const [top, same, small] = out.split('\n\n');
		const rows = top
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/));
		expect(rows.map((r) => r[0])).toEqual(['5', '11', '2', '9', '0']);
		expect(rows.map((r) => r[4])).toEqual(['41.0', '22.5', '14.8', '12.6', '9.6']);
		expect(same.trim()).toBe('True');
		const sm = small
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/)[1]);
		expect(sm).toEqual(['2', '9', '14']);
	});

	it('nlargest(5) stops before the 8.4 tie', () => {
		expect(run('print(harvests.nlargest(5, "kg")["harvest_id"].tolist())')).toBe(
			'[6, 12, 3, 10, 1]'
		);
	});

	it('nlargest(6): keep first -> 4, last -> 11, all -> both (7 rows)', () => {
		expect(run('print(harvests.nlargest(6, "kg")["harvest_id"].iloc[-1])')).toBe('4');
		expect(run('print(harvests.nlargest(6, "kg", keep="last")["harvest_id"].iloc[-1])')).toBe('11');
		expect(
			run(
				'a = harvests.nlargest(6, "kg", keep="all")\nprint(len(a), a["harvest_id"].tolist()[-2:])'
			)
		).toBe('7 [4, 11]');
	});

	it('TryThis: a second column breaks the tie, larger harvest_id wins; keep="all" gives 6 rows', () => {
		expect(run('print(harvests.nlargest(6, ["kg", "harvest_id"])["harvest_id"].iloc[-1])')).toBe(
			'11'
		);
		expect(run('print(len(harvests.nlargest(6, ["kg", "harvest_id"], keep="all")))')).toBe('6');
	});

	it('a text column raises TypeError', () => {
		expect(
			run(
				'try:\n    harvests.nlargest(3, "grade")\nexcept Exception as e:\n    print(type(e).__name__)'
			)
		).toBe('TypeError');
	});

	it('NaN never counts: row 26 only appears, last, when n exceeds the number of values', () => {
		expect(run('print(26 in readings.nsmallest(3, "temp_c").index)')).toBe('False');
		expect(run('print(readings["temp_c"].isna()[26])')).toBe('True');
		expect(run('print(26 in readings.nlargest(29, "temp_c").index)')).toBe('False');
		expect(run('print(readings.nlargest(30, "temp_c").index[-1])')).toBe('26');
	});
});
