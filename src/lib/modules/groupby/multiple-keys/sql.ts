// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	grades: {
		pandas: String.raw`harvests.groupby(["planting_id", "grade"], as_index=False)["kg"].sum()`,
		sql: 'SELECT planting_id, grade, SUM(kg) AS kg\nFROM harvests\nWHERE grade IS NOT NULL\nGROUP BY planting_id, grade\nORDER BY planting_id, grade;'
	}
} satisfies Record<string, SqlPair>;
