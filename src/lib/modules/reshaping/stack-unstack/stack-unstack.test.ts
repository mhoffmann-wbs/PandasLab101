import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reshaping/stack-unstack', () => {
	const out = runSnippet(examples.roundtrip);
	const load =
		'import pandas as pd\n' +
		'harvests = pd.read_csv("harvests.csv")\n' +
		'per_grade = harvests.groupby(["planting_id", "grade"])["kg"].sum()\n';
	const run = (code: string) => runSnippet(load + code).trim();

	it('unstack: 8 plantings x columns A, B, C (named grade), 13 of 24 cells filled, NaN elsewhere', () => {
		expect(out).toContain(
			[
				'grade           A     B    C',
				'planting_id                 ',
				'1            12.6  14.8  NaN',
				'2             5.5   NaN  4.9',
				'3            18.0   NaN  8.4',
				'4             5.8   6.2  NaN',
				'5             NaN  41.0  NaN',
				'6             NaN  22.5  NaN',
				'7             1.2   1.4  NaN',
				'8             2.4   NaN  NaN'
			].join('\n')
		);
		expect(out).toContain("Index(['A', 'B', 'C'], dtype='str', name='grade')");
		expect(
			run(
				't = per_grade.unstack()\n' +
					'print(t.shape, t.notna().sum().sum(), t.size, t.dtypes.unique().tolist(), t.index.name)'
			)
		).toBe("(8, 3) 13 24 [dtype('float64')] planting_id");
	});

	it('harvest 14 (no grade) is not in the table: the total is the graded kg only', () => {
		expect(run('print(harvests["grade"].isna().sum(), harvests.loc[13, "planting_id"])')).toBe(
			'1 8'
		);
		expect(
			run('print(round(per_grade.unstack().sum().sum(), 1), round(harvests["kg"].sum(), 1))')
		).toBe('144.7 146.6');
	});

	it('fill_value=0 fills the gaps with 0.0 and keeps float64', () => {
		expect(
			run(
				't = per_grade.unstack(fill_value=0)\n' +
					'print(t.dtypes.unique().tolist(), t.loc[1, "C"], t.isna().sum().sum())'
			)
		).toBe("[dtype('float64')] 0.0 0");
	});

	it('size().unstack(fill_value=0) is an integer count table; planting 3 has 2 A harvests', () => {
		expect(
			run(
				'c = harvests.groupby(["planting_id", "grade"]).size().unstack(fill_value=0)\n' +
					'print(c.dtypes.unique().tolist(), c.loc[3, "A"], c.shape, c.to_numpy().sum())'
			)
		).toBe("[dtype('int64')] 2 (8, 3) 14");
	});

	it('stack keeps the NaN cells: 24 rows; dropna gives back the 13 pairs, equal to per_grade', () => {
		expect(out).toMatch(/^24$/m);
		expect(
			run(
				't = per_grade.unstack()\n' +
					's = t.stack()\n' +
					'print(len(s), s.index.names.__repr__(), type(s).__name__)\n' +
					'd = s.dropna()\n' +
					'print(len(d), d.index.equals(per_grade.index), (d.to_numpy() == per_grade.to_numpy()).all())'
			)
		).toBe("24 FrozenList(['planting_id', 'grade']) Series\n13 True True");
		expect(out).toContain('dtype: float64');
	});

	it('the pivot_table in the stack step has the same shape as the unstacked table', () => {
		expect(
			run(
				'p = harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")\n' +
					'print(p.equals(per_grade.unstack()), len(p.stack()), len(p.stack().dropna()))'
			)
		).toBe('True 24 13');
	});

	it('TryThis: unstack(0) gives 3 rows and 8 columns; unstack("planting_id") is the same', () => {
		expect(
			run(
				'u = per_grade.unstack(0)\n' +
					'print(u.shape, u.index.tolist(), u.equals(per_grade.unstack("planting_id")))'
			)
		).toBe("(3, 8) ['A', 'B', 'C'] True");
	});

	it('TryThis: column totals A 45.5, B 85.9, C 13.3, with and without fill_value', () => {
		expect(
			run(
				'a = per_grade.unstack().sum().round(1).to_dict()\n' +
					'b = per_grade.unstack(fill_value=0).sum().round(1).to_dict()\n' +
					'print(a, a == b)'
			)
		).toBe("{'A': 45.5, 'B': 85.9, 'C': 13.3} True");
	});

	it('TryThis: DataFrame.unstack adds an inner column level (columns become a MultiIndex)', () => {
		expect(
			run(
				'u = per_grade.unstack().stack().to_frame("kg").unstack()\n' +
					'print(type(u.columns).__name__, u.columns.nlevels, u.shape)'
			)
		).toBe('MultiIndex 2 (8, 3)');
	});

	it('flat section: reset_index keeps the name grade on the columns, rename_axis(columns=None) removes it; same either order', () => {
		const o = runSnippet(examples.flat);
		expect(o).toContain("['planting_id', 'A', 'B', 'C'] grade\n");
		expect(o).toContain("['planting_id', 'A', 'B', 'C'] None\n");
		expect(o).toMatch(/^grade\s+planting_id\s+A\s+B\s+C$/m);
		expect(o).toMatch(/^0\s+1\s+12\.6\s+14\.8\s+0\.0$/m);
		expect(o).toMatch(/^7\s+8\s+2\.4\s+0\.0\s+0\.0$/m);
		expect(o).toMatch(/^\s+planting_id\s+A\s+B\s+C$/m);
		expect(
			runSnippet(
				`${examples.flat}\nprint("---")\nprint(report.index.tolist(), flat.index.tolist(), report.equals(flat), table.rename_axis(columns=None).reset_index().equals(flat))`
			).split('---\n')[1]
		).toBe('[0, 1, 2, 3, 4, 5, 6, 7] [0, 1, 2, 3, 4, 5, 6, 7] True True\n');
	});

	it('TryThis: duplicate pairs raise ValueError in unstack; a third level unstacks only the last', () => {
		const code = `import pandas as pd
harvests = pd.read_csv("harvests.csv")
plantings = pd.read_csv("plantings.csv")
try:
    harvests.set_index(["planting_id", "grade"])["kg"].unstack()
except ValueError as e:
    print("ValueError", e)
s = harvests.merge(plantings, on="planting_id").groupby(["module_id", "planting_id", "grade"])["kg"].sum()
print(len(s), s.index.nlevels)
u = s.unstack()
print(u.shape, u.index.names, list(u.columns))
v = s.unstack("planting_id")
print(v.shape, v.index.names, list(v.columns))`;
		expect(runSnippet(code)).toBe(
			"ValueError Index contains duplicate entries, cannot reshape\n13 3\n(8, 3) ['module_id', 'planting_id'] ['A', 'B', 'C']\n(10, 8) ['module_id', 'grade'] [1, 2, 3, 4, 5, 6, 7, 8]\n"
		);
	});
});
