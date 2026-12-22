import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('selecting/columns', () => {
	const out = runSnippet(examples.pick);
	const run = (extra: string) =>
		runSnippet(`${examples.pick}\nprint("---")\n${extra}`).split('---\n')[1];
	const err = (extra: string) =>
		run(`try:\n    ${extra}\nexcept Exception as e:\n    print(type(e).__name__, e)`).trim();

	it('prints Series (30,) and DataFrame (30, 2)', () => {
		const lines = out.split('\n');
		expect(lines[0]).toBe('Series (30,)');
		expect(lines[1]).toBe('DataFrame (30, 2)');
	});

	it('a Series prints name and dtype; the DataFrame has the two columns, index 0 to 2', () => {
		expect(out).toContain('Name: temp_c, dtype: float64');
		const table = out.split('\n\n')[2].trim().split('\n');
		expect(table[0].trim().split(/\s+/)).toEqual(['module_id', 'temp_c']);
		expect(table.slice(1).map((r) => r.trim().split(/\s+/)[0])).toEqual(['0', '1', '2']);
	});

	it('the columns follow the order of the list; the index is untouched', () => {
		expect(
			run(
				'x = readings[["temp_c", "module_id"]]\nprint(list(x.columns), x.index[0], x.index[-1])'
			).trim()
		).toBe("['temp_c', 'module_id'] 0 29");
	});

	it('a list with one name is still a DataFrame', () => {
		expect(run('x = readings[["temp_c"]]\nprint(type(x).__name__, x.shape)').trim()).toBe(
			'DataFrame (30, 1)'
		);
	});

	it('attribute access returns the same column', () => {
		expect(run('print(readings.temp_c.equals(readings["temp_c"]))').trim()).toBe('True');
	});

	it('a name with a space only works in brackets', () => {
		expect(
			run(
				'r2 = readings.rename(columns={"temp_c": "temp c"})\nprint(r2["temp c"].shape)\ntry:\n    r2.temp\nexcept AttributeError as e:\n    print("AttributeError")'
			).trim()
		).toBe('(30,)\nAttributeError');
	});

	it('rota.shift is the method, rota["shift"] the column', () => {
		const o = run(
			'rota = pd.read_csv("rota.csv")\nprint(type(rota.shift).__name__)\nprint(type(rota["shift"]).__name__, rota["shift"].tolist())'
		).trim();
		expect(o).toBe("method\nSeries ['early', 'late', 'early', 'early', 'early']");
	});

	it('a missing name: KeyError with brackets, AttributeError as attribute', () => {
		expect(err('readings["temperature"]')).toBe("KeyError 'temperature'");
		expect(err('readings["module_id", "temp_c"]')).toBe("KeyError ('module_id', 'temp_c')");
		expect(err('readings.temperature')).toMatch(/^AttributeError/);
	});

	it('TryThis: a missing name in a list is a KeyError that names it', () => {
		expect(err('readings[["module_id", "temperature"]]')).toBe(
			'KeyError "[\'temperature\'] not in index"'
		);
	});

	it('TryThis: three columns with head()', () => {
		const o = run('print(readings[["module_id", "taken_at", "co2_ppm"]].head())')
			.trim()
			.split('\n');
		expect(o).toHaveLength(6);
		expect(o[0].trim().split(/\s+/)).toEqual(['module_id', 'taken_at', 'co2_ppm']);
	});
});
