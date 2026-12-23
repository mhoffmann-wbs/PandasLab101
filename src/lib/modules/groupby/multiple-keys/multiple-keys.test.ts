import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import { sqlRows } from '#lib/sql/engines/node.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('groupby/multiple-keys', () => {
	const out = runSnippet(examples.grades);
	const run = (extra: string) =>
		runSnippet(`${examples.grades}\nprint("---")\n${extra}`).split('---\n')[1];

	it('13 groups, sorted by planting_id then grade; repeated outer labels are blank; harvest 14 is left out', () => {
		expect(out).toContain(
			[
				'planting_id  grade',
				'1            A        12.6',
				'             B        14.8',
				'2            A         5.5',
				'             C         4.9',
				'3            A        18.0',
				'             C         8.4',
				'4            A         5.8',
				'             B         6.2',
				'5            B        41.0',
				'6            B        22.5',
				'7            A         1.2',
				'             B         1.4',
				'8            A         2.4',
				'Name: kg, dtype: float64'
			].join('\n')
		);
		expect(run('print(len(per_grade))').trim()).toBe('13');
		expect(
			run(
				'print(harvests[harvests["planting_id"] == 8][["harvest_id", "kg", "grade"]].to_string())'
			)
		).toContain('14  1.9   NaN');
	});

	it('planting 3 has two A harvests, 9.6 + 8.4 = 18.0; planting 5 has no A', () => {
		expect(
			run(
				'print(harvests[(harvests.planting_id == 3) & (harvests.grade == "A")]["kg"].tolist())'
			).trim()
		).toBe('[9.6, 8.4]');
		expect(run('print(per_grade.loc[(3, "A")])').trim()).toBe('18.0');
		expect(run('print((5, "A") in per_grade.index)').trim()).toBe('False');
	});

	it('the index has two levels named after the keys', () => {
		expect(out).toContain("['planting_id', 'grade']");
		expect(run('print(per_grade.index.nlevels, type(per_grade.index).__name__)').trim()).toBe(
			'2 MultiIndex'
		);
	});

	it('reset_index gives a flat DataFrame: planting_id, grade, kg, index 0..12', () => {
		expect(out).toContain('    planting_id grade    kg\n0             1     A  12.6');
		expect(
			run(
				'f = per_grade.reset_index()\nprint(list(f.columns), f.index.tolist() == list(range(13)), type(f).__name__)'
			).trim()
		).toBe("['planting_id', 'grade', 'kg'] True DataFrame");
	});

	it('TryThis: as_index=False equals reset_index()', () => {
		expect(
			run(
				'f = harvests.groupby(["planting_id", "grade"], as_index=False)["kg"].sum()\nprint(f.equals(per_grade.reset_index()), list(f.columns))'
			).trim()
		).toBe("True ['planting_id', 'grade', 'kg']");
	});

	it('TryThis: loc with a tuple and with one label', () => {
		expect(run('print(per_grade.loc[3].to_dict())').trim()).toBe("{'A': 18.0, 'C': 8.4}");
	});

	it('TryThis: swapped keys give the same groups, sorted by grade first', () => {
		expect(
			run(
				's = harvests.groupby(["grade", "planting_id"])["kg"].sum()\nprint(len(s), list(s.index)[:3])'
			).trim()
		).toBe("13 [('A', 1), ('A', 2), ('A', 3)]");
	});

	it('TryThis: dropna=False adds the group (8, NaN) with 1.9 kg', () => {
		expect(
			run(
				's = harvests.groupby(["planting_id", "grade"], dropna=False)["kg"].sum()\nprint(len(s), s.iloc[-1], s.index[-1][0], s.index[-1][1] != s.index[-1][1])'
			).trim()
		).toBe('14 1.9 8 True');
	});

	describe('unstack', () => {
		const wout = runSnippet(examples.wide);
		const [table, shape] = wout.split('\n\n');
		const wrun = (extra: string) =>
			runSnippet(`${examples.wide}\nprint("---")\n${extra}`).split('---\n')[1].trim();

		it('8 rows, columns A B C; 11 NaN of 24 cells; planting 5 only has a B', () => {
			expect(shape.trim()).toBe('(8, 3)');
			const lines = table.trim().split('\n');
			expect(lines[0].trim().split(/\s+/)).toEqual(['grade', 'A', 'B', 'C']);
			expect(lines[1].trim()).toBe('planting_id');
			expect(lines.slice(2).map((l) => l.trim().split(/\s+/)[0])).toEqual([
				'1',
				'2',
				'3',
				'4',
				'5',
				'6',
				'7',
				'8'
			]);
			expect(table.match(/NaN/g)).toHaveLength(11);
			expect(lines[6].trim().split(/\s+/)).toEqual(['5', 'NaN', '41.0', 'NaN']);
		});

		it('TryThis: fill_value=0 leaves no NaN', () => {
			expect(
				wrun(
					't = per_grade.unstack(fill_value=0)\nprint(t.isna().sum().sum(), (t == 0).sum().sum())'
				)
			).toBe('0 11');
		});

		it('TryThis: planting 3 grade A: total 18.0, n 2', () => {
			expect(
				wrun(
					'r = harvests.groupby(["planting_id", "grade"]).agg(total=("kg", "sum"), n=("kg", "size"))\nprint(r.loc[(3, "A")].tolist())'
				)
			).toBe('[18.0, 2.0]');
		});
	});
});

describe('groupby/multiple-keys: SQL', () => {
	it.each(['postgres', 'sqlite'] as const)(
		'%s: without the WHERE, GROUP BY keeps a NULL group for planting 8',
		async (d) => {
			const rows = await sqlRows(
				d,
				'SELECT planting_id, grade, SUM(kg) FROM harvests GROUP BY planting_id, grade ORDER BY planting_id, grade NULLS LAST'
			);
			expect(rows).toHaveLength(14);
			expect(rows.at(-1)?.slice(0, 2)).toEqual([8, null]);
			expect(Number(rows.at(-1)?.[2])).toBe(1.9);
		}
	);
});
