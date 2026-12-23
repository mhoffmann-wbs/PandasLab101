// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	bands: {
		pandas: String.raw`readings.assign(band=pd.cut(readings["temp_c"], bins=[15, 20, 25, 35], labels=["cool", "ideal", "hot"]))[["reading_id", "temp_c", "band"]]`,
		sql: "SELECT reading_id, temp_c,\n       CASE WHEN temp_c > 15 AND temp_c <= 20 THEN 'cool'\n            WHEN temp_c > 20 AND temp_c <= 25 THEN 'ideal'\n            WHEN temp_c > 25 AND temp_c <= 35 THEN 'hot'\n       END AS band\nFROM readings;"
	}
} satisfies Record<string, SqlPair>;
