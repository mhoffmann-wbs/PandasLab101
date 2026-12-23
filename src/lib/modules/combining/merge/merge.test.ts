import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('combining/merge', () => {
	const out = runSnippet(examples.per_module);
	const run = (extra: string) =>
		runSnippet(`${examples.per_module}\nprint("---")\n${extra}`).split('---\n')[1];

	it('the result has 15 rows and 9 columns: harvests first, then the other columns of plantings', () => {
		expect(out).toContain('(15, 9)');
		expect(out).toContain(
			'   harvest_id  planting_id    kg module_id  plants\n0           1            3   9.6       KEP      60'
		);
		expect(run('print(list(merged.columns))').trim()).toBe(
			"['harvest_id', 'planting_id', 'harvested', 'kg', 'grade', 'crop_id', 'module_id', 'sown', 'plants']"
		);
	});

	it('the key appears once, the rows keep the harvests order, the index is a fresh 0..14', () => {
		expect(run('print(list(merged.columns).count("planting_id"))').trim()).toBe('1');
		expect(run('print(merged["harvest_id"].tolist() == list(range(1, 16)))').trim()).toBe('True');
		expect(run('print(merged.index)').trim()).toBe('RangeIndex(start=0, stop=15, step=1)');
	});

	it('every harvest finds exactly one planting; plantings 9 and 10 have no harvest and are missing', () => {
		expect(run('print(harvests["planting_id"].isin(plantings["planting_id"]).all())').trim()).toBe(
			'True'
		);
		expect(run('print(plantings["planting_id"].is_unique)').trim()).toBe('True');
		expect(
			run('print(sorted(set(plantings["planting_id"]) - set(merged["planting_id"])))').trim()
		).toBe('[9, 10]');
	});

	it('kg per module', () => {
		expect(out).toContain(
			['module_id', 'ARI    37.8', 'COP    25.1', 'KEP    26.4', 'PLA    16.3', 'TYC    41.0'].join(
				'\n'
			)
		);
	});

	it('TryThis: pd.merge is the same; without on= the common column is used', () => {
		expect(
			run('print(pd.merge(harvests, plantings, on="planting_id").equals(merged))').trim()
		).toBe('True');
		expect(run('print(harvests.merge(plantings).equals(merged))').trim()).toBe('True');
	});

	it('TryThis: a second merge with crops adds species; 15 rows, kg per species', () => {
		const m = 'crops = pd.read_csv("crops.csv")\nm = merged.merge(crops, on="crop_id")\n';
		expect(run(`${m}print(len(m))\nprint(list(m.columns)[-5:])`)).toBe(
			"15\n['species', 'variety', 'days_to_harvest', 'temp_min_c', 'temp_max_c']\n"
		);
		expect(run(`${m}print(m.groupby("species")["kg"].sum().idxmax())`).trim()).toBe('potato');
	});

	it('keys with different names: left_on/right_on keeps both key columns, 6 rows in log order', () => {
		const n = runSnippet(examples.names);
		expect(n).toContain(
			"['logged_at', 'author', 'entry', 'crew_id', 'name', 'role', 'home_country', 'arrived']"
		);
		expect(n).toContain('(6, 8)');
		const run = (extra: string) =>
			runSnippet(`${examples.names}\nprint("---")\n${extra}`).split('---\n')[1];
		expect(run('print(merged["author"].equals(merged["name"]))').trim()).toBe('True');
		expect(run('print(set(log["author"]) <= set(crew["name"]))').trim()).toBe('True');
		expect(run('print(merged["logged_at"].tolist() == log["logged_at"].tolist())').trim()).toBe(
			'True'
		);
		expect(run('print((merged["name"] == "Priya Nair").sum())').trim()).toBe('2');
	});
});
