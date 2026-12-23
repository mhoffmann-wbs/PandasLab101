import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import { sqlRows } from '#lib/sql/engines/node.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/resample', () => {
	const out = runSnippet(examples.daily);
	const run = (extra: string) =>
		runSnippet(`${examples.daily}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('165 KEP rows become 7 daily bins labelled by midnight', () => {
		expect(out.split('\n')[0]).toBe('165 7');
		expect(out).toMatch(/^2041-03-08\s+19\.53$/m);
		expect(run('print(daily.index[0], daily.index[-1])')).toBe(
			'2041-03-08 00:00:00 2041-03-14 00:00:00'
		);
	});

	it('daily means range from 19.50 to 19.60', () => {
		expect(run('print(round(daily.min(), 2), round(daily.max(), 2))')).toBe('19.5 19.6');
	});

	it('2041-03-11 has 21 readings, every other day 24', () => {
		expect(run('print(kep.resample("D").size().tolist())')).toBe('[24, 24, 24, 21, 24, 24, 24]');
		expect(out).toMatch(/^2041-03-11\s+18\.7\s+20\.1\s+21$/m);
	});

	it('the hourly gap: count 0, mean NaN, sum 0.0 for 13:00-15:00', () => {
		for (const h of ['13', '14', '15'])
			expect(out).toMatch(new RegExp(`^2041-03-11 ${h}:00:00\\s+0\\s+NaN\\s+0\\.0$`, 'm'));
		expect(out).toMatch(/^2041-03-11 12:00:00\s+1\s+20\.0\s+20\.0$/m);
	});

	it('hourly resample: 168 bins for 165 rows, 3 empty; groupby on the hour has 165 groups', () => {
		expect(run('c = kep.resample("h")["temp_c"].count(); print(len(c), (c == 0).sum())')).toBe(
			'168 3'
		);
		expect(run('print(kep.groupby(kep.index.floor("h"))["temp_c"].count().shape[0])')).toBe('165');
	});

	it('6h bins start at 00, 06, 12, 18; 28 bins for the week', () => {
		const six = 'six = kep.resample("6h")["temp_c"].mean()';
		expect(run(`${six}; print(six.index[:4].strftime("%H:%M").tolist(), len(six))`)).toBe(
			"['00:00', '06:00', '12:00', '18:00'] 28"
		);
	});

	it('TryThis: max per day is 20.1 on every day', () => {
		expect(run('print(kep.resample("D")["temp_c"].max().unique().tolist())')).toBe('[20.1]');
		expect(run('print(kep.resample("6h")["temp_c"].max().shape[0])')).toBe('28');
	});

	it('on="taken_at" gives the identical result as the index', () => {
		expect(
			run('print(kep.reset_index().resample("D", on="taken_at")["temp_c"].mean().equals(daily))')
		).toBe('True');
	});

	it('resample("h") over 10:00-18:00 of the gap day gives 9 bins', () => {
		expect(run('print(len(gap.count()))')).toBe('9');
	});

	it('"H" raises ValueError and suggests "h"', () => {
		expect(
			run(
				'try:\n    kep.resample("H")\nexcept ValueError as e:\n    print(type(e).__name__, "Did you mean h?" in str(e))'
			)
		).toBe('ValueError True');
	});

	describe('pd.Grouper', () => {
		const g = runSnippet(examples.grouper);
		const gr = (extra: string) =>
			runSnippet(`${examples.grouper}\nprint("---")\n${extra}`).split('---\n')[1].trim();

		it('35 rows (5 modules x 7 days) with a module_id/taken_at index', () => {
			expect(g).toMatch(/^module_id\s+taken_at\s*$/m);
			expect(g.split('\n\n')[0].trim().split('\n').at(-1)).toBe('35');
			expect(gr('print(daily_max.index.names)')).toBe("['module_id', 'taken_at']");
		});

		it('KEP is 20.1 every day; ARI 2041-03-12 is 33.1, the maximum', () => {
			expect(gr('print(daily_max.loc["KEP"].unique().tolist())')).toBe('[20.1]');
			expect(gr('print(daily_max.idxmax(), daily_max.max())')).toBe(
				"('ARI', Timestamp('2041-03-12 00:00:00')) 33.1"
			);
			expect(g).toMatch(/^2041-03-12\s+33\.1\s+24\.9\s+20\.1/m);
		});

		it('Grouper first flips the index levels', () => {
			expect(
				gr(
					'print(readings.groupby([pd.Grouper(key="taken_at", freq="D"), "module_id"])["temp_c"].max().index.names)'
				)
			).toBe("['taken_at', 'module_id']");
		});

		it('a single module equals resample("D")', () => {
			expect(
				gr(
					'k = readings.query("module_id == \'KEP\'").set_index("taken_at").resample("D")["temp_c"].max(); print(daily_max.loc["KEP"].equals(k))'
				)
			).toBe('True');
		});

		it('hourly: 165 groups for KEP (no empty bins) versus 168 with resample', () => {
			expect(g.trim().split('\n').at(-1)).toBe('165');
			expect(
				gr(
					'print(readings.query("module_id == \'KEP\'").set_index("taken_at").resample("h")["temp_c"].count().shape[0])'
				)
			).toBe('168');
		});
	});
});

describe('time-series/resample: SQL', () => {
	const hour = {
		postgres: "date_trunc('hour', taken_at)",
		sqlite: "strftime('%Y-%m-%d %H:00:00', taken_at)"
	};
	it.each(['postgres', 'sqlite'] as const)(
		'%s: GROUP BY hour over 10:00-18:00 of the gap day gives 6 rows, no empty hours',
		async (d) => {
			const rows = await sqlRows(
				d,
				`SELECT ${hour[d]} AS h, COUNT(*) FROM readings_week WHERE module_id = 'KEP' AND taken_at BETWEEN '2041-03-11 10:00:00' AND '2041-03-11 18:00:00' GROUP BY 1 ORDER BY 1`
			);
			expect(rows.map((r) => String(r[0]).slice(11, 13))).toEqual([
				'10',
				'11',
				'12',
				'16',
				'17',
				'18'
			]);
		}
	);
});
