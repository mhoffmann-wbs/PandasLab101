// The tables the module's visual shows: what read_json, json_normalize and read_excel make of the
// JSON and Excel files, built from the same data as the files. json-excel.test.ts checks every
// column name, dtype and value against pandas.

import { kepLogger, supplySheet } from '#lib/data/files.ts';
import type { XlsxCell } from '#lib/data/xlsx.ts';
import type { View, ViewColumn } from '#lib/frame/index.ts';
import { parseIso } from '#lib/frame/time.ts';
import type { Dtype, Value } from '#lib/frame/types.ts';

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

/** A value as Python's repr prints it after json.load (how pandas shows a dict in a cell). */
export function pyRepr(v: Json): string {
	if (v === null) return 'None';
	if (typeof v === 'boolean') return v ? 'True' : 'False';
	if (typeof v === 'number') return String(v);
	if (typeof v === 'string') return `'${v}'`;
	if (Array.isArray(v)) return `[${v.map(pyRepr).join(', ')}]`;
	return `{${Object.entries(v)
		.map(([k, x]) => `'${k}': ${pyRepr(x)}`)
		.join(', ')}}`;
}

const us = (iso: string) => parseIso(iso)!.us;

function view(columns: [string, Dtype][], rows: Value[][]): View {
	return {
		columns: columns.map(([name, dtype]): ViewColumn => ({ name, dtype })),
		rows: rows.map((cells, i) => ({ id: i, label: i, cells }))
	};
}

const records = kepLogger.readings as unknown as Record<string, Json>[];

/** `pd.read_json("kep_logger.json")`: the header repeated on every row, the records as dicts. */
export const readJsonView = view(
	[
		['logger', 'str'],
		['module_id', 'str'],
		['firmware', 'str'],
		['exported_at', 'datetime64[us]'],
		['readings', 'object']
	],
	records.map((r) => [
		kepLogger.logger,
		kepLogger.module_id,
		kepLogger.firmware,
		us(kepLogger.exported_at),
		pyRepr(r)
	])
);

/** `pd.json_normalize(doc, record_path="readings", meta=["logger", "module_id"])`. */
export const normalizedView = view(
	[
		['taken_at', 'str'],
		['temp_c', 'float64'],
		['air.humidity_pct', 'float64'],
		['air.co2_ppm', 'int64'],
		['event', 'str'],
		['logger', 'str'],
		['module_id', 'str']
	],
	records.map((r) => {
		const air = r.air as Record<string, number>;
		return [
			r.taken_at as string,
			r.temp_c as number,
			air.humidity_pct,
			air.co2_ppm,
			(r.event as string | undefined) ?? null,
			kepLogger.logger,
			kepLogger.module_id
		];
	})
);

const shipments = supplySheet.find((s) => s.name === 'Shipments')!.rows;

/** Rows to skip above the header in the "Shipments" sheet. */
export const SKIP = shipments.findIndex((r) => r[0] === 'shipment_id');

/** The "Shipments" sheet cell by cell, as Excel shows it (for the grid). */
export const sheetRows: XlsxCell[][] = shipments;

/** `pd.read_excel("supply_sheet.xlsx", sheet_name="Shipments", skiprows=3, …)`. */
export const excelView = view(
	(shipments[SKIP] as string[]).map((name, j): [string, Dtype] => [
		name,
		(
			[
				'int64',
				'str',
				'str',
				'float64',
				'str',
				'bool',
				'datetime64[us]',
				'datetime64[us]'
			] as Dtype[]
		)[j]
	]),
	shipments
		.slice(SKIP + 1)
		.map((row) => row.map((c) => (c !== null && typeof c === 'object' ? us(c.date) : (c as Value))))
);
