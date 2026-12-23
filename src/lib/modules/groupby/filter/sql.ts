// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	big: {
		pandas: String.raw`harvests.groupby("planting_id").filter(lambda g: g["kg"].sum() > 15)`,
		sql: 'SELECT *\nFROM harvests\nWHERE planting_id IN (\n  SELECT planting_id\n  FROM harvests\n  GROUP BY planting_id\n  HAVING SUM(kg) > 15\n)\nORDER BY harvest_id;'
	}
} satisfies Record<string, SqlPair>;
