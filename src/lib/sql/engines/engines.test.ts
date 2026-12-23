import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compareResults } from '../compare.ts';
import { datasetScript, selene } from '#lib/data/index.ts';
import type { Engine, ExecOutcome, Runnable, StatementResult } from '../types.ts';
import { createNodeEngine } from './node.ts';

const engines = {} as Record<Runnable, Engine>;

beforeAll(async () => {
	for (const d of ['postgres', 'sqlite'] as const) {
		engines[d] = await createNodeEngine(d);
		await engines[d].reset(datasetScript(d));
	}
}, 30_000);

afterAll(async () => {
	for (const e of Object.values(engines)) await e.close();
});

function only(outcome: ExecOutcome): StatementResult {
	if (!outcome.ok) throw new Error(outcome.error);
	expect(outcome.results).toHaveLength(1);
	return outcome.results[0];
}

describe.each(['postgres', 'sqlite'] as const)('%s engine', (dialect) => {
	it('loads every table of the dataset with all rows', async () => {
		for (const t of selene) {
			const r = only(await engines[dialect].exec(`SELECT COUNT(*) AS n FROM ${t.name}`));
			expect(r.rows[0][0], t.name).toBe(t.rows.length);
			expect(r.columns[0]).toEqual({ name: 'n', kind: 'number' });
		}
	});

	it('reports one result per statement, with changed-row counts for DML', async () => {
		const out = await engines[dialect].exec(
			'CREATE TABLE tmp (x INTEGER); INSERT INTO tmp VALUES (1), (2), (3); UPDATE tmp SET x = x + 1 WHERE x > 1; SELECT x FROM tmp ORDER BY x; DROP TABLE tmp;'
		);
		if (!out.ok) throw new Error(out.error);
		expect(out.results.map((r) => r.command)).toEqual([
			'CREATE',
			'INSERT',
			'UPDATE',
			'SELECT',
			'DROP'
		]);
		expect(out.results.map((r) => r.rowsAffected)).toEqual([null, 3, 2, null, null]);
		expect(out.results[3].rows).toEqual([[1], [3], [4]]);
	});

	it('returns SQL errors instead of throwing, and keeps working afterwards', async () => {
		const bad = await engines[dialect].exec('SELECT nope FROM readings');
		expect(bad.ok).toBe(false);
		if (!bad.ok) expect(bad.error).toMatch(/nope/);
		expect(only(await engines[dialect].exec('SELECT 1 AS one')).rows).toEqual([[1]]);
	});

	it('keeps dates and timestamps as ISO strings', async () => {
		const r = only(
			await engines[dialect].exec(
				'SELECT m.opened, r.taken_at FROM modules m JOIN readings r ON r.module_id = m.module_id WHERE r.reading_id = 1'
			)
		);
		expect(r.rows[0]).toEqual(['2039-11-02', '2041-03-14 06:00:00']);
		expect(r.columns.map((c) => c.kind)).toEqual(['date', 'date']);
	});

	it('keeps the sensor dropouts as NULL', async () => {
		const r = only(
			await engines[dialect].exec(
				'SELECT COUNT(*) - COUNT(temp_c), COUNT(*) - COUNT(co2_ppm) FROM readings'
			)
		);
		expect(r.rows).toEqual([[1, 1]]);
	});

	it('enforces foreign keys', async () => {
		const out = await engines[dialect].exec(
			"INSERT INTO readings (reading_id, module_id, taken_at) VALUES (99, 'XXX', '2041-03-14 07:00:00')"
		);
		expect(out.ok).toBe(false);
	});

	it('reset restores the dataset after changes', async () => {
		const e = engines[dialect];
		await e.exec('DELETE FROM readings');
		expect(only(await e.exec('SELECT COUNT(*) FROM readings')).rows[0][0]).toBe(0);
		await e.reset(datasetScript(dialect));
		expect(only(await e.exec('SELECT COUNT(*) FROM readings')).rows[0][0]).toBe(30);
	});
});

describe('both engines', () => {
	it('hold identical data in every table', async () => {
		for (const t of selene) {
			const sql = `SELECT * FROM ${t.name}`;
			const pg = only(await engines.postgres.exec(sql));
			const lite = only(await engines.sqlite.exec(sql));
			expect(compareResults(pg, lite, { names: true }), t.name).toBeNull();
		}
	});

	it('agree on a join with grouping', async () => {
		const sql = `SELECT m.zone, COUNT(r.reading_id) AS n, ROUND(AVG(r.temp_c) * 10) / 10 AS avg_temp
			FROM modules m JOIN readings r ON r.module_id = m.module_id
			GROUP BY m.zone ORDER BY m.zone`;
		const pg = only(await engines.postgres.exec(sql));
		const lite = only(await engines.sqlite.exec(sql));
		expect(compareResults(pg, lite, { ordered: true })).toBeNull();
		expect(pg.rows.map((r) => r.slice(0, 2))).toEqual([
			['core', 6],
			['north', 12],
			['south', 12]
		]);
	});
});

describe('dialect notes hold in the real engines', () => {
	const first = async (d: Runnable, sql: string) => only(await engines[d].exec(sql)).rows;
	const both = ['postgres', 'sqlite'] as const;

	it('concat: || joins text in both', async () => {
		for (const d of both)
			expect(
				await first(d, "SELECT name || ' (' || zone || ')' FROM modules WHERE module_id = 'TYC'")
			).toEqual([['Tycho (north)']]);
	});

	it('nullOrder: PostgreSQL sorts NULL first with DESC, SQLite last', async () => {
		const sql = 'SELECT co2_ppm FROM readings ORDER BY co2_ppm DESC';
		expect((await first('postgres', sql))[0][0]).toBeNull();
		expect((await first('sqlite', sql)).at(-1)![0]).toBeNull();
	});

	it('concatNull: || gives NULL, CONCAT skips NULL in both', async () => {
		for (const d of both)
			expect(await first(d, "SELECT 'Paris' || NULL, CONCAT('Paris', NULL)")).toEqual([
				[null, 'Paris']
			]);
	});

	it('like: case-sensitive in PostgreSQL (ILIKE is not), ASCII-only case-insensitive in SQLite', async () => {
		expect(
			await first('postgres', "SELECT 'Micro Tom' LIKE '%tom%', 'Micro Tom' ILIKE '%tom%'")
		).toEqual([[false, true]]);
		expect(await first('sqlite', "SELECT 'Micro Tom' LIKE '%tom%', 'Ä' LIKE 'ä'")).toEqual([
			[1, 0]
		]);
	});

	it('roundFloat: exact in PostgreSQL, binary in SQLite', async () => {
		expect(await first('postgres', 'SELECT ROUND(22.50 * 1.19, 2)')).toEqual([['26.78']]);
		expect(await first('sqlite', 'SELECT ROUND(22.50 * 1.19, 2)')).toEqual([[26.77]]);
	});

	it('bareColumns: PostgreSQL refuses, SQLite accepts', async () => {
		const bare = 'SELECT zone, name FROM modules GROUP BY zone';
		expect((await engines.postgres.exec(bare)).ok).toBe(false);
		expect((await engines.sqlite.exec(bare)).ok).toBe(true);
	});

	it('integerDivision: 7 / 2 is 3 in both', async () => {
		for (const d of both) expect(await first(d, 'SELECT 7 / 2')).toEqual([[3]]);
	});

	it('booleans: SQLite stores TRUE as 1', async () => {
		expect(await first('postgres', 'SELECT TRUE')).toEqual([[true]]);
		expect(await first('sqlite', 'SELECT TRUE')).toEqual([[1]]);
	});

	it('extractYear: each dialect form gives the same years', async () => {
		const pg = await first('postgres', 'SELECT EXTRACT(YEAR FROM opened) FROM modules');
		const lite = await first(
			'sqlite',
			"SELECT CAST(strftime('%Y', opened) AS INTEGER) FROM modules"
		);
		expect(pg.map((r) => Number(r[0]))).toEqual([2039, 2039, 2040, 2040, 2040]);
		expect(lite).toEqual(pg.map((r) => [Number(r[0])]));
	});

	it('stringAgg and fullJoin work as written', async () => {
		expect((await engines.postgres.exec("SELECT STRING_AGG(name, ', ') FROM modules")).ok).toBe(
			true
		);
		expect((await engines.sqlite.exec("SELECT GROUP_CONCAT(name, ', ') FROM modules")).ok).toBe(
			true
		);
		const full =
			'SELECT m.name, r.reading_id FROM modules m FULL OUTER JOIN readings r ON r.module_id = m.module_id';
		for (const d of both) expect((await engines[d].exec(full)).ok).toBe(true);
	});
});
