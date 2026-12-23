import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';
import frames from './frames.ts';

const south = `import pandas as pd
readings = pd.read_csv("readings.csv")
x = ${frames.south}
`;
const run = (code: string) => runSnippet(`${south}${code}`).trim();

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('combining/concat', () => {
	it('stacking ARI and KEP gives 12 rows, ARI first (labels 18-23), then KEP (12-17)', () => {
		expect(run('print(len(x), list(x.index))')).toBe(
			'12 [18, 19, 20, 21, 22, 23, 12, 13, 14, 15, 16, 17]'
		);
		expect(run('print(list(x["module_id"]))')).toBe(
			"['ARI', 'ARI', 'ARI', 'ARI', 'ARI', 'ARI', 'KEP', 'KEP', 'KEP', 'KEP', 'KEP', 'KEP']"
		);
	});

	it('labels can repeat: concatenating a table with itself repeats them', () => {
		expect(run('print(pd.concat([x, x]).index.is_unique, x.index.is_unique)')).toBe('False True');
	});

	it('ignore_index=True renumbers 0..n-1', () => {
		expect(
			run(
				'y = pd.concat([readings[readings["module_id"] == "ARI"], readings[readings["module_id"] == "KEP"]], ignore_index=True)\nprint(list(y.index))'
			)
		).toBe('[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]');
	});

	it('late readings: 30 + 2 rows, new rows get labels 30 and 31, columns unchanged', () => {
		const out = runSnippet(examples.late);
		expect(out.split('\n').slice(0, 2)).toEqual(['30 2', '32']);
		expect(out).toContain(
			'30        1001       ARI  2041-03-14 07:00:00    27.9          61.0    812.0'
		);
		expect(out).toContain(
			'31        1002       KEP  2041-03-14 07:00:00    20.4          66.5    790.0'
		);
	});

	it('TryThis: plantings + harvests: 4 rows, 9 columns, gaps are NaN, int columns turn float64, labels repeat', () => {
		const o = run(
			'p = pd.read_csv("plantings.csv"); h = pd.read_csv("harvests.csv")\nz = pd.concat([p.head(2), h.head(2)])\nprint(z.shape)\nprint(z.dtypes.astype(str).to_dict())\nprint(list(z.index))\nprint(z["kg"].isna().tolist(), z["module_id"].isna().tolist())\nprint(p["crop_id"].dtype, p["plants"].dtype, h["harvest_id"].dtype)'
		);
		expect(o).toBe(
			[
				'(4, 9)',
				"{'planting_id': 'int64', 'crop_id': 'float64', 'module_id': 'str', 'sown': 'str', 'plants': 'float64', 'harvest_id': 'float64', 'harvested': 'str', 'kg': 'float64', 'grade': 'str'}",
				'[0, 1, 0, 1]',
				'[True, True, False, False] [False, False, True, True]',
				'int64 int64 int64'
			].join('\n')
		);
	});

	it('keys section: dict gives a (source, row) index; KEP has 6 rows labelled 12-17; means 27.27 / 19.85', () => {
		const o = runSnippet(examples.keys);
		expect(o).toContain("['source', 'row']");
		expect(o).toContain('ARI    18   2041-03-14 06:00:00    25.6');
		expect(o).toContain('(6, 6)\n19.7\n');
		expect(o).toMatch(/ARI\s+27\.266667\nKEP\s+19\.850000/);
		expect(
			runSnippet(
				`${examples.keys}\nprint("---")\nprint(south.loc["KEP"].index.tolist(), len(south))`
			).split('---\n')[1]
		).toBe('[12, 13, 14, 15, 16, 17] 12\n');
	});

	it('TryThis: join="inner" keeps only planting_id (4 rows, 1 column, no NaN); axis=1 aligns by label', () => {
		expect(
			run(
				'p = pd.read_csv("plantings.csv"); h = pd.read_csv("harvests.csv")\n' +
					'z = pd.concat([p.head(2), h.head(2)], join="inner")\nprint(z.shape, list(z.columns), z.isna().sum().sum())\n' +
					'a = pd.concat([p.head(3), h.head(2)], axis=1)\nprint(a.shape, a.iloc[2, 5:].isna().tolist(), list(a.columns).count("planting_id"))'
			)
		).toBe("(4, 1) ['planting_id'] 0\n(3, 10) [True, True, True, True, True] 2");
	});
});
