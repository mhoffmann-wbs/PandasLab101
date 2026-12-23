import { describe, expect, it } from 'vitest';
import { sqlRows } from '#lib/sql/engines/node.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('columns/str-methods', () => {
	const out = runSnippet(examples.contains);
	const run = (extra: string) =>
		runSnippet(`${examples.contains}\nprint("---")\n${extra}`).split('---\n')[1];

	it('contains("ARI") keeps rows 3 (06:52 spike) and 4 (07:05 reset)', () => {
		const rows = out.split('\n\n')[0].trim().split('\n').slice(1);
		expect(rows).toHaveLength(2);
		expect(rows[0]).toMatch(
			/^3\s+2041-03-14 06:52\s+Wanjiru Kamau\s+ARI heater spiked to 31\.8 C; reset$/
		);
		expect(rows[1]).toMatch(
			/^4\s+2041-03-14 07:05\s+Ayla Demir\s+ARI back to 26\.5 C after the reset$/
		);
	});

	it('str[:3] gives the module codes and "Har" for the harvest entry; lengths', () => {
		const rows = out.split('\n\n')[1].trim().split('\n').slice(1);
		expect(rows.map((r) => r.trim().split(/\s+/).slice(1))).toEqual([
			['TYC', '37'],
			['PLA', '39'],
			['KEP', '27'],
			['ARI', '34'],
			['ARI', '34'],
			['Har', '33']
		]);
		expect(run('print(crew_log.loc[5, "entry"][:9])').trim()).toBe('Harvested');
	});

	it('lower() and the plain-text check find only Micro Tom (dwarf)', () => {
		const [lower, plain] = out.split('\n\n')[2].split('Name: variety, dtype: str\n');
		expect(lower).toMatch(/lunar red\n1\s+butterhead\n2\s+regolith gold\n$/m);
		expect(plain).toMatch(/^0\s+False\n(\d\s+False\n){6}7\s+True\nName: variety, dtype: bool/);
	});

	it('contains("(") without regex=False raises a regex error', () => {
		expect(
			run(
				'import re\ntry:\n    crops["variety"].str.contains("(")\nexcept re.error as e:\n    print("regex error")'
			).trim()
		).toBe('regex error');
	});

	it('missing values: contains/startswith give False, len and lower give NaN', () => {
		expect(
			run(
				's = pd.Series(["ARI ok", None, "x"])\nprint(s.str.contains("ARI").tolist(), s.str.startswith("A").tolist())\nprint(s.str.len().tolist(), s.str.lower().tolist())'
			).trim()
		).toBe("[True, False, False] [True, False, False]\n[6.0, nan, 1.0] ['ari ok', nan, 'x']");
	});

	it('TryThis: "ari" finds nothing, case=False finds both', () => {
		expect(
			run(
				'e = crew_log["entry"]\nprint(e.str.contains("ari").sum(), e.str.contains("ari", case=False).sum())'
			).trim()
		).toBe('0 2');
	});

	it('TryThis: replace writes the name; first names', () => {
		expect(run('print(crew_log["entry"].str.replace("ARI", "Aristarchus")[3])').trim()).toBe(
			'Aristarchus heater spiked to 31.8 C; reset'
		);
		expect(run('print(crew_log["author"].str.split(" ").str[0].tolist())').trim()).toBe(
			"['Kenji', 'Priya', 'Jonas', 'Wanjiru', 'Ayla', 'Priya']"
		);
	});

	it('TryThis: only the harvest entry mentions kg', () => {
		expect(
			run(
				'm = crew_log["entry"].str.contains("kg")\nprint(m.sum(), crew_log[m].index.tolist())'
			).trim()
		).toBe('1 [5]');
	});

	it('extract: 21.8, NaN, NaN, 31.8, 26.5, NaN as str; to_numeric float64; only entry 3 is above 30', () => {
		const [found, rest] = runSnippet(examples.extract).split('\n\n');
		expect(found).toMatch(
			/^0\s+21\.8\n1\s+NaN\n2\s+NaN\n3\s+31\.8\n4\s+26\.5\n5\s+NaN\nName: entry, dtype: str$/
		);
		expect(rest).toMatch(/^float64\n3\s+Wanjiru Kamau\n/);
	});
});

describe('columns/str-methods: SQL', () => {
	it('LIKE ignores upper and lower case in SQLite but not in PostgreSQL', async () => {
		const sql = "SELECT COUNT(*) FROM crops WHERE variety LIKE '%lunar%'";
		expect(await sqlRows('sqlite', sql)).toEqual([[1]]);
		expect(await sqlRows('postgres', sql)).toEqual([[0]]);
	});
});

describe.skipIf(!hasVenvPython())('columns/str-methods: SQL comparison (contains ↔ LIKE)', () => {
	it('contains("tom") finds nothing; case=False finds Micro Tom (dwarf)', () => {
		const out = runSnippet(String.raw`import pandas as pd
crops = pd.read_csv("crops.csv")
print(len(crops[crops["variety"].str.contains("tom")]))
print(crops[crops["variety"].str.contains("tom", case=False)]["variety"].tolist())`);
		expect(out.trim().split('\n')).toEqual(['0', "['Micro Tom (dwarf)']"]);
	});
});
