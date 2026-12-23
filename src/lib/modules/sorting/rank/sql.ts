// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	place: {
		pandas: String.raw`harvests.assign(place=harvests["kg"].rank(method="min", ascending=False))[["harvest_id", "kg", "place"]]`,
		sql: 'SELECT harvest_id, kg, RANK() OVER (ORDER BY kg DESC) AS place\nFROM harvests;'
	},
	dense: {
		pandas: String.raw`harvests.assign(place=harvests["kg"].rank(method="dense", ascending=False))[["harvest_id", "kg", "place"]]`,
		sql: 'SELECT harvest_id, kg, DENSE_RANK() OVER (ORDER BY kg DESC) AS place\nFROM harvests;'
	}
} satisfies Record<string, SqlPair>;
