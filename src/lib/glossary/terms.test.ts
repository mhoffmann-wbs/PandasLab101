import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import { terms } from './terms.ts';

describe('glossary', () => {
	it('every term has both languages and links at least one module', () => {
		for (const x of terms) {
			for (const lang of ['en', 'de'] as const) {
				expect(x.term[lang].trim(), `${x.id} term.${lang}`).not.toBe('');
				expect(x.definition[lang].trim(), `${x.id} definition.${lang}`).not.toBe('');
			}
			expect(x.modules.length, x.id).toBeGreaterThan(0);
		}
	});
});

// The definitions' claims about pandas behaviour, checked against real pandas.
describe.skipIf(!hasVenvPython())('glossary claims (pandas in .venv)', () => {
	const py = (code: string) =>
		runSnippet(`import pandas as pd\nimport numpy as np\n${code}`).trim();

	it('nan: NaN == NaN is False, only != is True; sums skip it; an int column with a gap is float64', () => {
		expect(py('n = float("nan")\nprint(n == n, n != n, n > 0, pd.Series([1, n]).sum())')).toBe(
			'False True False 1.0'
		);
		expect(py('print(pd.read_csv("readings.csv")["co2_ppm"].dtype)')).toBe('float64');
	});

	it('str dtype: text columns are str in pandas 3', () => {
		expect(py('print(pd.read_csv("readings.csv")["module_id"].dtype)')).toBe('str');
	});

	it('nullable dtype: Int64 keeps whole numbers, the gap prints as <NA>', () => {
		expect(
			py(
				's = pd.read_csv("readings.csv", dtype={"co2_ppm": "Int64"})["co2_ppm"]\nprint(s.dtype, s.isna().sum(), s.iloc[16] is pd.NA)'
			)
		).toBe('Int64 1 True');
	});

	it('summary statistics: describe rows', () => {
		expect(py('print(pd.read_csv("harvests.csv")["kg"].describe().index.tolist())')).toBe(
			"['count', 'mean', 'std', 'min', '25%', '50%', '75%', 'max']"
		);
	});

	it('label-position: a loc slice includes its end, an iloc slice excludes it', () => {
		expect(py('r = pd.read_csv("readings.csv")\nprint(len(r.loc[0:3]), len(r.iloc[0:3]))')).toBe(
			'4 3'
		);
	});

	it('alignment: a label only one side has gives NaN', () => {
		expect(
			py(
				'a = pd.Series([1, 2], index=["x", "y"])\nb = pd.Series([10, 20], index=["y", "z"])\nprint((a + b).to_dict())'
			)
		).toBe("{'x': nan, 'y': 12.0, 'z': nan}");
	});

	it('size vs count: size counts rows with NaN, count only values', () => {
		expect(
			py(
				'h = pd.read_csv("harvests.csv")\nh["all"] = 1\ng = h.groupby("all")["grade"]\nprint(g.size().item(), g.count().item())'
			)
		).toBe('15 14');
	});

	it('join is a left join on the index by default; pivot_table aggregates with the mean', () => {
		expect(
			py(
				'a = pd.DataFrame({"k": [1, 2]}).set_index("k")\nb = pd.DataFrame({"k": [1], "v": [5]}).set_index("k")\nprint(len(a.join(b)), a.join(b)["v"].isna().sum())'
			)
		).toBe('2 1');
		expect(
			py(
				'd = pd.DataFrame({"r": ["a", "a"], "c": ["x", "x"], "v": [1, 3]})\nprint(d.pivot_table(index="r", columns="c", values="v").iloc[0, 0])'
			)
		).toBe('2.0');
	});

	it('resample: empty bins appear, NaN for mean and 0 for sum', () => {
		expect(
			py(
				's = pd.Series([1.0, 2.0], index=pd.to_datetime(["2041-03-14 00:00", "2041-03-14 02:00"]))\nprint(s.resample("1h").mean().tolist(), s.resample("1h").sum().tolist())'
			)
		).toBe('[1.0, nan, 2.0] [1.0, 0.0, 2.0]');
	});

	it('rolling: rows with too few values in their window get NaN', () => {
		expect(py('print(pd.Series([1.0, 2.0, 3.0, 4.0]).rolling(3).mean().tolist())')).toBe(
			'[nan, nan, 2.0, 3.0]'
		);
	});

	it('ewm: span=3 halves the weight per row; the first row is its own value', () => {
		// Without NaN, ewm is linear: the mean of a unit impulse is that row's weight.
		expect(
			py(
				'import numpy as np\nw = [pd.Series(np.eye(4)[j]).ewm(span=3).mean()[3] for j in range(4)]\nprint([float(round(w[j + 1] / w[j], 12)) for j in range(3)], pd.Series([5.0, 1.0]).ewm(span=3).mean()[0])'
			)
		).toBe('[2.0, 2.0, 2.0] 5.0');
	});

	it('json_normalize: inner keys joined by a dot, NaN for a missing key', () => {
		expect(
			py(
				'n = pd.json_normalize([{"a": 1, "air": {"co2_ppm": 700}}, {"a": 2, "air": {"co2_ppm": 710}, "event": "reboot"}])\nprint(n.columns.tolist(), n["event"].isna().tolist())'
			)
		).toBe("['a', 'air.co2_ppm', 'event'] [True, False]");
	});

	it('read_excel: sheet_name=None gives a dict; without an engine package it raises ImportError', () => {
		expect(
			py(
				'b = pd.read_excel("supply_sheet.xlsx", sheet_name=None, engine="calamine")\nprint(type(b).__name__, list(b))\ntry:\n    pd.read_excel("supply_sheet.xlsx")\nexcept ImportError:\n    print("ImportError")'
			)
		).toBe("dict ['Shipments', 'Runs']\nImportError");
	});

	it('group-apply: no key column in the group; a value per group gives a Series, rows get the key in front', () => {
		expect(
			py(
				'g = pd.read_csv("harvests.csv").groupby("grade")\ncols = []\nv = g.apply(lambda d: cols.append("grade" in d.columns) or len(d))\nr = g.apply(lambda d: d.head(1))\nprint(any(cols), type(v).__name__, r.index.tolist()[0])'
			)
		).toBe("False Series ('A', 0)");
	});

	it('chained assignment never changes the frame; loc does', () => {
		expect(
			py(
				'import warnings\nwarnings.simplefilter("ignore")\nr = pd.read_csv("readings.csv")\nm = r["temp_c"] > 30\nr["temp_c"][m] = 0\nprint(r.loc[m, "temp_c"].tolist())\nr.loc[m, "temp_c"] = 0\nprint(r.loc[m, "temp_c"].tolist())'
			)
		).toBe('[31.8]\n[0.0]');
	});

	it('memory usage: 8 bytes per value in int64 and float64', () => {
		expect(
			py(
				'print(pd.Series([1, 2, 3]).memory_usage(index=False), pd.Series([1.5, 2.5]).memory_usage(index=False))'
			)
		).toBe('24 16');
	});

	it('date text on a DatetimeIndex: a day picks the whole day', () => {
		expect(
			py(
				'w = pd.read_csv("readings_week.csv", parse_dates=["taken_at"]).set_index("taken_at")\nd = w.loc["2041-03-14"]\nprint(d.index.min().hour, d.index.max().hour, d.index.normalize().nunique())'
			)
		).toBe('0 23 1');
	});
});
