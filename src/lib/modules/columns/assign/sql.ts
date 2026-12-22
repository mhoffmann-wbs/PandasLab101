// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	span: {
		pandas: String.raw`crops.assign(span_c=crops["temp_max_c"] - crops["temp_min_c"])`,
		sql: 'SELECT *, temp_max_c - temp_min_c AS span_c\nFROM crops;'
	}
} satisfies Record<string, SqlPair>;
