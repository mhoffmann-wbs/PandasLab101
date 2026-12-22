import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('frames/creating', () => {
	const out = runSnippet(examples.trays);
	const run = (code: string) => runSnippet(code);

	it('a Series from a list gets labels 0, 1, 2 and int64', () => {
		expect(out).toMatch(/^0\s+40\n1\s+25\n2\s+60\ndtype: int64\n/);
	});

	it('index= gives crop labels, name= the name', () => {
		expect(out).toMatch(/spinach\s+40\nlettuce\s+25\nbasil\s+60\nName: seeds, dtype: int64\n/);
	});

	it('the DataFrame has shape (3, 4) and a NaN in germ_rate', () => {
		expect(out).toMatch(/2\s+103\s+basil\s+60\s+NaN/);
		expect(out.trim().split('\n').pop()).toBe('(3, 4)');
	});

	it('dtypes: int64, str, int64, float64', () => {
		const lines = out.split('dtype: object')[0].split('\n').slice(-5, -1);
		expect(lines.map((l) => l.trim().split(/\s+/))).toEqual([
			['tray_id', 'int64'],
			['crop', 'str'],
			['seeds', 'int64'],
			['germ_rate', 'float64']
		]);
	});

	it('TryThis: one None turns an int column into float64 with NaN', () => {
		const code = examples.trays.replace('"seeds": [40, 25, 60]', '"seeds": [40, 25, None]');
		const o = run(`${code}\nprint("---")\nprint(trays["seeds"].tolist())`);
		expect(o).toMatch(/seeds\s+float64/);
		expect(o.split('---\n')[1].trim()).toBe('[40.0, 25.0, nan]');
	});

	it('TryThis: text mixed with a number is object', () => {
		const code = examples.trays.replace(
			'"crop": ["spinach", "lettuce", "basil"]',
			'"crop": ["spinach", "lettuce", 7]'
		);
		expect(run(`${code}\nprint("---")\nprint(trays.dtypes["crop"])`).split('---\n')[1].trim()).toBe(
			'object'
		);
	});

	it('TryThis: a column of the wrong length raises ValueError', () => {
		const code = examples.trays.replace('"germ_rate"', '"extra": [1, 2],\n    "germ_rate"');
		expect(() => run(code)).toThrow(/ValueError: All arrays must be of the same length/);
	});

	it('TryThis: by_crop["basil"] is 60', () => {
		expect(
			run(`${examples.trays}\nprint("---")\nprint(by_crop["basil"])`).split('---\n')[1].trim()
		).toBe('60');
	});
});
