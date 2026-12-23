// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	south: {
		pandas: String.raw`pd.concat([readings[readings["module_id"] == "ARI"], readings[readings["module_id"] == "KEP"]])`,
		sql: "SELECT * FROM readings WHERE module_id = 'ARI'\nUNION ALL\nSELECT * FROM readings WHERE module_id = 'KEP';"
	}
} satisfies Record<string, SqlPair>;
