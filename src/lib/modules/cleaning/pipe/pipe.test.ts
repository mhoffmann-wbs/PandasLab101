import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('cleaning/pipe', () => {
	const out = runSnippet(examples.chain).trimEnd();
	const run = (extra: string) =>
		runSnippet(`${examples.chain}\nprint("---")\n${extra}`).split('---\n')[1].trim();
	const STEPS = `m = manifest.rename(columns={"Item": "item", "Qty": "qty"})`;

	it('three of seven rows are left, weighing 31.5 kg', () => {
		expect(out).toMatch(
			/^\s+item\s+qty\s+kg\n0\s+potassium nitrate\s+25 kg\s+25\.0\n2\s+yeast\s+0\.5 kg\s+0\.5\n4\s+coffee\s+6 kg\s+6\.0\n7 3 31\.5$/
		);
	});

	it('item only exists after rename; the original has Item', () => {
		expect(run('print("item" in manifest.columns, "Item" in manifest.columns)')).toBe('False True');
	});

	it('the seed pack is 80g, without a space, and drops out', () => {
		expect(
			run(
				'q = manifest.loc[manifest["Item"].str.contains("Seed"), "Qty"].item()\nprint(q, "seed pack: spinach" in cargo["item"].tolist())'
			)
		).toBe('80g False');
	});

	it('TryThis: without dropna 6 rows, NaN for seed pack, gloves, test strips', () => {
		expect(
			run(
				`${STEPS}.assign(item=lambda d: d["item"].str.strip().str.lower()).drop_duplicates(subset=["item", "qty"]).assign(kg=lambda d: pd.to_numeric(d["qty"].str.replace(" kg", ""), errors="coerce"))\nprint(len(m), m.loc[m["kg"].isna(), "item"].tolist())`
			)
		).toBe("6 ['seed pack: spinach', 'nitrile gloves', 'ph test strips']");
	});

	it('TryThis: manifest["item"] inside the chain is a KeyError', () => {
		expect(
			run(
				'try:\n    manifest.rename(columns={"Item": "item", "Qty": "qty"}).assign(item=manifest["item"].str.strip().str.lower())\nexcept Exception as e:\n    print(type(e).__name__)'
			)
		).toBe('KeyError');
	});

	it('TryThis: drop_duplicates before lowercasing keeps both yeast rows: 32.0 kg', () => {
		expect(
			run(
				`${STEPS}.drop_duplicates(subset=["item", "qty"]).assign(item=lambda d: d["item"].str.strip().str.lower()).assign(kg=lambda d: pd.to_numeric(d["qty"].str.replace(" kg", ""), errors="coerce")).dropna(subset=["kg"])\nprint((m["item"] == "yeast").sum(), m["kg"].sum())`
			)
		).toBe('2 32.0');
	});

	it('pipe: the same 31.5 kg, and the pipe chain equals the nested call', () => {
		expect(runSnippet(examples.pipe).trim()).toBe('31.5\nTrue');
	});
});
