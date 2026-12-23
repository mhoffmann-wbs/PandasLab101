// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	first: {
		pandas: String.raw`readings.head(3)`,
		sql: 'SELECT *\nFROM readings\nORDER BY reading_id\nLIMIT 3;'
	},
	stats: {
		pandas: String.raw`harvests["kg"].agg(["count", "mean", "min", "max"]).round(2).to_frame().T`,
		sql: 'SELECT COUNT(kg) AS count, ROUND(AVG(kg), 2) AS mean, MIN(kg) AS min, MAX(kg) AS max\nFROM harvests;'
	}
} satisfies Record<string, SqlPair>;
