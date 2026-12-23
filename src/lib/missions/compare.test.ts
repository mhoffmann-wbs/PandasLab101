// The comparison rules (compare.ts), pinned on results that real pandas produces.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Captured } from '#lib/python/capture.ts';
import { hasVenvPython, runCells } from '#lib/python/testing.ts';
import { compareCaptured, dtypeFamily, sortsResult } from './compare.ts';

const SETUP = `import pandas as pd
readings = pd.read_csv("readings.csv")
harvests = pd.read_csv("harvests.csv")
`;

// Each entry: an expression, run after SETUP; its value is captured.
const CODE = {
	mean: `harvests.groupby("grade")["kg"].sum()`,
	meanReset: `harvests.groupby("grade")["kg"].sum().reset_index()`,
	meanAsIndex: `harvests.groupby("grade", as_index=False)["kg"].sum()`,
	meanRenamed: `harvests.groupby("grade")["kg"].sum().rename("total")`,
	meanFrame: `harvests.groupby("grade")[["kg"]].sum()`,
	meanFrameRenamed: `harvests.groupby("grade")[["kg"]].sum().rename(columns={"kg": "total"})`,
	warm: `readings[readings["temp_c"] > 26][["module_id", "temp_c"]]`,
	warmSwapped: `readings[readings["temp_c"] > 26][["temp_c", "module_id"]]`,
	warmReset: `readings[readings["temp_c"] > 26][["module_id", "temp_c"]].reset_index(drop=True)`,
	warmSorted: `readings[readings["temp_c"] > 26][["module_id", "temp_c"]].sort_values("temp_c")`,
	warmAll: `readings[readings["temp_c"] > 26]`,
	warmer: `readings[readings["temp_c"] > 26.5][["module_id", "temp_c"]]`,
	warmEq: `readings[readings["temp_c"] > 25][["module_id", "temp_c"]].head(3)`,
	plants: `pd.read_csv("plantings.csv")["plants"]`,
	plantsFloat: `pd.read_csv("plantings.csv")["plants"].astype(float)`,
	plantsText: `pd.read_csv("plantings.csv")["plants"].astype(str)`,
	taken: `pd.to_datetime(readings["taken_at"])`,
	takenText: `readings["taken_at"]`,
	max: `readings["temp_c"].max()`,
	maxRow: `readings[["temp_c"]].max()`,
	sum01: `0.1 + 0.2`,
	sum03: `0.3`,
	modules: `readings["module_id"].unique()`,
	modulesSeries: `readings["module_id"].drop_duplicates()`,
	gaps: `readings[readings["temp_c"].isna()]["co2_ppm"]`
} as const;

describe.skipIf(!hasVenvPython())('compareCaptured on real pandas results', () => {
	const v = {} as Record<keyof typeof CODE, Captured>;
	beforeAll(() => {
		const keys = Object.keys(CODE) as (keyof typeof CODE)[];
		const out = runCells(keys.map((k) => ({ code: SETUP + CODE[k], scope: k, fresh: true })));
		keys.forEach((k, i) => {
			const o = out[i];
			if (!o.ok || !o.value) throw new Error(`${k}: ${o.ok ? 'no value' : o.error}`);
			v[k] = o.value;
		});
	}, 60_000);

	it('treats a named index like columns: groupby result, reset_index and as_index=False match', () => {
		expect(compareCaptured(v.meanReset, v.mean)).toBeNull();
		expect(compareCaptured(v.meanAsIndex, v.mean)).toBeNull();
		expect(compareCaptured(v.mean, v.meanAsIndex)).toBeNull();
	});

	it('lets a Series have any name, but a DataFrame column needs its name', () => {
		expect(compareCaptured(v.meanRenamed, v.mean)).toBeNull();
		expect(compareCaptured(v.meanFrame, v.mean)).toBeNull();
		expect(compareCaptured(v.meanFrameRenamed, v.meanFrame)).toEqual({
			kind: 'names',
			names: ['grade', 'kg']
		});
		// A Series fills the place of the expected column, whatever it is called.
		expect(compareCaptured(v.meanRenamed, v.meanFrame)).toBeNull();
	});

	it('ignores column order and unnamed row labels, unless the goal asks for the index', () => {
		expect(compareCaptured(v.warmSwapped, v.warm)).toBeNull();
		expect(compareCaptured(v.warmReset, v.warm)).toBeNull();
		expect(compareCaptured(v.warmReset, v.warm, { index: true })).toEqual({ kind: 'rows' });
		expect(compareCaptured(v.warm, v.warm, { index: true })).toBeNull();
	});

	it('compares the order only for ordered goals', () => {
		expect(compareCaptured(v.warm, v.warmSorted)).toBeNull();
		expect(compareCaptured(v.warm, v.warmSorted, { ordered: true })).toEqual({ kind: 'order' });
		expect(compareCaptured(v.warmSorted, v.warmSorted, { ordered: true })).toBeNull();
	});

	it('says what differs first: columns, row count, values', () => {
		expect(compareCaptured(v.warmAll, v.warm)).toEqual({ kind: 'columns', expected: 2, actual: 6 });
		expect(compareCaptured(v.warmer, v.warm)).toEqual({ kind: 'rowCount', expected: 5, actual: 3 });
		expect(compareCaptured(v.warmEq, v.warmer)).toEqual({ kind: 'rows' });
	});

	it('matches ints with whole floats, but not text; a dtype family mismatch is named', () => {
		expect(v.plants.kind === 'series' && v.plants.columns[0].dtype).toBe('int64');
		expect(compareCaptured(v.plantsFloat, v.plants)).toBeNull();
		expect(compareCaptured(v.plantsFloat, v.plants, { dtypes: true })).toEqual({
			kind: 'dtypes',
			column: '',
			expected: 'int64',
			actual: 'float64'
		});
		expect(compareCaptured(v.plantsText, v.plants)).toMatchObject({
			kind: 'dtypes',
			expected: 'int64',
			actual: 'str'
		});
		// Unparsed timestamps are text; the feedback names the dtype, not just "values differ".
		expect(compareCaptured(v.takenText, v.taken)).toMatchObject({
			kind: 'dtypes',
			expected: 'datetime64[us]',
			actual: 'str'
		});
	});

	it('compares scalars, with float noise forgiven', () => {
		expect(compareCaptured(v.max, v.max)).toBeNull();
		expect(compareCaptured(v.sum01, v.sum03)).toBeNull();
		expect(compareCaptured(v.warm, v.max)).toEqual({ kind: 'value', expectedScalar: true });
		// A one-value Series (DataFrame.max) counts as that value.
		expect(compareCaptured(v.maxRow, v.max)).toBeNull();
	});

	it('takes arrays (unique) like Series, and missing values as equal', () => {
		expect(compareCaptured(v.modules, v.modulesSeries)).toBeNull();
		expect(v.gaps.kind === 'series' && v.gaps.columns[0].values).toEqual([823]);
	});
});

describe('helpers', () => {
	it('sortsResult spots sorting calls', () => {
		expect(sortsResult('df.sort_values("x")')).toBe(true);
		expect(sortsResult('df["x"].value_counts()')).toBe(true);
		expect(sortsResult('df.nlargest(3, "x")')).toBe(true);
		expect(sortsResult('df[df["x"] > 1]')).toBe(false);
	});
	it('dtypeFamily groups numbers, text, datetimes', () => {
		expect(dtypeFamily('Int64')).toBe('number');
		expect(dtypeFamily('float64')).toBe('number');
		expect(dtypeFamily('str')).toBe('text');
		expect(dtypeFamily('object')).toBe('text');
		expect(dtypeFamily('datetime64[us]')).toBe('datetime');
		expect(dtypeFamily('boolean')).toBe('bool');
	});
});
