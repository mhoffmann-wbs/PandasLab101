/*
 * Files in other formats than CSV, for the module reading/json-excel. Generated from the tables in
 * this folder, so they tell the same story as the CSVs.
 *
 * kep_logger.json: what Kepler's logger exported on 11 March after its outage: a header (logger,
 * module, firmware, export time) around a list of hourly records from 10:00 to 18:00, built from
 * `readings_week`. Edge cases:
 *  - Nested: each record keeps humidity and CO2 in an "air" object (json_normalize → air.co2_ppm).
 *  - The outage 13:00–15:00: no records, as in readings_week.
 *  - Only the 16:00 record has an "event" ("reboot"): a key missing elsewhere becomes NaN.
 *  - read_json on the whole file broadcasts the header to every record and leaves the records as
 *    dicts in one column.
 *
 * supply_sheet.xlsx: Mission Control's supply sheet, two sheets.
 *  - "Shipments": the `shipments` table plus the supply run of each shipment, under two title rows
 *    and an empty row (skiprows=3, or header=3). Dates are real Excel dates, `arrived` is empty for
 *    shipments still on their way, `perishable` holds booleans.
 *  - "Runs": the four supply runs (launch, arrival, cargo kg); `run` links the two sheets.
 */

import type { Cell } from '#lib/sql/types.ts';
import { readingsWeek } from './readingsWeek.ts';
import { selene } from './selene.ts';
import { xlsx, type XlsxCell, type XlsxSheet } from './xlsx.ts';
import type { Localized } from '#lib/i18n/langs.ts';

/** The logger export as a JSON document. */
function kepLoggerDoc() {
	const col = (name: string) => readingsWeek.columns.findIndex((c) => c.name === name);
	const [m, t, temp, hum, co2] = ['module_id', 'taken_at', 'temp_c', 'humidity_pct', 'co2_ppm'].map(
		col
	);
	const rows = readingsWeek.rows.filter(
		(r) =>
			r[m] === 'KEP' &&
			(r[t] as string) >= '2041-03-11 10:00:00' &&
			(r[t] as string) <= '2041-03-11 18:00:00'
	);
	const iso = (c: Cell) => (c as string).replace(' ', 'T');
	const records = rows.map((r) => ({
		taken_at: iso(r[t]),
		temp_c: r[temp],
		air: { humidity_pct: r[hum], co2_ppm: r[co2] },
		...(iso(r[t]).startsWith('2041-03-11T16:00') && { event: 'reboot' })
	}));
	return {
		logger: 'KEP-L1',
		module_id: 'KEP',
		firmware: '2.4.1',
		exported_at: '2041-03-11T18:05:00',
		readings: records
	};
}

export const kepLogger = kepLoggerDoc();

/** The supply runs: eta of a run = eta of its shipments. */
const RUNS: [string, string, string, number][] = [
	['R-14', '2041-02-06', '2041-02-10', 1180],
	['R-15', '2041-02-20', '2041-02-24', 960],
	['R-16', '2041-02-27', '2041-03-03', 1420],
	['R-17', '2041-03-13', '2041-03-17', 1050]
];

function supplySheetDef(): XlsxSheet[] {
	const ship = selene.find((s) => s.name === 'shipments')!;
	const names = ship.columns.map((c) => c.name);
	const at = (n: string) => names.indexOf(n);
	const date = (c: Cell): XlsxCell => (c === null ? null : { date: c as string });
	const runOf = (eta: Cell) => RUNS.find((r) => r[2] === eta)![0];
	const header = ['shipment_id', 'run', 'item', 'quantity', 'unit', 'perishable', 'eta', 'arrived'];
	const shipments: XlsxCell[][] = [
		['Selene Greenhouse – supplies from Earth'],
		['Mission Control, as of 2041-03-14'],
		[],
		header,
		...ship.rows.map((r) => [
			r[at('shipment_id')] as number,
			runOf(r[at('eta')]),
			r[at('item')] as string,
			r[at('quantity')] as number,
			r[at('unit')] as string,
			r[at('perishable')] as boolean,
			date(r[at('eta')]),
			date(r[at('arrived')])
		])
	];
	const runs: XlsxCell[][] = [
		['run', 'launched', 'eta', 'cargo_kg'],
		...RUNS.map(([run, launched, eta, kg]) => [run, { date: launched }, { date: eta }, kg])
	];
	return [
		{ name: 'Shipments', rows: shipments },
		{ name: 'Runs', rows: runs }
	];
}

/** The workbook's sheets, cell by cell (for the visual). */
export const supplySheet = supplySheetDef();

/** File name → content of the JSON and Excel files (text or bytes). */
export const otherFiles: Record<string, string | Uint8Array> = {
	'kep_logger.json': JSON.stringify(kepLogger, null, 2) + '\n',
	'supply_sheet.xlsx': xlsx(supplySheet)
};

/** What each file holds, for the dataset preview. */
export const otherFileInfo: Record<string, Localized> = {
	'kep_logger.json': {
		en: 'Kepler’s logger export of 11 March, 10:00 to 18:00: a header around nested hourly records.',
		de: 'Der Export des Loggers in Kepler vom 11. März, 10:00 bis 18:00: ein Kopf um verschachtelte stündliche Datensätze.'
	},
	'supply_sheet.xlsx': {
		en: 'Mission Control’s supply sheet: the shipments (under two title rows) and the supply runs.',
		de: 'Die Liefertabelle der Missionskontrolle: die Lieferungen (unter zwei Titelzeilen) und die Versorgungsflüge.'
	}
};
