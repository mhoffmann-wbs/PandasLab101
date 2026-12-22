// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	byGrade: {
		pandas: String.raw`harvests.sort_values(["grade", "kg"], ascending=[True, False])`,
		sql: {
			sql: 'SELECT *\nFROM harvests\nORDER BY grade NULLS LAST, kg DESC;',
			mysql: 'SELECT *\nFROM harvests\nORDER BY grade IS NULL, grade, kg DESC;',
			features: ['nullOrder']
		}
	}
} satisfies Record<string, SqlPair>;
