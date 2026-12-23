import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/merge-asof', () => {
	const out = runSnippet(examples.asof).trimEnd();
	const run = (extra: string) =>
		runSnippet(`${examples.asof}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('15 harvests stay; 5 before the week are NaN, 10 inside the week match', () => {
		expect(out.split('\n').at(-1)).toBe('15 15 5');
		for (const id of [1, 2, 3, 4, 5])
			expect(out).toMatch(
				new RegExp(`^\\s*${id}\\s+\\w{3}\\s+2041-0\\d-\\d\\d\\s+NaT\\s+NaN$`, 'm')
			);
		expect(run('print(matched["taken_at"].notna().sum())')).toBe('10');
		expect(run('print(matched["harvested"].lt("2041-03-08").sum())')).toBe('5');
		expect(run('print(matched["harvest_id"].tolist() == list(range(1, 16)))')).toBe('True');
	});

	it('harvested is midnight; the match is the 00:00 reading of the same day (exact match counts)', () => {
		expect(run('print(harvests["harvested"].dtype)')).toBe('datetime64[us]');
		expect(
			run('w = matched.dropna(subset=["taken_at"]); print((w["taken_at"] == w["harvested"]).all())')
		).toBe('True');
		expect(out).toMatch(/^\s*6\s+TYC\s+2041-03-08\s+2041-03-08\s+20\.7$/m);
		expect(out).toMatch(/^\s*10\s+ARI\s+2041-03-11\s+2041-03-11\s+25\.0$/m);
	});

	it('the matched reading belongs to the harvest module (by=); without by it often does not', () => {
		expect(
			run(`ok = matched.merge(right, on=["taken_at", "module_id", "temp_c"])
print(len(ok.dropna(subset=["taken_at"])))`)
		).toBe('10');
		expect(
			run(`m = pd.merge_asof(left, right, left_on="harvested", right_on="taken_at")
print(list(m.columns[[5, 7]]))
w = m.dropna(subset=["taken_at"])
print((w["module_id_x"] != w["module_id_y"]).sum() > 0)`)
		).toBe("['module_id_x', 'module_id_y']\nTrue");
	});

	it('all five modules log at every full hour (so without by the module is arbitrary)', () => {
		expect(
			run('print(readings.groupby("taken_at").size().max(), readings["module_id"].nunique())')
		).toBe('5 5');
	});

	it('unsorted: both sides raise ValueError naming the side', () => {
		const err = runSnippet(examples.unsorted).trim().split('\n');
		expect(err).toEqual(['left: left keys must be sorted', 'right: right keys must be sorted']);
	});

	it('with by=, sorting the right side by the time key is enough (module order is not needed)', () => {
		expect(
			run(
				'print(right["taken_at"].is_monotonic_increasing, right["module_id"].is_monotonic_increasing)'
			)
		).toBe('True False');
	});

	it('options: strict before, forward with a 2 h tolerance', () => {
		const o = runSnippet(examples.options);
		expect(o).toMatch(/^\s*1\s+2041-02-24\s+NaT\s+NaT$/m);
		expect(o).toMatch(/^\s*5\s+2041-03-07\s+NaT\s+NaT$/m);
		expect(o).toMatch(/^\s*6\s+2041-03-08\s+NaT\s+2041-03-08$/m);
		expect(o).toMatch(/^\s*7\s+2041-03-09\s+2041-03-08 23:00:00\s+2041-03-09$/m);
		expect(o).toMatch(/^\s*10\s+2041-03-11\s+2041-03-10 23:00:00\s+2041-03-11$/m);
	});

	it('forward without tolerance matches harvests 1 and 5 to the first reading of the week; nearest does too', () => {
		const code = `${examples.options}
print("---")
fwd = pd.merge_asof(left, right, direction="forward", **keys)
near = pd.merge_asof(left, right, direction="nearest", **keys)
print(fwd["taken_at"].iloc[[0, 4]].astype(str).tolist(), near["taken_at"].iloc[0])
print(readings.query("module_id == 'KEP'")["taken_at"].min())
print(near["module_id"].iloc[0])`;
		const tail = runSnippet(code).split('---\n')[1].trim().split('\n');
		expect(tail[0]).toBe("['2041-03-08', '2041-03-08'] 2041-03-08 00:00:00");
		expect(tail[1]).toBe('2041-03-08 00:00:00');
		expect(tail[2]).toBe('KEP');
	});

	it('tolerance on the main example changes nothing: still 10 matches, 5 NaN', () => {
		expect(
			run(`t = pd.merge_asof(left, right, left_on="harvested", right_on="taken_at", by="module_id", tolerance=pd.Timedelta("2h"))
print(t["temp_c"].isna().sum(), t["taken_at"].notna().sum())`)
		).toBe('5 10');
	});
});
