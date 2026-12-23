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

	describe('describe per group', () => {
		const dout = runSnippet(examples.describe);
		const lines = dout.trim().split('\n');
		const row = (key: string) =>
			lines
				.find((l) => l.startsWith(key))!
				.trim()
				.split(/\s+/);

		it('eight statistic columns, one row per module', () => {
			expect(lines[0].trim().split(/\s+/)).toEqual([
				'count',
				'mean',
				'std',
				'min',
				'25%',
				'50%',
				'75%',
				'max'
			]);
			expect(lines).toHaveLength(7);
		});

		it('PLA has count 5; ARI: max 31.8, 75% 26.78, mean 27.27, median 26.55', () => {
			expect(row('PLA')[1]).toBe('5.0');
			expect(row('ARI').slice(1)).toEqual([
				'6.0',
				'27.27',
				'2.26',
				'25.6',
				'26.32',
				'26.55',
				'26.78',
				'31.8'
			]);
		});

		it('TryThis: merge then groupby sums kg per module; TYC is the most with 41.0', () => {
			const r = runSnippet(
				'import pandas as pd\nh = pd.read_csv("harvests.csv")\np = pd.read_csv("plantings.csv")\ns = h.merge(p, on="planting_id").groupby("module_id")["kg"].sum()\nprint(s.idxmax(), s.max())'
			).trim();
			expect(r).toBe('TYC 41.0');
		});
	});
});
