import type { Localized } from '#lib/i18n/langs.ts';
import type { Cell } from '#lib/sql/types.ts';

/**
 * Abstract column types. `render.ts` maps them to each SQL dialect, `csv.ts` writes them for pandas.
 * `decimal` is exact in SQL (NUMERIC(10, 2)) and float64 in pandas; `float` is a binary float everywhere.
 * `date`/`timestamp` values are ISO strings ('2041-03-14', '2041-03-14 06:00:00').
 */
export type ColType = 'int' | 'float' | 'decimal' | 'text' | 'bool' | 'date' | 'timestamp';

export interface ColumnDef {
	name: string;
	type: ColType;
	notNull?: boolean;
	unique?: boolean;
	/** Foreign key as 'table.column'. */
	references?: string;
}

export interface TableDef {
	name: string;
	description: Localized;
	/** Primary key column(s). */
	primaryKey: string[];
	columns: ColumnDef[];
	rows: Cell[][];
}
