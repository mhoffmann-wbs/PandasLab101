// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	// Not shown: proves the text's claim that dropna(subset=…) is WHERE … IS NOT NULL.
	drop: {
		pandas: String.raw`readings.dropna(subset=["temp_c"])`,
		sql: 'SELECT *\nFROM readings\nWHERE temp_c IS NOT NULL;'
	},
	fill: {
		pandas: String.raw`readings.fillna({"temp_c": 20.0})`,
		sql: 'SELECT reading_id, module_id, taken_at, COALESCE(temp_c, 20.0) AS temp_c,\n  humidity_pct, co2_ppm\nFROM readings;'
	}
} satisfies Record<string, SqlPair>;
