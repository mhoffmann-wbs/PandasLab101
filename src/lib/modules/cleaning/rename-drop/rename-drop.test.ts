import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('cleaning/rename-drop', () => {
	const out = runSnippet(examples.tidy);
	const parts = out.split('\n\n');
	const run = (extra: string) =>
		runSnippet(`${examples.tidy}\nprint("---")\n${extra}`).split('---\n')[1];

	it('rename changes only the named columns; an unknown name is ignored silently', () => {
		const [a, b] = parts[0].trim().split('\n');
		expect(a).toBe("['shipment_no', 'item', 'qty', 'Shipped', 'Notes']");
		expect(b).toBe("['Shipment No', 'Item', 'Qty', 'Shipped', 'Notes']");
	});

	it('columns.str.lower().str.replace cleans all names', () => {
		expect(parts[1].trim()).toBe("['shipment_no', 'item', 'qty', 'shipped', 'notes']");
	});

	it('drop(columns=["notes"]) returns 4 columns and keeps the original at 5', () => {
		const [head, ...rest] = parts[2].trim().split('\n');
		expect(head.trim().split(/\s+/)).toEqual(['shipment_no', 'item', 'qty', 'shipped']);
		expect(rest.slice(0, 3)).toHaveLength(3);
		expect(rest[3]).toBe("['shipment_no', 'item', 'qty', 'shipped', 'notes']");
	});

	it('TryThis: renaming qty works after the cleaning', () => {
		expect(run('print(manifest.rename(columns={"qty": "quantity"}).columns.tolist())').trim()).toBe(
			"['shipment_no', 'item', 'quantity', 'shipped', 'notes']"
		);
	});

	it('TryThis: dropping a missing column raises KeyError; errors="ignore" silences it', () => {
		expect(
			run(
				'try:\n    manifest.drop(columns=["colour"])\nexcept KeyError:\n    print("KeyError")\nprint(manifest.drop(columns=["colour"], errors="ignore").shape)'
			).trim()
		).toBe('KeyError\n(7, 5)');
	});

	it('TryThis: two columns at once; attribute access works for item', () => {
		expect(run('print(manifest.drop(columns=["notes", "shipped"]).shape)').trim()).toBe('(7, 3)');
		expect(run('print(manifest.item[0].strip())').trim()).toBe('Potassium nitrate');
	});

	it('TryThis: rename(columns=str.lower) keeps the space; add_prefix; set_axis and its length check', () => {
		expect(
			run(
				'print(pd.read_csv("earth_manifest.csv").rename(columns=str.lower).columns.tolist())'
			).trim()
		).toBe("['shipment no', 'item', 'qty', 'shipped', 'notes']");
		expect(run('print(manifest.add_prefix("m_").columns.tolist())').trim()).toBe(
			"['m_shipment_no', 'm_item', 'm_qty', 'm_shipped', 'm_notes']"
		);
		expect(
			run(
				'print(manifest.set_axis(["no", "item", "qty", "date", "note"], axis=1).columns.tolist())\ntry:\n    manifest.set_axis(["a", "b"], axis=1)\nexcept ValueError:\n    print("ValueError")'
			).trim()
		).toBe("['no', 'item', 'qty', 'date', 'note']\nValueError");
	});
});
