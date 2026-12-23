import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('performance/category', () => {
	const mem = runSnippet(examples.memory).trim().split('\n');
	const ord = runSnippet(examples.ordered).split('\n\n');
	const run = (code: string) => runSnippet(`import pandas as pd\n${code}`);

	// The browser's 32-bit Python measures 23,508 and 1,049 bytes; .venv about 43,000 and 1,200.
	it('module_id is str with 5 distinct values, tens of KB; as category about 1 KB, over 20x less', () => {
		expect(mem[0]).toBe('str 5');
		const before = Number(mem[1]);
		expect(before).toBeGreaterThan(20_000);
		expect(before).toBeLessThan(100_000);
		const after = Number(mem[mem.length - 1]);
		expect(after).toBeGreaterThan(900);
		expect(after).toBeLessThan(1_500);
		expect(before).toBeGreaterThan(20 * after);
	});

	it('categories are the five sorted names; codes are int8; first codes 4, 1, 2 (TYC, COP, KEP)', () => {
		expect(mem[1 + 1]).toBe('category');
		expect(mem[3]).toContain("['ARI', 'COP', 'KEP', 'PLA', 'TYC']");
		expect(mem[4]).toBe('int8');
		expect(mem.slice(5, 8).map((l) => l.trim().split(/\s+/)[1])).toEqual(['4', '1', '2']);
		const names = run(
			'r = pd.read_csv("readings_week.csv")["module_id"]\nprint(r.head(3).tolist())'
		).trim();
		expect(names).toBe("['TYC', 'COP', 'KEP']");
	});

	it('everything else keeps working: value_counts, == and groupby see labels', () => {
		const r = run(
			'r = pd.read_csv("readings_week.csv")\nr["module_id"] = r["module_id"].astype("category")\nprint(r["module_id"].value_counts().index.tolist())\nprint((r["module_id"] == "KEP").sum())\nprint(r.groupby("module_id")["co2_ppm"].size().index.tolist())'
		).split('\n');
		expect(r[0]).toContain("'KEP'");
		expect(r[1]).toBe('165');
		expect(r[2]).toBe("['ARI', 'COP', 'KEP', 'PLA', 'TYC']");
	});

	it('sorting follows C, B, A; the ungraded harvest 14 goes last', () => {
		const ids = ord[0].trim().split('\n').slice(1);
		expect(ids.map((l) => l.trim().split(/\s+/)[2])).toEqual(['C', 'C', 'B', 'B']);
		const r = run(
			'h = pd.read_csv("harvests.csv")\nh["grade"] = h["grade"].astype(pd.CategoricalDtype(["C","B","A"], ordered=True))\ns = h.sort_values("grade")\nprint(s["harvest_id"].iloc[-1])'
		).split('\n');
		expect(r[0]).toBe('14');
	});

	it('>= "B" is true for 12 harvests; the ungraded one is False', () => {
		expect(ord[1].trim().split('\n')[0]).toBe('12');
		const r = run(
			'h = pd.read_csv("harvests.csv")\nh["grade"] = h["grade"].astype(pd.CategoricalDtype(["C","B","A"], ordered=True))\nprint((h["grade"] >= "B")[13])\nprint(h["grade"].cat.codes[13])'
		).split('\n');
		expect(r[0]).toBe('False');
		expect(r[1]).toBe('-1');
	});

	it('the missing grade stays NaN', () => {
		const lines = ord[1].trim().split('\n');
		expect(lines[lines.length - 1].trim().split(/\s+/)).toEqual(['13', '14', 'NaN']);
	});

	it('unused categories stay after filtering: value_counts lists C and B with 0', () => {
		const vc = ord[2].trim().split('\n');
		expect(vc.find((l) => l.startsWith('A'))).toMatch(/A\s+7/);
		expect(vc.find((l) => l.startsWith('B'))).toMatch(/B\s+0/);
		expect(vc.find((l) => l.startsWith('C'))).toMatch(/C\s+0/);
	});

	it('remove_unused_categories drops them', () => {
		const r = run(
			'h = pd.read_csv("harvests.csv")\nh["grade"] = h["grade"].astype(pd.CategoricalDtype(["C","B","A"], ordered=True))\no = h[h["grade"] == "A"]\nprint(o["grade"].cat.remove_unused_categories().value_counts().to_dict())'
		).trim();
		expect(r).toBe("{'A': 7}");
	});

	it('pandas 3 groupby on a categorical is observed=True: only A; observed=False adds C and B with 0.0', () => {
		const g = ord[3].trim().split('\n');
		expect(g.filter((l) => /^[ABC]\s/.test(l))).toHaveLength(1);
		expect(g.join('\n')).toMatch(/A\s+45\.5/);
		const r = run(
			'h = pd.read_csv("harvests.csv")\nh["grade"] = h["grade"].astype(pd.CategoricalDtype(["C","B","A"], ordered=True))\no = h[h["grade"] == "A"]\nprint(o.groupby("grade", observed=False)["kg"].sum().to_dict())'
		).trim();
		expect(r).toBe("{'C': 0.0, 'B': 0.0, 'A': 45.5}");
	});

	it('TryThis: unordered category raises TypeError on >=', () => {
		const r = run(
			'h = pd.read_csv("harvests.csv")\nc = h["grade"].astype("category")\ntry:\n    c >= "B"\nexcept TypeError as e:\n    print("TypeError")'
		).trim();
		expect(r).toBe('TypeError');
	});

	it('TryThis: cat.codes.nunique() is 5', () => {
		expect(
			run(
				'r = pd.read_csv("readings_week.csv")\nprint(r["module_id"].astype("category").cat.codes.nunique())'
			).trim()
		).toBe('5');
	});
});
