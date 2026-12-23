import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reshaping/pivot-table', () => {
	const out = runSnippet(examples.kg);
	const load =
		'import pandas as pd\n' +
		['plantings', 'harvests'].map((t) => `${t} = pd.read_csv("${t}.csv")`).join('\n') +
		'\n';
	const run = (code: string) => runSnippet(load + code).trim();
	const kg =
		'harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")';

	it('the sum table: 8 plantings by 3 grades, NaN where a pair never happened', () => {
		expect(out).toMatch(/^1\s+12\.6\s+14\.8\s+NaN$/m);
		expect(out).toMatch(/^3\s+18\.0\s+NaN\s+8\.4$/m);
		expect(out).toMatch(/^5\s+NaN\s+41\.0\s+NaN$/m);
		expect(run(`t = ${kg}\nprint(t.shape, t.isna().sum().sum())`)).toBe('(8, 3) 11');
		expect(run(`t = ${kg}\nprint(t.index.name, t.columns.name, t.columns.tolist())`)).toBe(
			"planting_id grade ['A', 'B', 'C']"
		);
	});

	it('all columns are float64', () => {
		expect(out).toMatch(/^A\s+float64$/m);
		expect(out).toMatch(/^C\s+float64$/m);
	});

	it('the pair (3, A) has two harvests, 9.6 + 8.4 = 18.0; the default aggfunc mean gives 9.0', () => {
		expect(
			run(
				'print(harvests[(harvests["planting_id"] == 3) & (harvests["grade"] == "A")]["kg"].tolist())'
			)
		).toBe('[9.6, 8.4]');
		expect(
			run(
				'print(harvests.pivot_table(index="planting_id", columns="grade", values="kg").loc[3, "A"])'
			)
		).toBe('9.0');
		expect(run(`print(${kg}.loc[3, "A"])`)).toBe('18.0');
	});

	it('pivot on the same pair raises ValueError, pivot_table does not', () => {
		expect(
			run(
				'try:\n    harvests.pivot(index="planting_id", columns="grade", values="kg")\nexcept ValueError as e:\n    print("ValueError")'
			)
		).toBe('ValueError');
	});

	it('fill_value=0 fills the NaN cells, the columns stay float64', () => {
		expect(out).toMatch(/^1\s+12\.6\s+14\.8\s+0\.0$/m);
		expect(out).toMatch(/^5\s+0\.0\s+41\.0\s+0\.0$/m);
		expect(
			run(
				't = harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)\n' +
					'print(t.isna().sum().sum(), t.dtypes.unique().tolist())'
			)
		).toBe("0 [dtype('float64')]");
	});

	it('the harvest without a grade (id 14, planting 8, 1.9 kg) is dropped, like in groupby', () => {
		expect(
			run(
				'print(harvests[harvests["grade"].isna()][["harvest_id", "planting_id", "kg"]].values.tolist())'
			)
		).toBe('[[14.0, 8.0, 1.9]]');
		expect(run(`print(round(${kg}.sum().sum(), 1), round(harvests["kg"].sum(), 1))`)).toBe(
			'144.7 146.6'
		);
		expect(run(`print(round(harvests["kg"].sum() - ${kg}.sum().sum(), 1))`)).toBe('1.9');
	});

	it('the same as groupby([...]).sum().unstack()', () => {
		expect(
			run(
				`g = harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack()\nprint(g.equals(${kg}))`
			)
		).toBe('True');
	});

	it('crosstab counts pairs as int64, 0 where none; the NaN grade is not counted', () => {
		expect(out).toMatch(/^3\s+2\s+0\s+1$/m);
		expect(out).toMatch(/^8\s+1\s+0\s+0$/m);
		expect(out.split('\n\n')[2]).toMatch(/^grade\s+A\s+B\s+C$/m);
		expect(
			run(
				't = pd.crosstab(harvests["planting_id"], harvests["grade"])\nprint(t.dtypes.unique().tolist(), t.sum().sum())'
			)
		).toBe("[dtype('int64')] 14");
	});

	it('TryThis: count with aggfunc="count" and fill_value=0 equals crosstab', () => {
		expect(
			run(
				't = harvests.pivot_table(index="planting_id", columns="grade", values="harvest_id", aggfunc="count", fill_value=0)\n' +
					'print(t.equals(pd.crosstab(harvests["planting_id"], harvests["grade"])), t.dtypes.unique().tolist())'
			)
		).toBe("True [dtype('int64')]");
	});

	it('TryThis: kg per module and grade after a merge', () => {
		expect(
			run(
				't = harvests.merge(plantings, on="planting_id").pivot_table(index="module_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)\n' +
					'print(t.index.tolist())\nprint(t.loc["TYC"].tolist(), t.loc["ARI"].tolist(), t.loc["KEP"].tolist())'
			)
		).toBe(
			"['ARI', 'COP', 'KEP', 'PLA', 'TYC']\n[0.0, 41.0, 0.0] [18.1, 14.8, 4.9] [18.0, 0.0, 8.4]"
		);
	});

	it('TryThis: margins=True adds an All row and column', () => {
		expect(
			run(
				`t = harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum", margins=True)\nprint(t.index[-1], t.columns[-1], round(t.loc["All", "All"], 1))`
			)
		).toBe('All All 144.7');
	});
});
