import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('cleaning/coerce', () => {
	const nums = runSnippet(examples.numbers).split('\n\n');
	const dates = runSnippet(examples.dates).split('\n\n');
	const run = (extra: string) =>
		runSnippet(`${examples.numbers}\nprint("---")\n${extra}`).split('---\n')[1];

	it('to_numeric without coerce raises ValueError at "25 kg"', () => {
		expect(nums[0].trim()).toBe('ValueError: Unable to parse string "25 kg" at position 0');
	});

	it('Qty has no NaN before; coerce on the raw column gives 7 of 7 NaN', () => {
		expect(nums[1].trim()).toBe('7 of 7 are NaN');
		expect(run('print(manifest["Qty"].isna().sum())').trim()).toBe('0');
	});

	it('after stripping " kg": 25, NaN, 0.5, 0.5, 6, NaN, NaN as float64', () => {
		expect(nums[2]).toMatch(
			/0\s+25.0\n1\s+NaN\n2\s+0.5\n3\s+0.5\n4\s+6.0\n5\s+NaN\n6\s+NaN\nName: Qty, dtype: float64/
		);
	});

	it('the lost values are 80g, 200 pcs, unknown (rows 1, 5, 6)', () => {
		expect(nums[3]).toMatch(/1\s+80g\n5\s+200 pcs\n6\s+unknown/);
	});

	it('to_datetime raises ValueError, naming the first value\u2019s format', () => {
		expect(dates[0].trim()).toBe('ValueError');
		expect(
			runSnippet(
				'import pandas as pd\nm = pd.read_csv("earth_manifest.csv")\ntry:\n    pd.to_datetime(m["Shipped"])\nexcept ValueError as e:\n    print(e)'
			)
		).toContain('doesn\'t match format "%Y-%m-%d"');
	});

	it('errors="coerce" alone keeps only the ISO dates (rows 0, 4, 6); the rest is NaT', () => {
		expect(dates[1]).toMatch(
			/0\s+2041-03-02\n1\s+NaT\n2\s+NaT\n3\s+NaT\n4\s+2041-03-02\n5\s+NaT\n6\s+2041-03-04\nName: Shipped, dtype: datetime64\[us\]/
		);
	});

	it('format="mixed" parses all but n/a; 03/02/2041 is read as 2 March', () => {
		expect(dates[2]).toMatch(
			/0\s+2041-03-02\n1\s+2041-03-02\n2\s+2041-03-02\n3\s+2041-03-02\n4\s+2041-03-02\n5\s+NaT\n6\s+2041-03-04/
		);
	});

	it('TryThis: str.extract gives 1 gap and reads 80g as 80', () => {
		expect(
			run(
				'e = pd.to_numeric(manifest["Qty"].str.extract(r"([\\d.]+)", expand=False))\nprint(e.isna().sum(), e[1], e.tolist()[5])'
			).trim()
		).toBe('1 80.0 200.0');
	});

	it('TryThis: mixed + coerce is the same here; plain coerce has 7 gaps vs 3 after cleaning', () => {
		expect(
			run(
				'a = pd.to_datetime(manifest["Shipped"], format="mixed")\nb = pd.to_datetime(manifest["Shipped"], format="mixed", errors="coerce")\nprint(a.equals(b))'
			).trim()
		).toBe('True');
		expect(
			run(
				'print(pd.to_numeric(manifest["Qty"], errors="coerce").isna().sum(), qty.isna().sum())'
			).trim()
		).toBe('7 3');
	});

	it('units: 80g is 0.08 kg, pcs and unknown are NaN, 2 gaps, 32.08 kg in total', () => {
		const u = runSnippet(examples.units).trim().split('\n');
		const rows = u.slice(1, 8).map((l) => l.trim().split(/\s+/));
		expect(u.at(-1)).toBe('2 32.08');
		expect(rows[0]).toEqual(['0', '25', 'kg', '25.0', 'kg', '25.00']);
		expect(u[2]).toMatch(/^1\s+80g\s+80\.0\s+g\s+0\.08$/);
		expect(u[6]).toMatch(/^5\s+200 pcs\s+200\.0\s+pcs\s+NaN$/);
		expect(u[7]).toMatch(/^6\s+unknown\s+NaN\s+NaN\s+NaN$/);
	});
});
