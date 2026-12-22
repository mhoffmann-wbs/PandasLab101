import type { SqlSnippet } from './dialects/snippet.ts';

/**
 * One pandas ↔ SQL comparison in a module (`<slug>/sql.ts`, shown with `<SqlCompare>`).
 * `sql.test.ts` evaluates `pandas` in .venv (the tables as `pd.read_csv` reads them, plus `pd`)
 * and runs `sql` on PGlite and SQLite (and `mysqlEquivalent`); the results must match.
 */
export interface SqlPair {
	/** One pandas expression; its result (a DataFrame or Series) is what the SQL must return. */
	pandas: string;
	sql: SqlSnippet;
	/**
	 * Compare the pandas index too, as the first column(s) (`reset_index()`), e.g. when the index
	 * holds the groups of `value_counts`. By default the index is ignored: SQL has none.
	 */
	index?: boolean;
	/** Compare row order. Default: only when the SQL has a top-level ORDER BY. */
	ordered?: boolean;
}
