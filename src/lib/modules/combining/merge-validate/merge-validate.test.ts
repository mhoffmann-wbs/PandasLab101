import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('combining/merge-validate', () => {
	const out = runSnippet(examples.check);
	const run = (extra: string) =>
		runSnippet(`${examples.check}\nprint("---")\n${extra}`).split('---\n')[1];

	it('the explosion: 10 plantings become 60 rows, 6 partners each, readings has 6 per module', () => {
		expect(out.split('\n')[0]).toBe('10 -> 60');
		expect(
			run(
				'print(wide.groupby("planting_id").size().unique().tolist(), readings["module_id"].value_counts().unique().tolist())'
			).trim()
		).toBe('[6] [6]');
	});

	it('one_to_one raises MergeError; one_to_many passes (15); many_to_one from harvests keeps 15', () => {
		expect(out).toContain(
			'MergeError\nMerge keys are not unique in right dataset; not a one-to-one merge\nDuplicates in right:'
		);
		expect(out).toMatch(/\n15\n15\n/);
		expect(run('print(len(harvests))').trim()).toBe('15');
	});

	it('the fix: one mean per module, many_to_one passes, 10 rows', () => {
		expect(out.trimEnd().endsWith('\n10')).toBe(true);
		expect(run('print(len(per_module), per_module.columns.tolist())').trim()).toBe(
			"5 ['module_id', 'temp_c']"
		);
	});

	it('TryThis: many_to_one on plantings x harvests fails on the right side; "1:m" works', () => {
		const h = 'try:\n    plantings.merge(harvests, on="planting_id", validate="many_to_one")\n';
		expect(
			run(`${h}except pd.errors.MergeError as e:\n    print(str(e).splitlines()[0])`).trim()
		).toBe('Merge keys are not unique in right dataset; not a many-to-one merge');
		expect(
			run('print(len(plantings.merge(harvests, on="planting_id", validate="1:m")))').trim()
		).toBe('15');
	});

	it('total section: 146.6 kg stays with many_to_one; the explosion makes 90 rows and 879.6 kg (6x)', () => {
		const o = runSnippet(examples.total);
		expect(o).toBe('15 146.6\n15\nFalse\n30 of 30\n90 879.6\n');
		expect(Math.round(146.6 * 6 * 10) / 10).toBe(879.6);
	});
});
