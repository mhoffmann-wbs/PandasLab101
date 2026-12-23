import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('groupby/agg', () => {
	const out = runSnippet(examples.report);
	const run = (extra: string) =>
		runSnippet(`${examples.report}\nprint("---")\n${extra}`).split('---\n')[1];

	it('the report: a DataFrame indexed by module_id, one column per keyword in order; PLA has 5 readings', () => {
		expect(out).toBe(
			[
				'           mean_temp  max_temp  readings',
				'module_id                               ',
				'ARI        27.266667      31.8         6',
				'COP        24.633333      25.2         6',
				'KEP        19.850000      20.2         6',
				'PLA        21.140000      21.9         5',
				'TYC        21.966667      22.3         6',
				''
			].join('\n')
		);
		expect(
			run('print(type(report).__name__, report.index.name, report.columns.tolist())').trim()
		).toBe("DataFrame module_id ['mean_temp', 'max_temp', 'readings']");
	});

	it('list form on one column: columns named after the functions', () => {
		const r = run('print(by_module["temp_c"].agg(["mean", "max"]).columns.tolist())').trim();
		expect(r).toBe("['mean', 'max']");
	});

	it('dict form: one function per column, columns keep their names; ARI max CO2 is 1026.0', () => {
		const r = run(
			'r = by_module.agg({"temp_c": "mean", "co2_ppm": "max"})\nprint(r.columns.tolist(), r.loc["ARI", "co2_ppm"])'
		).trim();
		expect(r).toBe("['temp_c', 'co2_ppm'] 1026.0");
	});

	it('TryThis: a fourth output, the median humidity of ARI is 74.15', () => {
		const r = run(
			'r = by_module.agg(median_hum=("humidity_pct", "median"))\nprint(r.loc["ARI", "median_hum"])'
		).trim();
		expect(r).toBe('74.15');
	});

	it('TryThis: "size" instead of "count" gives 6 for PLA', () => {
		const r = run(
			'print(by_module.agg(readings=("temp_c", "size")).loc["PLA", "readings"])'
		).trim();
		expect(r).toBe('6');
	});

	it('TryThis: an unknown column raises KeyError', () => {
		const r = run(
			'try:\n    by_module.agg(x=("nope", "mean"))\nexcept KeyError as e:\n    print("KeyError")'
		).trim();
		expect(r).toBe('KeyError');
	});

	describe('own function', () => {
		const sout = runSnippet(examples.spread);
		const srun = (extra: string) =>
			runSnippet(`${examples.spread}\nprint("---")\n${extra}`).split('---\n')[1].trim();

		it('spread: ARI 6.2, the others 1.1 or less', () => {
			const rows = sout
				.trim()
				.split('\n')
				.slice(2)
				.map((r) => r.trim().split(/\s+/));
			expect(rows.map((r) => [r[0], r[2]])).toEqual([
				['ARI', '6.2'],
				['COP', '1.1'],
				['KEP', '0.7'],
				['PLA', '1.1'],
				['TYC', '0.7']
			]);
		});

		it('TryThis: harvests by grade', () => {
			expect(
				srun(
					'h = pd.read_csv("harvests.csv")\nprint(h.groupby("grade").agg(total=("kg", "sum"), n=("kg", "size"), biggest=("kg", "max")).round(1).to_string())'
				)
			).toBe(
				[
					'total  n  biggest',
					'grade                   ',
					'A       45.5  7     12.6',
					'B       85.9  5     41.0',
					'C       13.3  2      8.4'
				].join('\n')
			);
		});

		it('TryThis: two columns, two functions: 4 columns in two levels, flattened names', () => {
			expect(
				srun(
					'by_module = readings.groupby("module_id")\nr = by_module[["temp_c", "humidity_pct"]].agg(["mean", "std"])\nprint(r.shape[1], r.columns.nlevels, r.columns.tolist()[0])\nr.columns = ["_".join(c) for c in r.columns]\nprint(r.columns.tolist())'
				)
			).toBe(
				"4 2 ('temp_c', 'mean')\n['temp_c_mean', 'temp_c_std', 'humidity_pct_mean', 'humidity_pct_std']"
			);
		});

		it('TryThis: a lambda in a list is called <lambda_0>', () => {
			expect(
				srun(
					'print(readings.groupby("module_id")["temp_c"].agg(["mean", lambda s: s.max() - s.min()]).columns.tolist())'
				)
			).toBe("['mean', '<lambda_0>']");
		});
	});
});
