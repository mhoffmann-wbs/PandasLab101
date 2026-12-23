import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('groupby/transform', () => {
	const out = runSnippet(examples.deviation);
	const run = (extra: string) =>
		runSnippet(`${examples.deviation}\nprint("---")\n${extra}`).split('---\n')[1];

	it('transform returns 30 values on the same index; mean() gives 5', () => {
		expect(out.split('\n')[0]).toBe('30 30');
		expect(run('print(module_mean.index.tolist() == readings.index.tolist())').trim()).toBe('True');
		expect(run('print(readings.groupby("module_id")["temp_c"].mean().shape[0])').trim()).toBe('5');
	});

	it('the result is named temp_c and keeps the original row order (not grouped)', () => {
		expect(run('print(module_mean.name, list(module_mean.index) == list(range(30)))').trim()).toBe(
			'temp_c True'
		);
		expect(run('print(module_mean[0], readings.loc[0, "module_id"])').trim()).toBe(
			'21.96666666666667 TYC'
		);
	});

	it('every ARI row gets 27.27, every KEP row 19.85', () => {
		expect(
			run(
				'print(module_mean[readings["module_id"] == "ARI"].unique().round(6), module_mean[readings["module_id"] == "KEP"].unique().round(2))'
			).trim()
		).toBe('[27.266667] [19.85]');
	});

	it('Plato row 26 has NaN temp but still gets the module mean 21.14; deviation is NaN', () => {
		expect(run('print(readings.loc[26, "temp_c"], readings.loc[26, "module_id"])').trim()).toBe(
			'nan PLA'
		);
		expect(run('print(module_mean[26])').trim()).toBe('21.14');
		expect(run('print(readings.loc[26, "dev"])').trim()).toBe('nan');
		expect(run('print(readings["dev"].isna().sum())').trim()).toBe('1');
	});

	it('the largest deviation is the ARI glitch (row 23, 31.8 at 06:50), +4.53; NaN sorts last', () => {
		expect(out).toMatch(/^23\s+ARI\s+2041-03-14 06:50:00\s+31\.8\s+4\.533333$/m);
		expect(run('print(readings["dev"].idxmax(), round(readings["dev"].max(), 2))').trim()).toBe(
			'23 4.53'
		);
		expect(run('print(round(module_mean[23], 2))').trim()).toBe('27.27');
		expect(
			run('print(readings.sort_values("dev", ascending=False)["dev"].isna().iloc[-1])').trim()
		).toBe('True');
	});

	it('TryThis: lowest deviation, size, ratio', () => {
		expect(run('print(readings["dev"].idxmin(), round(readings["dev"].min(), 2))').trim()).toBe(
			'18 -1.67'
		);
		expect(
			run(
				'print(readings.groupby("module_id")["temp_c"].transform("size").unique().tolist())'
			).trim()
		).toBe('[6]');
		expect(run('print(len(readings["temp_c"] / module_mean))').trim()).toBe('30');
	});

	describe('share of the group total', () => {
		const sout = runSnippet(examples.share);
		const [table, sums] = sout.split('\n\n');
		const rows = table
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/));

		it('15 rows; planting 3: 0.364, 0.318, 0.318; plantings 5 and 6: 1.0', () => {
			expect(rows).toHaveLength(15);
			expect(rows.filter((r) => r[2] === '3').map((r) => [r[1], r[3], r[4]])).toEqual([
				['1', '9.6', '0.364'],
				['4', '8.4', '0.318'],
				['11', '8.4', '0.318']
			]);
			expect(rows.filter((r) => r[2] === '5' || r[2] === '6').map((r) => r[4])).toEqual([
				'1.000',
				'1.000'
			]);
		});

		it('the shares of every planting add up to 1.0: eight times', () => {
			expect(sums.trim()).toBe('[1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]');
		});

		it('planting 3 totals 26.4 kg; there are eight plantings', () => {
			expect(
				runSnippet(
					'import pandas as pd\nh = pd.read_csv("harvests.csv")\ns = h.groupby("planting_id")["kg"].sum()\nprint(round(s[3], 1), len(s))'
				).trim()
			).toBe('26.4 8');
		});

		it('TryThis: the highest z-score is ARI at 06:50, 2.01', () => {
			const r = run(
				'g = readings.groupby("module_id")["temp_c"]\nz = (readings["temp_c"] - module_mean) / g.transform("std")\ni = z.idxmax()\nprint(readings.loc[i, "module_id"], readings.loc[i, "taken_at"], round(z.max(), 2))'
			).trim();
			expect(r).toBe('ARI 2041-03-14 06:50:00 2.01');
		});

		it('TryThis: fillna with the module mean fills Plato (21.14); no missing left', () => {
			const r = run(
				'f = readings["temp_c"].fillna(module_mean)\nprint(readings["temp_c"].isna().sum(), round(f[26], 2), f.isna().sum())'
			).trim();
			expect(r).toBe('1 21.14 0');
		});
	});
});
