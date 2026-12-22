// The Selene tables as `pd.read_csv` returns them: a RangeIndex, and the dtypes pandas infers from
// the CSV text (pinned in data.test.ts): int columns with a gap become float64, dates stay str.

import type { ColType, TableDef } from '#lib/data/types.ts';
import type { Dtype, Frame } from './types.ts';

function dtypeOf(type: ColType, hasNull: boolean): Dtype {
	switch (type) {
		case 'int':
			return hasNull ? 'float64' : 'int64';
		case 'float':
		case 'decimal':
			return 'float64';
		case 'bool':
			// read_csv: True/False with a gap would be object; the dataset has no such column.
			return hasNull ? 'object' : 'bool';
		default:
			return 'str';
	}
}

export function frameFromTable(table: TableDef): Frame {
	const n = table.rows.length;
	return {
		kind: 'frame',
		index: Array.from({ length: n }, (_, i) => i),
		ids: Array.from({ length: n }, (_, i) => i),
		columns: table.columns.map((c, j) => {
			const values = table.rows.map((r) => r[j]);
			return { name: c.name, dtype: dtypeOf(c.type, values.includes(null)), values };
		})
	};
}

/** The strings read_csv reads as NaN by default (besides an empty field). */
const NA_STRINGS = new Set(
	'#N/A,#N/A N/A,#NA,-1.#IND,-1.#QNAN,-NaN,-nan,1.#IND,1.#QNAN,<NA>,N/A,NA,NULL,NaN,None,n/a,nan,null'.split(
		','
	)
);

/** Splits CSV text into records (double quotes, commas inside quotes, "" as a quote). */
function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === '"' && text[i + 1] === '"') {
				field += '"';
				i++;
			} else if (c === '"') quoted = false;
			else field += c;
		} else if (c === '"') quoted = true;
		else if (c === ',') {
			row.push(field);
			field = '';
		} else if (c === '\n') {
			row.push(field);
			rows.push(row);
			row = [];
			field = '';
		} else field += c;
	}
	if (field || row.length) rows.push([...row, field]);
	return rows;
}

/**
 * A raw CSV file (lib/data/raw.ts) as `pd.read_csv` returns it. The raw files are text through and
 * through (pinned in data.test.ts), so every column is str; NaN where read_csv sees a missing value.
 */
export function frameFromCsv(text: string): Frame {
	const [header, ...records] = parseCsv(text);
	const n = records.length;
	return {
		kind: 'frame',
		index: Array.from({ length: n }, (_, i) => i),
		ids: Array.from({ length: n }, (_, i) => i),
		columns: header.map((name, j) => ({
			name,
			dtype: 'str',
			values: records.map((r) => (NA_STRINGS.has(r[j]) || r[j] === '' ? null : r[j]))
		}))
	};
}
