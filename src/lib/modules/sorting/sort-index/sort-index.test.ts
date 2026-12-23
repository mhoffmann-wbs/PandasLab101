import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('sorting/sort-index', () => {
	const out = runSnippet(examples.fresh);
	const run = (extra: string) =>
		runSnippet(`${examples.fresh}\nprint("---")\n${extra}`).split('---\n')[1].trim();
	const [fresh, withIndex, sorted, counts] = out.split('\n\n');
	const first = (t: string) =>
		t
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/)[0]);

	it('reset_index(drop=True) gives 0, 1, 2', () => {
		expect(first(fresh)).toEqual(['0', '1', '2']);
		expect(fresh).not.toContain('index');
	});

	it('without drop the old labels 5, 11, 2 become a column named index', () => {
		expect(withIndex.trim().split('\n')[0].trim().split(/\s+/)[0]).toBe('index');
		const rows = withIndex
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/));
		expect(rows.map((r) => r[1])).toEqual(['5', '11', '2']);
	});

	it('sort_index puts the rows back in the order 2, 5, 11', () => {
		expect(first(sorted)).toEqual(['2', '5', '11']);
	});

	it('value_counts().sort_index() is alphabetical', () => {
		const rows = counts
			.trim()
			.split('\n')
			.slice(1, 5)
			.map((r) => r.trim().split(/\s+/));
		expect(rows).toEqual([
			['botanist', '2'],
			['commander', '1'],
			['engineer', '2'],
			['nutritionist', '1']
		]);
	});

	it('TryThis: sort_values then sort_index restores the original table', () => {
		expect(run('print(harvests.sort_values("kg").sort_index().equals(harvests))')).toBe('True');
	});

	it('TryThis: descending role counts start with nutritionist', () => {
		expect(run('print(crew["role"].value_counts().sort_index(ascending=False).index[0])')).toBe(
			'nutritionist'
		);
	});

	it('TryThis: reset_index(drop=True) after head(3) gives [0, 1, 2]', () => {
		expect(
			run('print(harvests.sort_values("kg").head(3).reset_index(drop=True).index.tolist())')
		).toBe('[0, 1, 2]');
	});

	describe('sort_index(axis=1)', () => {
		const cout = runSnippet(examples.columns);
		const [lists, head] = cout.split('\n\n');
		const crun = (extra: string) =>
			runSnippet(`${examples.columns}\nprint("---")\n${extra}`).split('---\n')[1].trim();

		it('columns come out alphabetical, descending reversed, file order unchanged', () => {
			expect(lists.trim().split('\n')).toEqual([
				"['harvest_id', 'planting_id', 'harvested', 'kg', 'grade']",
				"['grade', 'harvest_id', 'harvested', 'kg', 'planting_id']",
				"['planting_id', 'kg', 'harvested', 'harvest_id', 'grade']"
			]);
		});

		it('values do not move: row 0 still has harvest 1, planting 3, 9.6 kg', () => {
			expect(head.trim().split('\n')[1].trim().split(/\s+/)).toEqual([
				'0',
				'A',
				'1',
				'2041-02-24',
				'9.6',
				'3'
			]);
		});

		it('without axis=1 the rows are sorted, not the columns', () => {
			expect(
				crun('print(harvests.sort_index().columns.tolist() == harvests.columns.tolist())')
			).toBe('True');
		});

		it('TryThis: groupby sum then reset_index gives 2 columns, grade and kg', () => {
			expect(
				crun(
					'r = harvests.groupby("grade")["kg"].sum().reset_index()\nprint(r.shape[1], r.columns.tolist())'
				)
			).toBe("2 ['grade', 'kg']");
		});
	});
});
