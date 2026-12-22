// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	variety: {
		pandas: String.raw`pd.DataFrame({"lower": crops["variety"].str.lower(), "chars": crops["variety"].str.len()})`,
		sql: 'SELECT LOWER(variety) AS lower, LENGTH(variety) AS chars\nFROM crops;'
	}
} satisfies Record<string, SqlPair>;
