import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('selecting/isin-between', () => {
	const out = runSnippet(examples.pick);
	const run = (extra: string) =>
		runSnippet(`${examples.pick}\nprint("---")\n${extra}`).split('---\n')[1];
	const err = (expr: string) =>
		run(`try:\n    ${expr}\nexcept Exception as e:\n    print(type(e).__name__, e)`).trim();

	it('counts 12 rows of KEP or PLA, labels 12 to 17 and 24 to 29, same as the == chain', () => {
		expect(out.split('\n')[0]).toBe('12');
		expect(
			run(
				'alt = (readings["module_id"] == "KEP") | (readings["module_id"] == "PLA")\nprint(alt.equals(inner), readings[inner].index.tolist())'
			).trim()
		).toBe('True [12, 13, 14, 15, 16, 17, 24, 25, 26, 27, 28, 29]');
	});

	it('prints the first three KEP rows', () => {
		const rows = out.split('\n\n')[0].trim().split('\n').slice(2);
		expect(
			rows.map((r) =>
				r
					.trim()
					.split(/\s+/)
					.filter((_, i) => i !== 1 && i < 3)
					.join(' ')
			)
		).toEqual(['12 KEP', '13 KEP', '14 KEP']);
	});

	it('between(21.8, 22.2) keeps 4 rows: 21.8, 22.2, 22.2, 21.9; Plato NaN row is not in it', () => {
		const rows = out.split('\n\n')[1].trim().split('\n').slice(1);
		expect(rows).toHaveLength(4);
		expect(
			run(
				'print(readings[mild]["temp_c"].tolist(), readings[mild]["module_id"].tolist(), 26 in readings[mild].index)'
			).trim()
		).toBe("[21.8, 22.2, 22.2, 21.9] ['TYC', 'TYC', 'TYC', 'PLA'] False");
	});

	it('equals (>= & <=) and the inclusive options', () => {
		expect(
			run(
				't = readings["temp_c"]\nprint(mild.equals((t >= 21.8) & (t <= 22.2)))\nfor inc in ["both", "left", "right", "neither"]:\n    print(inc, t.between(21.8, 22.2, inclusive=inc).sum())'
			).trim()
		).toBe('True\nboth 4\nleft 2\nright 3\nneither 1');
		expect(
			run(
				'print(readings[readings["temp_c"].between(21.8, 22.2, inclusive="neither")]["temp_c"].tolist())'
			).trim()
		).toBe('[21.9]');
	});

	it('NaN is False for isin with a plain list and for between', () => {
		expect(
			run(
				'print(readings["temp_c"].isin([20.8]).tolist()[26], mild[26], readings["temp_c"].between(0, 100)[26])'
			).trim()
		).toBe('False False False');
	});

	it('TryThis: COP or ARI is 12 rows; ~isin(KEP, PLA) is 18', () => {
		expect(run('print(readings["module_id"].isin(["COP", "ARI"]).sum())').trim()).toBe('12');
		expect(run('print(len(readings[~readings["module_id"].isin(["KEP", "PLA"])]))').trim()).toBe(
			'18'
		);
	});

	it('TryThis: isin & between without extra brackets leaves labels 14, 16, 24, 25, 27, 28, 29', () => {
		expect(
			run(
				'print(readings[readings["module_id"].isin(["KEP", "PLA"]) & readings["temp_c"].between(20, 22)].index.tolist())'
			).trim()
		).toBe('[14, 16, 24, 25, 27, 28, 29]');
	});

	it('NaN: == finds 0, isin([nan]) finds 1 (label 26, PLA 06:20); mixed list finds 20.8 too', () => {
		const n = runSnippet(examples.nan).split('\n');
		expect(n[0]).toBe('0');
		expect(n[1]).toBe('1');
		expect(n.slice(2).join('\n')).toMatch(
			/\n?26\s+27\s+PLA\s+2041-03-14 06:20:00\s+NaN\s+NaN\s+823\.0/
		);
		expect(
			runSnippet(
				`${examples.nan}\nprint("---")\nprint(readings[temp.isin([20.8, float("nan")])].index.tolist())`
			)
				.split('---\n')[1]
				.trim()
		).toBe('[25, 26, 27]');
	});

	it('TryThis: harvests outside 1 to 15 kg are 41.0 and 22.5', () => {
		expect(
			runSnippet(
				'import pandas as pd\nharvests = pd.read_csv("harvests.csv")\nx = harvests[~harvests["kg"].between(1, 15)]\nprint(x.index.tolist(), x["kg"].tolist())'
			).trim()
		).toBe('[5, 11] [41.0, 22.5]');
	});

	it('TryThis: a plain string raises TypeError', () => {
		expect(err('readings["module_id"].isin("KEP")')).toMatch(
			/^TypeError only list-like objects are allowed/
		);
	});
});
