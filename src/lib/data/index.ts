import { selene } from './selene.ts';
import { buildScript } from './render.ts';
import { csvFiles } from './csv.ts';
import { rawFileInfo, rawFiles } from './raw.ts';
import type { Dialect } from '#lib/sql/types.ts';

export { selene, rawFiles, rawFileInfo };
export type { TableDef, ColumnDef, ColType } from './types.ts';

/** SQL script that loads the full Selene database (for the pandas ↔ SQL toggle). */
export function datasetScript(dialect: Dialect): string {
	return buildScript(selene, dialect);
}

/**
 * `readings.csv` → CSV text, for every table plus the raw files: what `pd.read_csv` reads in the
 * panel and in tests.
 */
export function datasetCsv(): Record<string, string> {
	return { ...csvFiles(selene), ...rawFiles };
}
