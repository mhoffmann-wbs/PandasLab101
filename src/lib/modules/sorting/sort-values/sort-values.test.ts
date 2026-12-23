import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('sorting/sort-values', () => {
	const out = runSnippet(examples.byGrade);
	const run = (extra: string) =>
		runSnippet(`${examples.byGrade}\nprint("---")\n${extra}`).split('---\n')[1].trim();
	const rows = out
		.trim()
		.split('\n')
		.slice(1)
		.map((r) => r.trim().split(/\s+/));

	it('prints all 15 rows, ids in the sorted order; row 9 (harvest 10) is on top', () => {
		expect(rows).toHaveLength(15);
		expect(rows[0].slice(0, 2)).toEqual(['9', '10']);
		expect(rows.map((r) => r[1])).toEqual([
			'10',
			'1',
			'4',
			'15',
			'5',
			'8',
			'2',
			'6',
			'12',
			'3',
			'7',
			'9',
			'11',
			'13',
			'14'
		]);
	});

	it('seven A, five B, two C, the ungraded one last; kg falls within each grade', () => {
		const grades = rows.map((r) => r[2]);
		expect(grades.filter((g) => g === 'A')).toHaveLength(7);
		expect(grades.filter((g) => g === 'B')).toHaveLength(5);
		expect(grades.filter((g) => g === 'C')).toHaveLength(2);
		expect(rows[14].slice(1)).toEqual(['14', 'NaN', '1.9']);
		for (const g of ['A', 'B', 'C']) {
			const kg = rows.filter((r) => r[2] === g).map((r) => Number(r[3]));
			expect(kg).toEqual([...kg].sort((a, b) => b - a));
		}
	});

	it('TryThis: na_position="first" puts harvest 14 on top', () => {
		expect(
			run(
				'print(harvests.sort_values(["grade", "kg"], ascending=[True, False], na_position="first")["harvest_id"].iloc[0])'
			)
		).toBe('14');
	});

	it('TryThis: ascending=False for all keys: harvest 11 first (grade C, 8.4), harvest 14 still last', () => {
		expect(
			run(
				'r = harvests.sort_values(["grade", "kg"], ascending=False)["harvest_id"].tolist()\nprint(r[0], r[-1])'
			)
		).toBe('11 14');
	});

	it('TryThis: stable sort by kg descending keeps harvest 4 before 11', () => {
		expect(
			run(
				'r = harvests.sort_values("kg", ascending=False, kind="stable")["harvest_id"].tolist()\nprint(r.index(4) < r.index(11), r[5], r[6])'
			)
		).toBe('True 4 11');
	});

	it('the two 8.4 kg harvests are 4 and 11', () => {
		expect(run('print(harvests[harvests["kg"] == 8.4]["harvest_id"].tolist())')).toBe('[4, 11]');
	});

	describe('key= (sort by a computed key)', () => {
		const surname = runSnippet(examples.bySurname);
		const crewRun = (extra: string) =>
			runSnippet(`${examples.bySurname}\nprint("---")\n${extra}`).split('---\n')[1].trim();

		it('ids 5, 1, 3, 4, 6, 2; the name column keeps the full names', () => {
			const rows = surname
				.trim()
				.split('\n')
				.slice(1)
				.map((r) => r.trim().split(/\s{2,}/));
			expect(rows.map((r) => r[1])).toEqual(['5', '1', '3', '4', '6', '2']);
			expect(rows.map((r) => r[2])).toEqual([
				'Jonas Becker',
				'Ayla Demir',
				'Lucía Ferreira',
				'Wanjiru Kamau',
				'Priya Nair',
				'Kenji Watanabe'
			]);
		});

		it('a key that changes the length raises ValueError', () => {
			expect(
				crewRun(
					'try:\n    crew.sort_values("name", key=lambda s: s.iloc[:3])\nexcept Exception as e:\n    print(type(e).__name__)'
				)
			).toBe('ValueError');
		});

		it('with a list of keys the function is called once per key column', () => {
			expect(
				crewRun(
					'seen = []\ndef k(s):\n    seen.append(s.name)\n    return s\ncrew.sort_values(["role", "name"], key=k)\nprint(sorted(seen))'
				)
			).toBe("['name', 'role']");
		});

		it('TryThis: descending starts with Kenji Watanabe', () => {
			expect(
				crewRun(
					'print(crew.sort_values("name", key=lambda s: s.str.split().str[-1], ascending=False)["name"].iloc[0])'
				)
			).toBe('Kenji Watanabe');
		});

		it('TryThis: stable sort by country-name length: Japan, Kenya, India first', () => {
			expect(
				crewRun(
					'print(crew.sort_values("home_country", key=lambda s: s.str.len(), kind="stable")["home_country"].tolist()[:3])'
				)
			).toBe("['Japan', 'Kenya', 'India']");
		});
	});
});
