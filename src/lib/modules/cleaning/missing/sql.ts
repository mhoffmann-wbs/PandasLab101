// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	gaps: {
		pandas: String.raw`readings[readings["temp_c"].isna() | readings["co2_ppm"].isna()]`,
		sql: 'SELECT *\nFROM readings\nWHERE temp_c IS NULL OR co2_ppm IS NULL;'
	}
} satisfies Record<string, SqlPair>;
