// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	variety: {
		pandas: String.raw`pd.DataFrame({"lower": crops["variety"].str.lower(), "chars": crops["variety"].str.len()})`,
		sql: 'SELECT LOWER(variety) AS lower, LENGTH(variety) AS chars\nFROM crops;'
	},
	contains: {
		pandas: String.raw`crops[crops["variety"].str.contains("tom", case=False)]`,
		sql: {
			sql: "SELECT *\nFROM crops\nWHERE variety LIKE '%tom%';",
			postgres: "SELECT *\nFROM crops\nWHERE variety ILIKE '%tom%';",
			features: ['like']
		}
	}
} satisfies Record<string, SqlPair>;
