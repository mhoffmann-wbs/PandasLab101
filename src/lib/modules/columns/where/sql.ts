// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	clean: {
		pandas: String.raw`readings["temp_c"].mask(readings["temp_c"] > 30)`,
		sql: 'SELECT CASE WHEN temp_c > 30 THEN NULL ELSE temp_c END AS temp_c\nFROM readings;'
	},
	label: {
		pandas: String.raw`readings.assign(status=np.where(readings["temp_c"] > 25, "warm", "ok"))[["reading_id", "temp_c", "status"]]`,
		sql: "SELECT reading_id, temp_c,\n       CASE WHEN temp_c > 25 THEN 'warm' ELSE 'ok' END AS status\nFROM readings;"
	}
} satisfies Record<string, SqlPair>;
