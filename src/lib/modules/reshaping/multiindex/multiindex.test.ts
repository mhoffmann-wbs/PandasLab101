import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reshaping/multiindex', () => {
	const blocks = runSnippet(examples.select).trimEnd().split('\n\n');
	const slice = runSnippet(examples.slice).trimEnd().split('\n\n');
	const run = (extra: string) =>
		runSnippet(`${examples.select}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('kg per module and grade: 10 rows, levels module_id and grade', () => {
		expect(blocks[0]).toMatch(
			/^module_id\s+grade\nARI\s+A\s+18\.1\n\s+B\s+14\.8\n\s+C\s+4\.9\nCOP\s+A\s+1\.2\n\s+B\s+23\.9\nKEP\s+A\s+18\.0\n\s+C\s+8\.4\nPLA\s+A\s+8\.2\n\s+B\s+6\.2\nTYC\s+B\s+41\.0\nName: kg, dtype: float64\n\['module_id', 'grade'\]$/
		);
		expect(run('print(len(kg), kg.index.nlevels)')).toBe('10 2');
	});

	it('loc["ARI"] drops the outer level: grade is the index', () => {
		expect(blocks[1]).toMatch(/^grade\nA\s+18\.1\nB\s+14\.8\nC\s+4\.9\nName: kg, dtype: float64$/);
	});

	it('a tuple gives one number, with or without parentheses', () => {
		expect(blocks[2]).toBe('18.1');
		expect(run('print(kg.loc["ARI", "A"], type(kg.loc[("ARI", "A")]).__name__)')).toBe(
			'18.1 float64'
		);
	});

	it('xs on grade A gives four modules; TYC has no A', () => {
		expect(blocks[3]).toMatch(
			/^module_id\nARI\s+18\.1\nCOP\s+1\.2\nKEP\s+18\.0\nPLA\s+8\.2\nName: kg, dtype: float64$/
		);
		expect(run('print("TYC" in kg.xs("A", level="grade").index)')).toBe('False');
	});

	it('plain loc on an inner-level label raises KeyError', () => {
		expect(
			run(
				'for k in ["A", ("ARI", "D")]:\n    try:\n        kg.loc[k]\n    except KeyError as e:\n        print(repr(e))'
			)
		).toBe("KeyError('A')\nKeyError(('ARI', 'D'))");
	});

	it('IndexSlice[:, "A"] gives the same four rows as xs; the range selection gives five', () => {
		expect(slice[0]).toMatch(
			/^module_id\nARI\s+18\.1\nCOP\s+1\.2\nKEP\s+18\.0\nPLA\s+8\.2\nName: kg, dtype: float64$/
		);
		expect(slice[1]).toMatch(
			/^module_id\s+grade\nARI\s+A\s+18\.1\n\s+C\s+4\.9\nCOP\s+A\s+1\.2\nKEP\s+A\s+18\.0\n\s+C\s+8\.4\nName: kg, dtype: float64$/
		);
		expect(
			run(
				'print(kg.loc[(slice(None), "A")].equals(kg.xs("A", level="grade")), len(kg.loc[pd.IndexSlice["ARI":"KEP", ["A", "C"]]]))'
			)
		).toBe('True 5');
	});

	it('reset_index gives the columns module_id, grade, kg and a 0 to 9 index', () => {
		expect(slice[2]).toMatch(/^\s+module_id grade\s+kg\n0\s+ARI\s+A\s+18\.1\n/);
		expect(slice[2].trimEnd().split('\n').pop()).toMatch(/^9\s+TYC\s+B\s+41\.0$/);
		expect(
			run('r = kg.reset_index()\nprint(list(r.columns), r.index.tolist() == list(range(10)))')
		).toBe("['module_id', 'grade', 'kg'] True");
	});

	it('TryThis: xs on the outer level, drop_level=False, outer slice, list of tuples, frame', () => {
		expect(run('print(kg.xs("ARI", level="module_id").equals(kg.loc["ARI"]))')).toBe('True');
		expect(
			run('r = kg.xs("A", level="grade", drop_level=False)\nprint(r.index.names, len(r))')
		).toBe("['module_id', 'grade'] 4");
		expect(run('print(len(kg.loc["ARI":"COP"]), kg.index.is_monotonic_increasing)')).toBe('5 True');
		expect(
			run('r = kg.loc[[("ARI", "A")]]\nprint(type(r).__name__, len(r), r.index.nlevels)')
		).toBe('Series 1 2');
		expect(run('r = kg.to_frame().loc[(slice(None), "A"), :]\nprint(r.shape, r.index.names)')).toBe(
			"(4, 1) ['module_id', 'grade']"
		);
	});
});
