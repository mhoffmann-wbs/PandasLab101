// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	grades: {
		pandas: String.raw`harvests["grade"].value_counts()`,
		sql: 'SELECT grade, COUNT(*) AS count\nFROM harvests\nWHERE grade IS NOT NULL\nGROUP BY grade\nORDER BY count DESC;',
		index: true
	}
} satisfies Record<string, SqlPair>;
