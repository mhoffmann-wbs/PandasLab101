import { describe, expect, it } from 'vitest';
import { sqlRows } from '#lib/sql/engines/node.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reading/value-counts', () => {
	const out = runSnippet(examples.grades);
	const run = (extra: string) =>
		runSnippet(`${examples.grades}\nprint("---")\n${extra}`).split('---\n')[1];

	it('counts A 7, B 5, C 2: 14 of 15 rows; index named grade, Series named count', () => {
		const first = out.split('\n\n')[0];
		expect(first).toMatch(/^grade\nA\s+7\nB\s+5\nC\s+2\nName: count, dtype: int64/);
		expect(run('print(len(harvests), harvests["grade"].value_counts().sum())').trim()).toBe(
			'15 14'
		);
	});

	it('dropna=False adds NaN with a count of 1', () => {
		const second = out.split('\n\n')[1];
		expect(second).toMatch(/^grade\nA\s+7\nB\s+5\nC\s+2\nNaN\s+1\nName: count/);
	});

	it('TryThis: normalize gives proportions named proportion; with dropna=False A is 7/15', () => {
		const n = run('print(harvests["grade"].value_counts(normalize=True))');
		expect(n).toMatch(/A\s+0\.5000+\n/);
		expect(n).toContain('Name: proportion');
		const n2 = run('print(harvests["grade"].value_counts(normalize=True, dropna=False))');
		expect(n2).toMatch(/A\s+0\.466667/);
	});

	it('TryThis: ascending=True starts with C', () => {
		expect(run('print(harvests["grade"].value_counts(ascending=True).index[0])').trim()).toBe('C');
	});

	it('TryThis: planting modules tie at 2 in order of first appearance (ARI, KEP, PLA)', () => {
		const out2 = run(
			'p = pd.read_csv("plantings.csv")["module_id"]\nvc = p.value_counts()\nprint(vc.to_dict())\nprint(p.drop_duplicates().tolist())'
		);
		expect(out2).toContain("{'COP': 3, 'ARI': 2, 'KEP': 2, 'PLA': 2, 'TYC': 1}");
		expect(out2).toContain("['ARI', 'KEP', 'PLA', 'TYC', 'COP']");
	});

	it('TryThis: nunique is 3, unique lists A, B, C, nan', () => {
		expect(run('print(harvests["grade"].nunique())').trim()).toBe('3');
		expect(run('print(list(harvests["grade"].unique()))').trim()).toBe("['A', 'B', 'C', nan]");
	});
});

describe('reading/value-counts: SQL', () => {
	it.each(['postgres', 'sqlite'] as const)(
		'%s: the SQL comparison: GROUP BY without WHERE adds a NULL group with count 1',
		async (d) => {
			expect(
				await sqlRows(
					d,
					'SELECT grade, COUNT(*) FROM harvests GROUP BY grade ORDER BY grade NULLS LAST'
				)
			).toEqual([
				['A', 7],
				['B', 5],
				['C', 2],
				[null, 1]
			]);
		}
	);
});
