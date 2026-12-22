import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de.}md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('selecting/query', () => {
	const out = runSnippet(examples.query);
	const run = (extra: string) =>
		runSnippet(`${examples.query}\nprint("---")\n${extra}`).split('---\n')[1];
	const idx = (q: string) =>
		run(`print(readings.query(${JSON.stringify(q)}).index.tolist())`).trim();
	const err = (expr: string) =>
		run(`try:\n    ${expr}\nexcept Exception as e:\n    print(type(e).__name__)`).trim();

	it('hot and dry: labels 9 and 10, COP 06:30 and 06:40, original index', () => {
		const rows = out.split('\n\n')[0].trim().split('\n').slice(1);
		expect(rows).toHaveLength(2);
		expect(rows[0]).toContain('COP  2041-03-14 06:30:00');
		expect(rows[1]).toContain('COP  2041-03-14 06:40:00');
		expect(rows.map((r) => r.trim().split(/\s+/)[0])).toEqual(['9', '10']);
	});

	it('same rows as the mask version', () => {
		expect(
			run(
				'm = readings[(readings["temp_c"] > 25) & (readings["humidity_pct"] < 70)]\nprint(m.equals(hot_dry))'
			).trim()
		).toBe('True');
	});

	it('not temp_c > 22 keeps 15 rows (including the NaN row 26), temp_c <= 22 only 14', () => {
		expect(out.trim().split('\n').at(-1)).toBe('15 14');
		expect(run('print(26 in readings.query("not temp_c > 22").index)').trim()).toBe('True');
	});

	it('& and | bind like and / or inside a query', () => {
		expect(idx('temp_c > 25 & humidity_pct < 70')).toBe(idx('temp_c > 25 and humidity_pct < 70'));
		expect(idx('temp_c > 25 & humidity_pct < 70 | module_id == "PLA"')).toBe(
			idx('temp_c > 25 and humidity_pct < 70 or module_id == "PLA"')
		);
		expect(idx('temp_c > 22 | co2_ppm < 750')).toBe(idx('temp_c > 22 or co2_ppm < 750'));
	});

	it('lists mean isin: in / == with a list; not in / != invert', () => {
		const isin = run(
			'print(readings[readings["module_id"].isin(["KEP", "PLA"])].index.tolist())'
		).trim();
		expect(idx('module_id in ["KEP", "PLA"]')).toBe(isin);
		expect(idx('module_id == ["KEP", "PLA"]')).toBe(isin);
		expect(run('print(len(readings.query(\'module_id in ["KEP", "PLA"]\')))').trim()).toBe('12');
		expect(run('print(len(readings.query(\'module_id not in ["KEP", "PLA"]\')))').trim()).toBe(
			'18'
		);
		expect(run('print(len(readings.query(\'module_id != ["KEP", "PLA"]\')))').trim()).toBe('18');
	});

	it('chained comparison 20 < temp_c < 21.5 gives labels 14, 16, 24, 25, 27, 28', () => {
		expect(idx('20 < temp_c < 21.5')).toBe('[14, 16, 24, 25, 27, 28]');
	});

	it('text values need the other quotes', () => {
		expect(idx('module_id == "KEP" and temp_c > 20')).toBe('[14, 16]');
	});

	it('@limit reads a Python variable: 8 rows for 25', () => {
		expect(run('limit = 25\nprint(len(readings.query("temp_c > @limit")))').trim()).toBe('8');
	});

	it('an unknown name is an UndefinedVariableError', () => {
		expect(err('readings.query("temp > 22")')).toBe('UndefinedVariableError');
	});

	it('a separate notna mask excludes the NaN row', () => {
		expect(
			run('print(len(readings[~(readings["temp_c"] > 22) & readings["temp_c"].notna()]))').trim()
		).toBe('14');
	});
});
