// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	report: {
		pandas: String.raw`readings.groupby("module_id").agg(mean_temp=("temp_c", "mean"), max_temp=("temp_c", "max"), readings=("temp_c", "count"))`,
		sql: 'SELECT module_id, AVG(temp_c) AS mean_temp, MAX(temp_c) AS max_temp, COUNT(temp_c) AS readings\nFROM readings\nGROUP BY module_id\nORDER BY module_id;',
		index: true
	}
} satisfies Record<string, SqlPair>;
