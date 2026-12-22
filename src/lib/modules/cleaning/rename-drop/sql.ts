// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	tidy: {
		pandas: String.raw`harvests.rename(columns={"harvested": "harvest_date"}).drop(columns=["grade"])`,
		sql: 'SELECT harvest_id, planting_id, harvested AS harvest_date, kg\nFROM harvests;'
	}
} satisfies Record<string, SqlPair>;
