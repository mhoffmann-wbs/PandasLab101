import { describe, expect, it } from 'vitest';
import { sqlRows } from '#lib/sql/engines/node.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('selecting/combining-masks', () => {
	const out = runSnippet(examples.combine);
	const run = (extra: string) =>
		runSnippet(`${examples.combine}\nprint("---")\n${extra}`).split('---\n')[1];
	const err = (expr: string) =>
		run(`try:\n    ${expr}\nexcept Exception as e:\n    print(type(e).__name__, e)`).trim();

	it('prints the 8 rows that are warm and dry (labels 3 to 6 and 8 to 11)', () => {
		const rows = out.split('\n\n')[0].trim().split('\n').slice(1);
		expect(rows.map((r) => r.trim().split(/\s+/)[0])).toEqual([
			'3',
			'4',
			'5',
			'6',
			'8',
			'9',
			'10',
			'11'
		]);
	});

	it('29 rows are warm or dry; ~warm keeps 15', () => {
		expect(out.trim().split('\n').at(-1)).toBe('29 15');
	});

	it('row 7 (reading 8, COP 06:10) is warm but has humidity 71.4', () => {
		expect(
			run(
				'print(readings.loc[7, "reading_id"], readings.loc[7, "module_id"], readings.loc[7, "taken_at"], warm[7], readings.loc[7, "humidity_pct"])'
			).trim()
		).toBe('8 COP 2041-03-14 06:10:00 True 71.4');
	});

	it('~warm keeps the NaN row (26), <= 22 gives 14 rows without it', () => {
		expect(
			run(
				'print(26 in readings[~warm].index, len(readings[readings["temp_c"] <= 22]), 26 in readings[readings["temp_c"] <= 22].index)'
			).trim()
		).toBe('True 14 False');
	});

	it('the bracketed version equals the variable version', () => {
		expect(
			run(
				'print(readings[(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)].equals(readings[warm & dry]))'
			).trim()
		).toBe('True');
	});

	it('without brackets: TypeError; and / or / not: ValueError about the truth value', () => {
		expect(err('readings["temp_c"] > 22 & readings["humidity_pct"] < 70')).toMatch(
			/^TypeError .*float64/
		);
		for (const e of [
			'readings["temp_c"] > 22 and readings["humidity_pct"] < 70',
			'readings["temp_c"] > 22 or readings["humidity_pct"] < 70',
			'not readings["temp_c"] > 22'
		])
			expect(err(e)).toMatch(/^ValueError The truth value of a Series is ambiguous/);
	});

	it('TryThis: a third condition leaves rows 6, 9, 10 (labels), the sum is 8', () => {
		expect(
			run('print(readings[warm & dry & (readings["co2_ppm"] > 900)].index.tolist())').trim()
		).toBe('[6, 9, 10]');
		expect(run('print((warm & dry).sum())').trim()).toBe('8');
	});

	it('glitch: one ARI row (label 23, 31.8) after five readings of 25.6 to 26.8', () => {
		const g = runSnippet(examples.glitch).split('\n\n');
		const rows = g[0].trim().split('\n').slice(1);
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatch(/^23\s+24\s+ARI\s+2041-03-14 06:50:00\s+31\.8/);
		const gl = (extra: string) =>
			runSnippet(`${examples.glitch}\nprint("---")\n${extra}`).split('---\n')[1].trim();
		expect(gl('print(readings[readings["module_id"] == "ARI"]["temp_c"].head(5).tolist())')).toBe(
			'[25.6, 26.3, 26.7, 26.4, 26.8]'
		);
	});

	it('glitch: ^ 21, & 8, | 29; the unbracketed trap keeps all 30 rows without an error', () => {
		expect(runSnippet(examples.glitch).trim().split('\n').slice(-2)).toEqual(['21 8 29', '30']);
	});

	it('TryThis: ari | spike is 6 rows, & is 1; warm != dry is the same mask as warm ^ dry', () => {
		const gl = (extra: string) =>
			runSnippet(`${examples.glitch}\nprint("---")\n${extra}`).split('---\n')[1].trim();
		expect(gl('print(len(readings[ari | spike]), len(readings[ari & spike]))')).toBe('6 1');
		expect(gl('print((warm != dry).equals(warm ^ dry))')).toBe('True');
	});

	it('TryThis: COP or ARI is 12 rows', () => {
		expect(
			run(
				'print(len(readings[(readings["module_id"] == "COP") | (readings["module_id"] == "ARI")]))'
			).trim()
		).toBe('12');
	});
});

describe('selecting/combining-masks: SQL', () => {
	it.each(['postgres', 'sqlite'] as const)(
		'%s: the SQL comparison: NOT alone drops Plato’s NULL row (14 rows instead of 15)',
		async (d) => {
			expect(await sqlRows(d, 'SELECT COUNT(*) FROM readings WHERE NOT (temp_c > 22)')).toEqual([
				[14]
			]);
		}
	);
});
