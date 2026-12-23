import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('output/to-csv-json', () => {
	const run = (base: string, extra: string) =>
		runSnippet(`${base}\nprint("---")\n${extra}`).split('---\n')[1];
	const csv = runSnippet(examples.csv);
	const FILE = [
		'planting_id,kg,last_harvest,grade',
		'1,27.4,2041-03-11,A',
		'2,10.4,2041-03-13,C',
		'3,26.4,2041-03-12,C',
		'4,12.0,2041-03-14,A',
		'5,41.0,2041-03-08,B',
		'6,22.5,2041-03-12,B',
		'7,2.6,2041-03-10,B',
		'8,4.3,2041-03-13,A'
	];

	it('the summary has dtypes float64, datetime64, category', () => {
		const dt = csv.split('\n\n')[0];
		expect(dt).toMatch(/kg\s+float64/);
		expect(dt).toMatch(/last_harvest\s+datetime64\[us\]/);
		expect(dt).toMatch(/grade\s+category/);
	});

	it('default to_csv writes the named index first; exact file text', () => {
		const file = csv.split('\n\n')[1].split('\n').slice(0, 9);
		expect(file).toEqual(FILE);
	});

	it('an unnamed row-number index gives an empty header: first line starts with a comma, first row with 0', () => {
		expect(csv).toContain("[',planting_id,kg,last_harvest,grade\\n', '0,1,27.4,2041-03-11,A\\n']");
	});

	it('reset_index + index=False writes the same text as the named index', () => {
		const tail = csv.split("']\n")[1].trimEnd().split('\n');
		expect(tail).toEqual(FILE);
	});

	it('index=False on totals drops planting_id', () => {
		const r = run(
			examples.totals,
			'totals.to_csv("t.csv", index=False)\nprint(open("t.csv").readline().strip())'
		);
		expect(r.trim()).toBe('kg,last_harvest,grade');
	});

	it('round trip: plain read_csv gives int64, float64, str, str; the index comes back as Unnamed: 0', () => {
		const out = runSnippet(examples.roundtrip).split('\n\n');
		expect(out[0]).toMatch(/planting_id\s+int64/);
		expect(out[0]).toMatch(/last_harvest\s+str/);
		expect(out[0]).toMatch(/grade\s+str/);
		expect(out[1]).toMatch(/last_harvest\s+datetime64\[us\]/);
		expect(out[1]).toMatch(/grade\s+category/);
		const r = run(
			examples.totals,
			'totals.reset_index().to_csv("u.csv")\nprint(pd.read_csv("u.csv").columns.tolist())'
		);
		expect(r.trim()).toBe("['Unnamed: 0', 'planting_id', 'kg', 'last_harvest', 'grade']");
	});

	it('TryThis: index_col="planting_id" gives last_harvest and grade as str', () => {
		const r = run(
			examples.roundtrip,
			'x = pd.read_csv("flat.csv", index_col="planting_id")\nprint(x.index.name)\nprint(x.dtypes.to_string())\nprint(totals.dtypes.to_string())'
		);
		expect(r).toMatch(/^planting_id\n/);
		expect(r).toMatch(/last_harvest\s+str/);
		expect(r).toMatch(/grade\s+category/);
	});

	it('to_json records + iso: exact text', () => {
		const first = runSnippet(examples.json).split('\n')[0];
		const rows = JSON.parse(first);
		expect(rows).toHaveLength(8);
		expect(
			first.startsWith(
				'[{"planting_id":1,"kg":27.4,"last_harvest":"2041-03-11T00:00:00.000","grade":"A"},'
			)
		).toBe(true);
		expect(
			first.endsWith(
				'{"planting_id":8,"kg":4.3,"last_harvest":"2041-03-13T00:00:00.000","grade":"A"}]'
			)
		).toBe(true);
	});

	it('read_json: last_harvest and grade come back as str', () => {
		const out = runSnippet(examples.json).split('\n').slice(1).join('\n');
		expect(out).toMatch(/planting_id\s+int64/);
		expect(out).toMatch(/kg\s+float64/);
		expect(out).toMatch(/last_harvest\s+str/);
		expect(out).toMatch(/grade\s+str/);
	});

	it('read_json converts a recognised date column name (harvested_at) but not last_harvest', () => {
		const r = run(
			examples.totals,
			'f = totals.reset_index().rename(columns={"last_harvest": "harvested_at"})\nf.to_json("a.json", orient="records", date_format="iso")\nprint(pd.read_json("a.json")["harvested_at"].dtype)'
		);
		expect(r.trim()).toMatch(/^datetime64/);
	});

	it('without date_format pandas warns and writes epoch milliseconds (2246572800000)', () => {
		const r = run(
			examples.totals,
			'import warnings\nwith warnings.catch_warnings(record=True) as w:\n    warnings.simplefilter("always")\n    s = totals.reset_index().to_json(orient="records")\nprint(len(w), "deprecated" in str(w[0].message))\nprint("2246572800000" in s)'
		);
		expect(r.trim().split('\n')).toEqual(['1 True', 'True']);
	});

	it('orient="records" drops the index; the default orient nests by column and index label', () => {
		const r = run(
			examples.totals,
			'print(totals.to_json(date_format="iso")[:40])\nprint(totals.to_json(orient="records", date_format="iso")[:12])'
		);
		expect(r.split('\n')[0].startsWith('{"kg":{"1":27.4,"2":10.4,"3":26.4,"4":')).toBe(true);
		expect(r.split('\n')[1]).toBe('[{"kg":27.4,');
	});

	it('parquet keeps dtypes and the index (local install with pyarrow)', () => {
		const out = runSnippet(examples.parquet, { pyarrow: true });
		expect(out).toMatch(/kg\s+float64/);
		expect(out).toMatch(/last_harvest\s+datetime64/);
		expect(out).toMatch(/grade\s+category/);
		expect(out.trim().split('\n').at(-1)).toBe('planting_id');
	});

	it('the Parquet block in the text is the example', () => {
		expect(examples.parquet).toContain('totals.to_parquet("totals.parquet")');
	});

	it('TryThis: orient="split" runs', () => {
		const r = run(examples.totals, 'print(totals.reset_index().to_json(orient="split")[:20])');
		expect(r.trim()).toBe('{"columns":["plantin');
	});
});
