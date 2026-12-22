// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	points: {
		pandas: String.raw`harvests["grade"].map({"A": 3, "B": 2, "C": 1})`,
		sql: "SELECT CASE grade\n    WHEN 'A' THEN 3\n    WHEN 'B' THEN 2\n    WHEN 'C' THEN 1\n  END AS grade\nFROM harvests;"
	}
} satisfies Record<string, SqlPair>;
