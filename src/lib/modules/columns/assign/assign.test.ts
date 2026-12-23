import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('columns/assign', () => {
	const out = runSnippet(examples.assign);
	const run = (extra: string) =>
		runSnippet(`${examples.assign}\nprint("---")\n${extra}`).split('---\n')[1];

	it('assign leaves the original alone (False), plain assignment changes it (True)', () => {
		const blocks = out.split('\n\n');
		expect(blocks[0].split('\n')[0]).toBe('False');
		expect(blocks[0]).toMatch(
			/0\s+Lunar Red\s+6\.0\n1\s+Butterhead\s+6\.0\n2\s+Regolith Gold\s+7\.0/
		);
		expect(blocks[1].trim()).toBe('True');
	});

	it('the chain has span_c and wide; only Bloomsdale and Tycho Early (8.0) are wide', () => {
		const rows = out.split('\n\n')[2].trim().split('\n').slice(1);
		expect(rows).toHaveLength(8);
		const wide = rows.filter((r) => r.trim().endsWith('True'));
		expect(wide).toHaveLength(2);
		expect(wide[0]).toContain('Bloomsdale');
		expect(wide[1]).toContain('Tycho Early');
		expect(wide.every((r) => r.includes('8.0'))).toBe(true);
	});

	it('TryThis: both columns in one assign call give the same table as the chain', () => {
		expect(
			run(
				`one = pd.read_csv("crops.csv").assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"], wide=lambda d: d["span_c"] > 7)\nprint(one.equals(chain))`
			).trim()
		).toBe('True');
	});

	it('TryThis: a single value fills every row; new columns land at the end', () => {
		expect(
			run(
				'crops["unit"] = "C"\nprint(crops["unit"].tolist() == ["C"] * 8, crops.columns.tolist()[-1])'
			).trim()
		).toBe('True unit');
		expect(run('print(crops.columns.tolist()[-1], wide.columns.tolist()[-1])').trim()).toBe(
			'span_c span_c'
		);
	});

	it('the second assign needs the lambda: crops has no span_c in a fresh table', () => {
		expect(
			run(
				`fresh = pd.read_csv("crops.csv")\ntry:\n    fresh.assign(wide=fresh["span_c"] > 7)\nexcept KeyError:\n    print("KeyError")`
			).trim()
		).toBe('KeyError');
	});

	it('TryThis: query then assign gives 5 rows (labels 0, 4, 5, 6, 7); the original is untouched', () => {
		expect(
			run(
				'fresh = pd.read_csv("crops.csv")\nq = fresh.query("temp_min_c >= 18").assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"])\nprint(len(q), q.index.tolist(), "span_c" in fresh.columns)'
			).trim()
		).toBe('5 [0, 4, 5, 6, 7] False');
	});
});
