import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel.
describe.skipIf(!hasVenvPython())('reading/read-csv', () => {
	const out = runSnippet(examples.first);

	it('shows the dtypes the text describes', () => {
		expect(out).toMatch(/reading_id\s+int64/);
		expect(out).toMatch(/module_id\s+str/);
		expect(out).toMatch(/taken_at\s+str/);
		expect(out).toMatch(/co2_ppm\s+float64/);
	});

	it('prints co2 as a float and the shape 30 × 6', () => {
		expect(out).toContain('832.0');
		expect(out).toContain('(30, 6)');
	});

	it('parse_dates turns taken_at into datetimes (TryThis)', () => {
		const dt = runSnippet(
			'import pandas as pd\nprint(pd.read_csv("readings.csv", parse_dates=["taken_at"]).dtypes["taken_at"])'
		);
		expect(dt.trim()).toMatch(/^datetime64\[(s|us|ns)\]$/);
	});

	it('TryThis: dtype Int64 keeps whole numbers; the gap is <NA>', () => {
		const o = runSnippet(
			'import pandas as pd\nr = pd.read_csv("readings.csv", dtype={"co2_ppm": "Int64"})\nprint(r["co2_ppm"].dtype)\nprint(r["co2_ppm"].head(1).tolist())\nprint(r["co2_ppm"].loc[16])'
		).split('\n');
		expect(o.slice(0, 3)).toEqual(['Int64', '[832]', '<NA>']);
	});
});
