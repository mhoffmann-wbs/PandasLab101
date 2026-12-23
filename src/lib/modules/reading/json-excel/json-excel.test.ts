import { describe, expect, it } from 'vitest';
import { formatDatetime } from '#lib/frame/time.ts';
import type { View } from '#lib/frame/index.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';
import { excelView, normalizedView, readJsonView, SKIP } from './stages.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels, and the tables
// the visual shows (stages.ts) against pandas.
describe.skipIf(!hasVenvPython())('reading/json-excel', () => {
	const HEAD = `import json
import pandas as pd
with open("kep_logger.json") as f:
    doc = json.load(f)
def xl(**kw):
    return pd.read_excel("supply_sheet.xlsx", engine="calamine", **kw)
def dump(df):
    def cell(x):
        if x is None or x is pd.NaT or (isinstance(x, float) and x != x):
            return None
        if isinstance(x, pd.Timestamp):
            return str(x)
        if isinstance(x, dict):
            return repr(x)
        return x.item() if hasattr(x, "item") else x
    print(json.dumps({"columns": list(df.columns), "dtypes": [str(d) for d in df.dtypes],
                      "rows": [[cell(x) for x in row] for row in df.itertuples(index=False)]}))
`;
	const py = (code: string) => runSnippet(`${HEAD}${code}`).trim();
	const asPd = (v: View) => ({
		columns: v.columns.map((c) => c.name),
		dtypes: v.columns.map((c) => c.dtype),
		rows: v.rows.map((r) =>
			r.cells.map((x, j) =>
				x !== null && v.columns[j].dtype === 'datetime64[us]' ? formatDatetime(x as number) : x
			)
		)
	});

	it('the visual: read_json, json_normalize and read_excel as pandas gives them', () => {
		expect(JSON.parse(py('dump(pd.read_json("kep_logger.json"))'))).toEqual(asPd(readJsonView));
		expect(
			JSON.parse(
				py('dump(pd.json_normalize(doc, record_path="readings", meta=["logger", "module_id"]))')
			)
		).toEqual(asPd(normalizedView));
		expect(JSON.parse(py(`dump(xl(sheet_name="Shipments", skiprows=${SKIP}))`))).toEqual(
			asPd(excelView)
		);
		expect(SKIP).toBe(3);
	});

	it('read_json: 6 rows (no records 13:00-15:00), the header repeated, readings as dicts', () => {
		const out = runSnippet(examples.readJson);
		expect(out).toMatch(/^\(6, 5\)$/m);
		expect(out).toMatch(/^2\s+KEP-L1\s+KEP 2041-03-11 18:05:00$/m);
		expect(out).toContain(
			"{'taken_at': '2041-03-11T10:00:00', 'temp_c': 19.9, 'air': {'humidity_pct': 56.6, 'co2_ppm': 712}}"
		);
		expect(
			py(
				'd = pd.read_json("kep_logger.json"); print(d["logger"].unique().tolist(), type(d.loc[0, "readings"]).__name__, d["exported_at"].dtype)'
			)
		).toBe("['KEP-L1'] dict datetime64[us]");
	});

	it('json_normalize: air.* columns, event NaN except the 16:00 reboot, taken_at stays text', () => {
		const out = runSnippet(examples.normalize);
		expect(out).toMatch(/^taken_at\s+datetime64\[us\]$/m);
		expect(out).toMatch(/^air\.co2_ppm\s+int64$/m);
		expect(out).toMatch(/^event\s+str$/m);
		expect(
			py(
				'n = pd.json_normalize(doc, record_path="readings"); print(n["taken_at"].dtype, n["event"].notna().sum(), n.loc[n["event"].notna(), "taken_at"].tolist())'
			)
		).toBe("str 1 ['2041-03-11T16:00:00']");
		expect(py('print(pd.json_normalize(doc["readings"]).columns.tolist())')).toBe(
			"['taken_at', 'temp_c', 'air.humidity_pct', 'air.co2_ppm', 'event']"
		);
	});

	it('read_excel without skiprows takes the title as header; without engine it asks for openpyxl', () => {
		expect(
			py('print(xl(sheet_name="Shipments").columns[0], xl(sheet_name="Shipments").shape)')
		).toBe('Selene Greenhouse – supplies from Earth (11, 8)');
		expect(
			py(
				'try:\n    pd.read_excel("supply_sheet.xlsx")\nexcept ImportError as e:\n    print("ImportError", "openpyxl" in str(e))'
			)
		).toBe('ImportError True');
		expect(
			py(
				'print(xl(sheet_name="Shipments", header=3).equals(xl(sheet_name="Shipments", skiprows=3)))'
			)
		).toBe('True');
	});

	it('the Excel example: dtypes, 3 NaT in arrived, the first sheet is the default', () => {
		const out = runSnippet(examples.excel);
		expect(out).toMatch(/^perishable\s+bool$/m);
		expect(out).toMatch(/^eta\s+datetime64\[us\]$/m);
		expect(
			py(
				's = xl(sheet_name="Shipments", skiprows=3); print(s["arrived"].isna().sum(), xl(skiprows=3).equals(s))'
			)
		).toBe('3 True');
	});

	it('read_json: records or an object of columns (default orient); names ending in _at become dates', () => {
		expect(
			py(
				'from io import StringIO\nprint(pd.read_json(StringIO(\'[{"a": 1, "b": 3}, {"a": 2, "b": 4}]\')).to_dict("list"))\nc = pd.read_json(StringIO(\'{"a": {"x": 1, "y": 2}, "b": {"x": 3, "y": 4}}\'))\nprint(c.columns.tolist(), c.index.tolist())\nd = pd.read_json(StringIO(\'[{"logged_at": "2041-03-11T10:00:00", "logged": "2041-03-11T10:00:00"}]\'))\nprint(d.dtypes.astype(str).tolist())'
			)
		).toBe("{'a': [1, 2], 'b': [3, 4]}\n['a', 'b'] ['x', 'y']\n['datetime64[us]', 'str']");
	});

	it('the export jumps from 12:00 to 16:00; the three NaT shipments belong to run R-17', () => {
		expect(py('print([r["taken_at"][11:16] for r in doc["readings"]])')).toBe(
			"['10:00', '11:00', '12:00', '16:00', '17:00', '18:00']"
		);
		expect(
			py(
				's = xl(sheet_name="Shipments", skiprows=3); print(s.loc[s["arrived"].isna(), "run"].tolist())'
			)
		).toBe("['R-17', 'R-17', 'R-17']");
	});

	it('TryThis answers', () => {
		expect(py('print(xl(sheet_name=1).equals(xl(sheet_name="Runs")))')).toBe('True');
		expect(
			py('print(pd.json_normalize(doc, record_path="readings", sep="_").columns.tolist()[2:4])')
		).toBe("['air_humidity_pct', 'air_co2_ppm']");
		expect(py('print(len(pd.json_normalize(doc, record_path="readings").columns))')).toBe('5');
		expect(
			py('print(xl(sheet_name="Shipments", skiprows=3, usecols="A:C").columns.tolist())')
		).toBe("['shipment_id', 'run', 'item']");
	});

	it('sheet_name=None: a dict of both sheets; the merge on run', () => {
		const out = runSnippet(examples.sheets);
		expect(out).toMatch(/^\['Shipments', 'Runs'\]$/m);
		expect(
			py('b = xl(sheet_name=None, skiprows=3); print(b["Runs"].shape, b["Runs"].columns[0])')
		).toBe('(1, 4) R-16');
		expect(
			py(
				's = xl(sheet_name="Shipments", skiprows=3); r = xl(sheet_name="Runs"); m = s.merge(r, on="run", suffixes=("", "_run")); print(len(m), m.groupby("run")["shipment_id"].count().to_dict(), (m["eta"] == m["eta_run"]).all())'
			)
		).toBe("8 {'R-14': 2, 'R-15': 1, 'R-16': 2, 'R-17': 3} True");
	});
});
