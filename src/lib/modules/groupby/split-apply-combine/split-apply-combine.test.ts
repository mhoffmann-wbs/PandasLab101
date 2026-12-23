import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('groupby/split-apply-combine', () => {
	const out = runSnippet(examples.mean);
	const run = (extra: string) =>
		runSnippet(`${examples.mean}\nprint("---")\n${extra}`).split('---\n')[1];

	it('groupby alone gives a DataFrameGroupBy object', () => {
		expect(out).toMatch(/^<pandas\.api\.typing\.DataFrameGroupBy object at 0x[0-9a-f]+>$/m);
	});

	it('the mean per module: sorted keys as the index, named temp_c; ARI warmest, KEP coolest, PLA over 5 values', () => {
		expect(out).toContain(
			[
				'module_id',
				'ARI    27.266667',
				'COP    24.633333',
				'KEP    19.850000',
				'PLA    21.140000',
				'TYC    21.966667',
				'Name: temp_c, dtype: float64'
			].join('\n')
		);
		expect(run('print(by_module["temp_c"].count()["PLA"])').trim()).toBe('5');
	});

	it('TryThis: the max of ARI is the 31.8 glitch', () => {
		expect(run('print(by_module["temp_c"].max()["ARI"])').trim()).toBe('31.8');
	});

	it('TryThis: sorted descending, TYC comes third', () => {
		expect(
			run('print(list(by_module["temp_c"].mean().sort_values(ascending=False).index))').trim()
		).toBe("['ARI', 'COP', 'TYC', 'PLA', 'KEP']");
	});

	it('TryThis: harvests by grade leaves out the ungraded 1.9 kg; dropna=False adds a NaN group', () => {
		const h = 'harvests = pd.read_csv("harvests.csv")\n';
		expect(run(`${h}print(harvests.groupby("grade")["kg"].sum().to_dict())`).trim()).toBe(
			"{'A': 45.5, 'B': 85.9, 'C': 13.3}"
		);
		expect(
			run(`${h}r = harvests.loc[13]\nprint(r["harvest_id"], r["kg"], r["grade"])`).trim()
		).toBe('14 1.9 nan');
		expect(
			run(`${h}s = harvests.groupby("grade", dropna=False)["kg"].sum()\nprint(len(s), s.iloc[-1])`)
		).toBe('4 1.9\n');
	});

	it('TryThis: mean over all columns raises TypeError (taken_at is text); numeric_only=True works', () => {
		expect(
			run('try:\n    by_module.mean()\nexcept TypeError as e:\n    print("TypeError", e)').trim()
		).toBe("TypeError dtype 'str' does not support operation 'mean'");
		expect(run('print(list(by_module.mean(numeric_only=True).columns))').trim()).toBe(
			"['reading_id', 'temp_c', 'humidity_pct', 'co2_ppm']"
		);
	});
});
