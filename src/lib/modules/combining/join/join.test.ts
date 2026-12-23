import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('combining/join', () => {
	const out = runSnippet(examples.lookup);
	const run = (extra: string) =>
		runSnippet(`${examples.lookup}\nprint("---")\n${extra}`).split('---\n')[1];

	it('set_index moves module_id into the index: named module_id, no longer a column', () => {
		expect(out).toContain('module_id                                                     \nTYC');
		expect(run('print(by_id.index.name, "module_id" in by_id.columns)').trim()).toBe(
			'module_id False'
		);
	});

	it('join keeps all 10 plantings, index 0..9, columns: the plantings then name, zone, light, area_m2, opened', () => {
		expect(run('print(result.shape, list(result.index))').trim()).toBe(
			'(10, 10) [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]'
		);
		expect(run('print(list(result.columns))').trim()).toBe(
			"['planting_id', 'crop_id', 'module_id', 'sown', 'plants', 'name', 'zone', 'light', 'area_m2', 'opened']"
		);
		expect(run('print(result["name"].isna().sum())').trim()).toBe('0');
		expect(run('print(result.loc[3, ["name", "zone", "light"]].tolist())').trim()).toBe(
			"['Plato', 'core', 'light pipe']"
		);
	});

	it('the left index is kept (join) while merge gives a fresh one', () => {
		const code = `big = plantings[plantings["plants"] > 40]
print(list(big.join(by_id, on="module_id").index))
print(list(big.merge(modules, on="module_id", how="left").index))`;
		expect(run(code).trim()).toBe('[2, 4, 5]\n[0, 1, 2]');
	});

	it('join is a left merge on the index', () => {
		expect(
			run('print(result.equals(plantings.merge(modules, on="module_id", how="left")))').trim()
		).toBe('True');
	});

	it('how="left" is the default: a key missing from the lookup gives NaN, the row stays', () => {
		const code = `p = plantings.copy()
p.loc[0, "module_id"] = "XXX"
j = p.join(by_id, on="module_id")
print(len(j), j.loc[0, "name"], j["name"].isna().sum())
print(len(p.join(by_id, on="module_id", how="inner")))`;
		expect(run(code).trim()).toBe('10 nan 1\n9');
	});

	it('TryThis: index on index, the commander has no rota row', () => {
		const code = `crew = pd.read_csv("crew.csv")
rota = pd.read_csv("rota.csv")
r = crew.set_index("crew_id").join(rota.set_index("crew_id"))
print(r.shape, list(r.columns))
print(r.loc[1, ["name", "shift", "mon"]].tolist())
print(r["shift"].isna().sum(), r["shift"].isna().idxmax())`;
		expect(run(code).trim()).toBe(
			"(6, 12) ['name', 'role', 'home_country', 'arrived', 'shift', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']\n['Ayla Demir', nan, nan]\n1 1"
		);
	});

	it('TryThis: overlapping name raises ValueError; lsuffix fixes it', () => {
		const code = `crew = pd.read_csv("crew.csv")
try:
    crew.join(modules.set_index("module_id"))
except ValueError as e:
    print("ValueError", e)
print(list(crew.join(modules.set_index("module_id"), lsuffix="_crew").columns))`;
		expect(run(code).trim()).toBe(
			"ValueError columns overlap but no suffix specified: Index(['name'], dtype='str')\n['crew_id', 'name_crew', 'role', 'home_country', 'arrived', 'name', 'zone', 'light', 'area_m2', 'opened']"
		);
	});

	it('several lookups: a list joins kg and plantings per module, 5 rows, left index kept', () => {
		const o = runSnippet(examples.many);
		expect(o).toContain('                  name   zone    kg  plantings');
		expect(o).toContain('TYC              Tycho  north  41.0          1');
		expect(o).toContain('PLA              Plato   core  16.3          2');
		expect(o).toContain('(5, 4)');
	});

	it('TryThis: inner drops Plato (4 rows), outer keeps 5 with NaN and a sorted index', () => {
		const m = (how: string) =>
			runSnippet(
				`${examples.many}\nprint("---")\nk = kg[kg["kg"] > 20]\nj = modules.set_index("module_id")[["name"]].join([k, count], how="${how}")\nprint(len(j), j.index.tolist(), j["kg"].isna().sum())`
			).split('---\n')[1];
		expect(m('inner')).toBe("4 ['TYC', 'COP', 'KEP', 'ARI'] 0\n");
		expect(m('outer')).toBe("5 ['ARI', 'COP', 'KEP', 'PLA', 'TYC'] 1\n");
	});

	it('TryThis: validate="m:1" passes, 1:1 from the module side raises MergeError', () => {
		const code = `${examples.lookup}
print("---")
print(len(plantings.join(by_id, on="module_id", validate="m:1")))
try:
    by_id.join(plantings.set_index("module_id"), validate="1:1")
except pd.errors.MergeError as e:
    print("MergeError", str(e).splitlines()[0])`;
		expect(runSnippet(code).split('---\n')[1]).toBe(
			'10\nMergeError Merge keys are not unique in right dataset; not a one-to-one merge\n'
		);
	});
});
