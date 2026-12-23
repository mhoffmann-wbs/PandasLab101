import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('groupby/apply', () => {
	const setup =
		'import pandas as pd\nharvests = pd.read_csv("harvests.csv")\nby_grade = harvests.groupby("grade")\n';
	const run = (code: string) => runSnippet(setup + code).trim();

	it('the spread per grade, by lambda, def in a list and named aggregation', () => {
		const out = runSnippet(examples.spread);
		expect(out).toContain(
			['grade', 'A    11.4', 'B    39.6', 'C     3.5', 'Name: kg, dtype: float64'].join('\n')
		);
		expect(out).toContain(
			['       spread   sum', 'grade              ', 'A        11.4  45.5'].join('\n')
		);
		expect(out).toContain(
			['       spread  total', 'grade               ', 'A        11.4   45.5'].join('\n')
		);
	});

	it('the lambda runs three times, gets a Series, never sees the ungraded harvest 14', () => {
		expect(
			run(
				'calls = []\nby_grade["kg"].agg(lambda s: calls.append((type(s).__name__, list(s.index))) or 0)\nprint(len(calls), {c[0] for c in calls}, any(13 in c[1] for c in calls))\nprint(harvests.loc[13, "harvest_id"], harvests.loc[13, "kg"], harvests.loc[13, "grade"])'
			)
		).toBe("3 {'Series'} False\n14 1.9 nan");
	});

	it('B runs from 1.4 to 41.0 kg; C has two harvests', () => {
		expect(
			run('print(by_grade["kg"].agg(["min", "max", "count"]).loc[["B", "C"]].values.tolist())')
		).toBe('[[1.4, 41.0, 5.0], [4.9, 8.4, 2.0]]');
	});

	it('returning a Series raises ValueError: Must produce aggregated value', () => {
		expect(
			run(
				'try:\n    by_grade["kg"].agg(lambda s: s * 2)\nexcept ValueError as e:\n    print("ValueError:", e)'
			)
		).toBe('ValueError: Must produce aggregated value');
	});

	it('lambda names in a list: <lambda> alone, numbered among several functions', () => {
		expect(
			run(
				'print(list(by_grade["kg"].agg([lambda s: s.max()]).columns))\nprint(list(by_grade["kg"].agg([lambda s: s.max(), lambda s: s.min()]).columns))\nprint(list(by_grade["kg"].agg(["max", "min", lambda s: s.max() - s.min()]).columns))'
			)
		).toBe("['<lambda>']\n['<lambda_0>', '<lambda_1>']\n['max', 'min', '<lambda_0>']");
	});

	it('idxmax per grade gives int64 labels 9, 5, 10', () => {
		expect(run('r = by_grade["kg"].agg(lambda s: s.idxmax())\nprint(r.tolist(), r.dtype)')).toBe(
			'[9, 5, 10] int64'
		);
	});

	it('apply: the two heaviest per grade under a two-level index; g has no grade column', () => {
		const out = runSnippet(examples.top);
		expect(out).toContain("[('A', 9), ('A', 0), ('B', 5), ('B', 11), ('C', 10), ('C', 12)]");
		expect(
			run(
				'top = by_grade.apply(lambda g: g.nlargest(2, "kg"))\nprint(top["kg"].tolist())\ncols = []\nby_grade.apply(lambda g: cols.append("grade" in g.columns) or 0)\nprint(cols)'
			)
		).toBe('[12.6, 9.6, 41.0, 22.5, 8.4, 4.9]\n[False, False, False]');
	});

	it('include_groups=True raises ValueError; False is the default', () => {
		expect(
			run(
				'try:\n    by_grade.apply(lambda g: len(g), include_groups=True)\nexcept ValueError as e:\n    print("ValueError:", e)\nprint(by_grade.apply(lambda g: g.nlargest(2, "kg"), include_groups=False).equals(by_grade.apply(lambda g: g.nlargest(2, "kg"))))'
			)
		).toBe('ValueError: include_groups=True is no longer allowed.\nTrue');
	});

	it('group_keys=False keeps the own labels 9, 0, 5, 11, 10, 12', () => {
		expect(
			run(
				'print(harvests.groupby("grade", group_keys=False).apply(lambda g: g.nlargest(2, "kg")).index.tolist())'
			)
		).toBe('[9, 0, 5, 11, 10, 12]');
	});

	it('the three shapes: a str Series of dates, columns n/kg with n as 7.0, stacked rows without C', () => {
		const out = runSnippet(examples.shapes);
		expect(out).toContain(
			['grade', 'A    2041-03-11', 'B    2041-03-08', 'C    2041-03-12', 'dtype: str'].join('\n')
		);
		expect(out).toContain(
			[
				'         n    kg',
				'grade           ',
				'A      7.0  45.5',
				'B      5.0  85.9',
				'C      2.0  13.3'
			].join('\n')
		);
		expect(
			run(
				'r = by_grade.apply(lambda g: g[g["kg"] > 10])\nprint(r.index.tolist())\nprint(pd.Series({"n": 7, "kg": 45.5}).dtype)'
			)
		).toBe("[('A', 9), ('B', 2), ('B', 5), ('B', 11)]\nfloat64");
	});

	it('168 hours; lambda and built-ins agree, the lambda is several times slower', () => {
		const out = runSnippet(examples.fast);
		expect(out).toMatch(/^168 hours\nTrue\n/);
		const [slow, fast] = [...out.matchAll(/(\d+\.\d+) ms/g)].map((m) => Number(m[1]));
		expect(slow).toBeGreaterThan(3 * fast);
	});

	it('the built-in alternatives: max − min, sort + head(2), size()', () => {
		expect(
			run(
				'print((by_grade["kg"].max() - by_grade["kg"].min()).equals(by_grade["kg"].agg(lambda s: s.max() - s.min())))\nh = harvests.sort_values("kg", ascending=False).groupby("grade").head(2)\nprint(h.index.tolist(), "grade" in h.columns, h["kg"].iloc[0])\nprint(by_grade.apply(lambda g: len(g)).equals(by_grade.size()), by_grade.size().tolist())'
			)
		).toBe('True\n[5, 11, 9, 0, 10, 12] True 41.0\nTrue [7, 5, 2]');
	});

	it('TryThis: nlargest(1) keeps a two-level index', () => {
		expect(
			run(
				'r = by_grade.apply(lambda g: g.nlargest(1, "kg"))\nprint(r.index.nlevels, r.index.tolist())'
			)
		).toBe("2 [('A', 9), ('B', 5), ('C', 10)]");
	});
});
