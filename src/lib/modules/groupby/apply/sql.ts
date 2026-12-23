// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	spread: {
		pandas: String.raw`harvests.groupby("grade")["kg"].agg(lambda s: s.max() - s.min())`,
		sql: 'SELECT grade, MAX(kg) - MIN(kg) AS kg\nFROM harvests\nWHERE grade IS NOT NULL\nGROUP BY grade\nORDER BY grade;',
		index: true
	},
	top: {
		pandas: String.raw`harvests.groupby("grade").apply(lambda g: g.nlargest(2, "kg")).reset_index(level=0)`,
		sql: 'SELECT grade, harvest_id, planting_id, harvested, kg\nFROM (\n  SELECT *,\n    ROW_NUMBER() OVER (PARTITION BY grade ORDER BY kg DESC) AS rn\n  FROM harvests\n  WHERE grade IS NOT NULL\n) AS ranked\nWHERE rn <= 2\nORDER BY grade, kg DESC;'
	}
} satisfies Record<string, SqlPair>;
