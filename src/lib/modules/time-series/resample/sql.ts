// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	daily: {
		pandas: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"]).query("module_id == 'KEP'").resample("D", on="taken_at")["temp_c"].mean()`,
		index: true,
		sql: {
			sql: "SELECT date_trunc('day', taken_at) AS taken_at, AVG(temp_c) AS temp_c\nFROM readings_week\nWHERE module_id = 'KEP'\nGROUP BY 1\nORDER BY 1;",
			sqlite:
				"SELECT datetime(taken_at, 'start of day') AS taken_at, AVG(temp_c) AS temp_c\nFROM readings_week\nWHERE module_id = 'KEP'\nGROUP BY 1\nORDER BY 1;",
			mysql:
				"SELECT TIMESTAMP(DATE(taken_at)) AS taken_at, AVG(temp_c) AS temp_c\nFROM readings_week\nWHERE module_id = 'KEP'\nGROUP BY 1\nORDER BY 1;"
		}
	}
} satisfies Record<string, SqlPair>;
