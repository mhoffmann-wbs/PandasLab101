// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	lookup: {
		pandas: String.raw`plantings.join(modules.set_index("module_id"), on="module_id")`,
		sql: 'SELECT p.*, m.name, m.zone, m.light, m.area_m2, m.opened\nFROM plantings p\nLEFT JOIN modules m ON m.module_id = p.module_id\nORDER BY p.planting_id;'
	}
} satisfies Record<string, SqlPair>;
