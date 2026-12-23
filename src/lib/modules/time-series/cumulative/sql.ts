// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	total: {
		pandas: String.raw`harvests.assign(total_kg=harvests["kg"].cumsum())[["harvest_id", "kg", "total_kg"]]`,
		sql: 'SELECT harvest_id, kg,\n       SUM(kg) OVER (ORDER BY harvest_id) AS total_kg\nFROM harvests\nORDER BY harvest_id;'
	}
} satisfies Record<string, SqlPair>;
