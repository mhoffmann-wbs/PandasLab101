import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('selecting/boolean-masks', () => {
	const out = runSnippet(examples.hot);
	const run = (extra: string) =>
		runSnippet(`${examples.hot}\nprint("---")\n${extra}`).split('---\n')[1];

	it('prints the mask: bool, named after the column, False for the first three rows', () => {
		expect(out).toContain('Name: temp_c, dtype: bool');
		expect(out).toMatch(/^0\s+False\n1\s+False\n2\s+False\n3\s+True/m);
	});

	it('keeps 15 rows: Tycho from 06:30, all of Copernicus and Aristarchus; the index jumps 11 → 18', () => {
		const rows = out.split('\n\n')[1].trim().split('\n').slice(1);
		expect(rows).toHaveLength(15);
		expect(rows.map((r) => r.trim().split(/\s+/)[0])).toEqual([
			'3',
			'4',
			'5',
			'6',
			'7',
			'8',
			'9',
			'10',
			'11',
			'18',
			'19',
			'20',
			'21',
			'22',
			'23'
		]);
		expect(rows[0]).toContain('TYC  2041-03-14 06:30:00');
		expect(new Set(rows.map((r) => r.trim().split(/\s+/)[2]))).toEqual(
			new Set(['TYC', 'COP', 'ARI'])
		);
	});

	it('row 26 (Plato 06:20) has NaN and fails the mask', () => {
		expect(
			run(
				'print(readings.loc[26, "module_id"], readings.loc[26, "taken_at"], readings.loc[26, "temp_c"], hot[26])'
			).trim()
		).toBe('PLA 2041-03-14 06:20:00 nan False');
	});

	it('TryThis: > 25 leaves Copernicus and Aristarchus', () => {
		expect(
			run('print(sorted(readings[readings["temp_c"] > 25]["module_id"].unique()))').trim()
		).toBe("['ARI', 'COP']");
	});

	it('TryThis: hot.sum() is 15; <= 22 gives 14, so row 26 is in neither', () => {
		expect(run('print(hot.sum())').trim()).toBe('15');
		expect(
			run('cool = readings[readings["temp_c"] <= 22]\nprint(len(cool), 26 in cool.index)').trim()
		).toBe('14 False');
	});

	it('text and gaps: Kepler has 6 readings, one NaN CO2 (label 16), float64; 29 have CO2', () => {
		const t = runSnippet(examples.text).split('\n\n');
		expect(t[0]).toMatch(
			/12\s+745\.0\n13\s+743\.0\n14\s+739\.0\n15\s+790\.0\n16\s+NaN\n17\s+780\.0/
		);
		expect(t[0]).toContain('Name: co2_ppm, dtype: float64');
		const rows = t[1].trim().split('\n').slice(1, -1);
		expect(rows).toHaveLength(1);
		expect(rows[0]).toContain('KEP  2041-03-14 06:40:00');
		expect(t[1].trim().split('\n').at(-1)).toBe('29');
	});

	it('TryThis: == NaN matches no row', () => {
		expect(
			runSnippet(
				`${examples.text}\nprint("---")\nprint(len(readings[readings["co2_ppm"] == float("nan")]))`
			)
				.split('---\n')[1]
				.trim()
		).toBe('0');
	});

	it('TryThis: Plato has six readings', () => {
		expect(run('print(len(readings[readings["module_id"] == "PLA"]))').trim()).toBe('6');
	});

	it('NaN fails every comparison except !=; rows 12 to 17 are Kepler, the coolest module', () => {
		expect(
			run(
				'n = readings.loc[readings["temp_c"].isna(), "temp_c"]\nprint([bool((op(n, 22)).all()) for op in (lambda a, b: a > b, lambda a, b: a < b, lambda a, b: a == b, lambda a, b: a >= b, lambda a, b: a <= b, lambda a, b: a != b)])\nprint(readings.loc[12:17, "module_id"].unique().tolist(), readings.groupby("module_id")["temp_c"].mean().idxmin())'
			)
				.trim()
				.split('\n')
		).toEqual(['[False, False, False, False, False, True]', "['KEP'] KEP"]);
	});
});
