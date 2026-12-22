// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	fahrenheit: {
		pandas: String.raw`readings["temp_c"] * 1.8 + 32`,
		sql: {
			sql: 'SELECT temp_c * 1.8 + 32 AS temp_c\nFROM readings;',
			features: ['integerDivision']
		}
	}
} satisfies Record<string, SqlPair>;
