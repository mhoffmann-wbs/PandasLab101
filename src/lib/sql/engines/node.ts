// Engines for Vitest (Node): sql.js finds its wasm next to the package there.
import initSqlJs from 'sql.js';
import { datasetScript } from '#lib/data/index.ts';
import type { Cell, Engine, Runnable } from '../types.ts';
import { createPgliteEngine } from './pglite.ts';
import { createSqliteEngine } from './sqlite.ts';

export function createNodeEngine(dialect: Runnable): Promise<Engine> {
	return dialect === 'postgres' ? createPgliteEngine() : createSqliteEngine(() => initSqlJs());
}

/**
 * Rows of one SELECT on a fresh engine with the Selene data, for module tests that pin a claim
 * about SQL (`it.each(['postgres', 'sqlite'] as const)`). Throws on SQL errors.
 */
export async function sqlRows(dialect: Runnable, sql: string): Promise<Cell[][]> {
	const engine = await createNodeEngine(dialect);
	try {
		await engine.reset(datasetScript(dialect));
		const out = await engine.exec(sql);
		if (!out.ok) throw new Error(out.error);
		return out.results[0].rows;
	} finally {
		await engine.close();
	}
}
