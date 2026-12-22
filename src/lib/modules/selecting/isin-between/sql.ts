// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	mild: {
		pandas: String.raw`readings[readings["module_id"].isin(["TYC", "PLA"]) & readings["temp_c"].between(21.8, 22.2)]`,
		sql: "SELECT *\nFROM readings\nWHERE module_id IN ('TYC', 'PLA')\n  AND temp_c BETWEEN 21.8 AND 22.2;"
	}
} satisfies Record<string, SqlPair>;
