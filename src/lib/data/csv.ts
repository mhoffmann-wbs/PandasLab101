// The dataset as CSV files, the way pandas meets it: `pd.read_csv('readings.csv')`.
// The Pyodide worker writes these into its file system; tests write them into a temp dir for .venv.

import type { Cell } from '#lib/sql/types.ts';
import type { ColType, TableDef } from './types.ts';

function field(value: Cell, type: ColType): string {
	if (value === null) return ''; // read_csv turns an empty field into NaN
	if (typeof value === 'boolean') return value ? 'True' : 'False';
	// Whole floats keep their ".0" (as to_csv writes them), so a float column reads as float64.
	if (
		typeof value === 'number' &&
		(type === 'float' || type === 'decimal') &&
		Number.isInteger(value)
	)
		return value.toFixed(1);
	const text = String(value);
	return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** One table as CSV text (header row, '\n' line ends, trailing newline). */
export function toCsv(table: TableDef): string {
	const lines = [table.columns.map((c) => c.name).join(',')];
	for (const row of table.rows)
		lines.push(row.map((v, i) => field(v, table.columns[i].type)).join(','));
	return lines.join('\n') + '\n';
}

/** File name → CSV text for every table. */
export function csvFiles(tables: TableDef[]): Record<string, string> {
	return Object.fromEntries(tables.map((t) => [`${t.name}.csv`, toCsv(t)]));
}
