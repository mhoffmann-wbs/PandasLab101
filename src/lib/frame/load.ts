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
