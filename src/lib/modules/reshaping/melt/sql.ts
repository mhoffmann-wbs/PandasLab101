// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export default {
	melt: {
		pandas: String.raw`rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")`,
		sql: days
			.map((d) => `SELECT crew_id, shift, '${d}' AS day, ${d} AS module_id FROM rota`)
			.join('\nUNION ALL\n')
			.concat(';')
	}
} satisfies Record<string, SqlPair>;
