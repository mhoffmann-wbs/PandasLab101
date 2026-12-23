// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	kg: {
		pandas: String.raw`harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")`,
		sql: `SELECT planting_id,
       SUM(CASE WHEN grade = 'A' THEN kg END) AS "A",
       SUM(CASE WHEN grade = 'B' THEN kg END) AS "B",
       SUM(CASE WHEN grade = 'C' THEN kg END) AS "C"
FROM harvests
GROUP BY planting_id
ORDER BY planting_id;`,
		index: true
	}
} satisfies Record<string, SqlPair>;
