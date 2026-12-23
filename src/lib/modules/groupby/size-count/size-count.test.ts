import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import { sqlRows } from '#lib/sql/engines/node.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('groupby/size-count', () => {
	const out = runSnippet(examples.sensors);
	const run = (extra: string) =>
		runSnippet(`${examples.sensors}\nprint("---")\n${extra}`).split('---\n')[1];

	it('size() is 6 for every module: a Series indexed by module_id without a name', () => {
		expect(out).toContain(
			[
				'module_id',
				'ARI    6',
				'COP    6',
				'KEP    6',
				'PLA    6',
				'TYC    6',
				'dtype: int64'
			].join('\n')
		);
		expect(run('print(by_module.size().name)').trim()).toBe('None');
	});

	it('count() is a DataFrame with the five non-key columns; PLA has 5 temp_c and humidity_pct, KEP 5 co2_ppm', () => {
		expect(
			run('print(type(by_module.count()).__name__, list(by_module.count().columns))').trim()
		).toBe("DataFrame ['reading_id', 'taken_at', 'temp_c', 'humidity_pct', 'co2_ppm']");
		expect(run('print(by_module.count().to_dict("index"))').trim()).toBe(
			"{'ARI': {'reading_id': 6, 'taken_at': 6, 'temp_c': 6, 'humidity_pct': 6, 'co2_ppm': 6}, " +
				"'COP': {'reading_id': 6, 'taken_at': 6, 'temp_c': 6, 'humidity_pct': 6, 'co2_ppm': 6}, " +
				"'KEP': {'reading_id': 6, 'taken_at': 6, 'temp_c': 6, 'humidity_pct': 6, 'co2_ppm': 5}, " +
				"'PLA': {'reading_id': 6, 'taken_at': 6, 'temp_c': 5, 'humidity_pct': 5, 'co2_ppm': 6}, " +
				"'TYC': {'reading_id': 6, 'taken_at': 6, 'temp_c': 6, 'humidity_pct': 6, 'co2_ppm': 6}}"
		);
	});

	it('TryThis: the co2_ppm count is a Series named co2_ppm; KEP has 5', () => {
		expect(run('c = by_module["co2_ppm"].count()\nprint(c.name, c.to_dict())').trim()).toBe(
			"co2_ppm {'ARI': 6, 'COP': 6, 'KEP': 5, 'PLA': 6, 'TYC': 6}"
		);
	});

	it('TryThis: as_index=False gives a DataFrame with a size column', () => {
		expect(
			run(
				'r = readings.groupby("module_id", as_index=False).size()\nprint(type(r).__name__, list(r.columns), r["size"].tolist())'
			).trim()
		).toBe("DataFrame ['module_id', 'size'] [6, 6, 6, 6, 6]");
	});

	it('TryThis: harvests by grade: 7/5/2; dropna=False adds a NaN group of 1 row', () => {
		const h = 'harvests = pd.read_csv("harvests.csv")\n';
		expect(run(`${h}print(harvests.groupby("grade").size().to_dict())`).trim()).toBe(
			"{'A': 7, 'B': 5, 'C': 2}"
		);
		expect(
			run(
				`${h}s = harvests.groupby("grade", dropna=False).size()\nprint(len(s), s.iloc[-1])`
			).trim()
		).toBe('4 1');
		expect(run(`${h}print(harvests.loc[13, "harvest_id"], harvests.loc[13, "grade"])`).trim()).toBe(
			'14 nan'
		);
	});
});

describe('groupby/size-count: SQL', () => {
	it.each(['postgres', 'sqlite'] as const)(
		'%s: COUNT(*) is 6 per module, COUNT(temp_c) skips NULL (PLA 5)',
		async (d) => {
			expect(
				await sqlRows(
					d,
					'SELECT module_id, COUNT(*) FROM readings GROUP BY module_id ORDER BY module_id'
				)
			).toEqual([
				['ARI', 6],
				['COP', 6],
				['KEP', 6],
				['PLA', 6],
				['TYC', 6]
			]);
			expect(
				await sqlRows(
					d,
					'SELECT module_id, COUNT(temp_c) FROM readings GROUP BY module_id ORDER BY module_id'
				)
			).toEqual([
				['ARI', 6],
				['COP', 6],
				['KEP', 6],
				['PLA', 5],
				['TYC', 6]
			]);
		}
	);
});
