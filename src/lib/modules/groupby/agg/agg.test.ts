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
});
