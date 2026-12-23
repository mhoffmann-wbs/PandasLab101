// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	wide: {
		pandas: String.raw`readings.pivot(index="taken_at", columns="module_id", values="temp_c")`,
		sql: `SELECT taken_at,
       MAX(CASE WHEN module_id = 'ARI' THEN temp_c END) AS "ARI",
       MAX(CASE WHEN module_id = 'COP' THEN temp_c END) AS "COP",
       MAX(CASE WHEN module_id = 'KEP' THEN temp_c END) AS "KEP",
       MAX(CASE WHEN module_id = 'PLA' THEN temp_c END) AS "PLA",
       MAX(CASE WHEN module_id = 'TYC' THEN temp_c END) AS "TYC"
FROM readings
GROUP BY taken_at
ORDER BY taken_at;`,
		index: true
	}
} satisfies Record<string, SqlPair>;
