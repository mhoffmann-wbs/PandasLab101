import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('cleaning/duplicates', () => {
	const out = runSnippet(examples.dupes);
	const parts = out.split('\n\n');
	const run = (extra: string) =>
		runSnippet(`${examples.dupes}\nprint("---")\n${extra}`).split('---\n')[1];

	it('no duplicates as typed (0); after cleaning only row 3 is marked', () => {
		expect(parts[0]).toMatch(/^0\n/);
		expect(parts[0]).toMatch(/2\s+False\n3\s+True\n4\s+False/);
		expect(parts[0].match(/True/g)).toHaveLength(1);
	});

	it('drop_duplicates leaves 6 rows with labels 0, 1, 2, 4, 5, 6', () => {
		const rows = parts[1].trim().split('\n').slice(1);
		expect(rows.map((r) => r.trim().split(/\s+/)[0])).toEqual(['0', '1', '2', '4', '5', '6']);
	});

	it('the stray space is stripped from Potassium nitrate', () => {
		expect(run('print(repr(manifest["Item"][0]), repr(clean["Item"][0]))').trim()).toBe(
			"' Potassium nitrate ' 'potassium nitrate'"
		);
	});

	it('subset="planting_id": 15 -> 8, ids 1,2,3,5,6,7,8,12', () => {
		expect(parts[2]).toContain('15 -> 8');
		expect(parts[2]).toMatch(/0\s+1\n1\s+2\n2\s+3\n4\s+5\n5\s+6\n6\s+7\n7\s+8\n11\s+12/);
	});

	it('TryThis: keep="last" keeps 6, 9, 10, 11, 12, 13, 14, 15', () => {
		expect(
			run(
				'print(harvests.drop_duplicates(subset="planting_id", keep="last")["harvest_id"].tolist())'
			).trim()
		).toBe('[6, 9, 10, 11, 12, 13, 14, 15]');
	});

	it('TryThis: keep=False leaves 2 rows (ids 6, 12)', () => {
		expect(
			run(
				'k = harvests.drop_duplicates(subset="planting_id", keep=False)\nprint(len(k), k["harvest_id"].tolist())'
			).trim()
		).toBe('2 [6, 12]');
	});

	it('TryThis: 1 repeated shipment number; duplicated(keep=False) shows both yeast lines', () => {
		expect(run('print(clean.duplicated(subset="Shipment No").sum())').trim()).toBe('1');
		expect(run('print(clean[clean.duplicated(keep=False)].index.tolist())').trim()).toBe('[2, 3]');
	});

	it('biggest: 13 of 15 harvests share a planting; one biggest per planting, planting 7 keeps harvest 9', () => {
		const [head, table] = runSnippet(examples.biggest).split('\n\n');
		expect(head.trim()).toBe('13 of 15 harvests share a planting');
		const rows = table
			.trim()
			.split('\n')
			.slice(1)
			.map((r) => r.trim().split(/\s+/).slice(1));
		expect(rows).toEqual([
			['1', '3', '14.8'],
			['2', '5', '5.5'],
			['3', '1', '9.6'],
			['4', '7', '6.2'],
			['5', '6', '41.0'],
			['6', '12', '22.5'],
			['7', '9', '1.4'],
			['8', '8', '2.4']
		]);
	});

	it('the first harvest of planting 7 is 2 (1.2 kg)', () => {
		expect(
			run(
				'f = harvests.drop_duplicates(subset="planting_id")\nprint(f.loc[f["planting_id"] == 7, ["harvest_id", "kg"]].values.tolist())'
			).trim()
		).toBe('[[2.0, 1.2]]');
	});
});
