import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de.}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('columns/map-apply', () => {
	const out = runSnippet(examples.grades);
	const run = (extra: string) =>
		runSnippet(`${examples.grades}\nprint("---")\n${extra}`).split('---\n')[1];

	it('the last four points are 2, 1, NaN (harvest 14), 3; float64', () => {
		const block = out.split('\n\n')[0];
		expect(block).toMatch(
			/^11\s+2\.0\n12\s+1\.0\n13\s+NaN\n14\s+3\.0\nName: grade, dtype: float64\nfloat64$/
		);
		expect(
			run('print(int(harvests.loc[13, "harvest_id"]), harvests.loc[13, "grade"])').trim()
		).toBe('14 nan');
	});

	it('apply with kg * 2 equals the vectorised version', () => {
		expect(out.split('\n\n')[1].trim()).toBe('True');
	});

	it('the function splits harvests into 11 small and 4 big', () => {
		const block = out.split('\n\n')[2];
		expect(block).toMatch(/^kg\nsmall\s+11\nbig\s+4\n/);
		expect(
			run(
				'import numpy as np\nv = np.where(harvests["kg"] > 10, "big", "small")\nprint(v.tolist() == harvests["kg"].apply(label).tolist())'
			).trim()
		).toBe('True');
	});

	it('TryThis: without "C" there are 3 missing values (harvests 11, 13 -> index 10, 12, plus 14)', () => {
		expect(
			run(
				'p = harvests["grade"].map({"A": 3, "B": 2})\nprint(p.isna().sum(), harvests.loc[p.isna(), "harvest_id"].tolist())'
			).trim()
		).toBe('3 [11, 13, 14]');
	});

	it('TryThis: text map keeps NaN for the ungraded harvest', () => {
		expect(
			run(
				't = harvests["grade"].map({"A": "excellent", "B": "good", "C": "fair"})\nprint(t.iloc[0], t.isna().sum())'
			).trim()
		).toBe('excellent 1');
	});

	it('TryThis: a lambda with .lower() fails on the missing grade (AttributeError)', () => {
		expect(
			run(
				'try:\n    harvests["grade"].map(lambda g: g.lower())\nexcept Exception as e:\n    print(type(e).__name__)'
			).trim()
		).toBe('AttributeError');
	});

	it('a value that is not a key becomes NaN and an int dict gives float64', () => {
		expect(run('print(harvests["grade"].map({"A": 3, "B": 2, "C": 1}).isna().sum())').trim()).toBe(
			'1'
		);
	});
});
