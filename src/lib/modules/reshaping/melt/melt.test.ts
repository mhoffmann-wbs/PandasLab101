import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reshaping/melt', () => {
	const out = runSnippet(examples.week);
	const load =
		'import pandas as pd\nrota = pd.read_csv("rota.csv")\n' +
		'long = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")\n' +
		'shifts = long.dropna()\n';
	const run = (code: string) => runSnippet(load + code).trim();

	it('panel: shapes (5, 9), (35, 4), (25, 4) and the module counts', () => {
		expect(out).toMatch(/^\(5, 9\)\n\(35, 4\)\n\(25, 4\)/);
		expect(out).toMatch(/KEP\s+6/);
		expect(out).toMatch(/TYC\s+5/);
		expect(out).toMatch(/ARI\s+5/);
		expect(out).toMatch(/PLA\s+5/);
		expect(out).toMatch(/COP\s+4/);
	});

	it('goes column by column: five mon rows, then five tue rows', () => {
		expect(run('print(long["day"].tolist()[:11])')).toBe(
			"['mon', 'mon', 'mon', 'mon', 'mon', 'tue', 'tue', 'tue', 'tue', 'tue', 'wed']"
		);
		expect(run('print(long["crew_id"].tolist()[:5])')).toBe('[2, 3, 4, 5, 6]');
	});

	it('days off stay as 10 NaN rows; dropna leaves 25', () => {
		expect(run('print(long["module_id"].isna().sum(), len(long), len(shifts))')).toBe('10 35 25');
	});

	it('the index is a fresh RangeIndex; dropna keeps gaps', () => {
		expect(run('print(long.index)')).toBe('RangeIndex(start=0, stop=35, step=1)');
		expect(run('print(shifts.index[:4].tolist())')).toBe('[0, 1, 3, 4]');
	});

	it('default names are variable and value', () => {
		expect(run('print(rota.melt(id_vars=["crew_id", "shift"]).columns.tolist())')).toBe(
			"['crew_id', 'shift', 'variable', 'value']"
		);
	});

	it('value_vars melts only some columns, the rest is dropped', () => {
		expect(
			run(
				'w = rota.melt(id_vars="crew_id", value_vars=["mon", "tue"])\n' +
					'print(w.shape, w.columns.tolist())'
			)
		).toBe("(10, 3) ['crew_id', 'variable', 'value']");
	});

	it('TryThis: shifts per day and late shifts', () => {
		expect(run('print(shifts.groupby("day").size().to_dict())')).toBe(
			"{'fri': 4, 'mon': 4, 'sat': 3, 'sun': 2, 'thu': 4, 'tue': 4, 'wed': 4}"
		);
		expect(run('print(shifts["shift"].value_counts().to_dict())')).toBe("{'early': 20, 'late': 5}");
		expect(run('print(shifts.loc[shifts["shift"] == "late", "crew_id"].unique().tolist())')).toBe(
			'[3]'
		);
	});

	it('order section: text sorts mon, sat, thu, tue, wed; the ordered categorical follows the week', () => {
		const o = runSnippet(examples.order);
		expect(o).toBe(
			"['mon', 'sat', 'thu', 'tue', 'wed']\ncategory\n['mon', 'tue', 'wed', 'thu', 'sat']\n9\ncrew_id\n2    5\n3    5\n4    5\n5    5\n6    5\ndtype: int64\n"
		);
	});

	it("TryThis: ignore_index=False repeats the labels 0..4 seven times; loc[0] is the first crew row's week", () => {
		expect(
			run(
				'w = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id", ignore_index=False)\n' +
					'print(len(w), w.index.nunique(), w.index.tolist()[:6])\n' +
					'print(len(w.loc[0]), w.loc[0, "crew_id"].unique().tolist(), w.loc[0, "day"].tolist())'
			)
		).toBe("35 5 [0, 1, 2, 3, 4, 0]\n7 [2] ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']");
	});
});
