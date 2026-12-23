import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('frames/dataframe', () => {
	const out = runSnippet(examples.modules);
	const run = (extra: string) =>
		runSnippet(`${examples.modules}\nprint("---")\n${extra}`).split('---\n')[1];

	it('the table has five modules and six columns', () => {
		expect(out).toContain('0       TYC        Tycho  north         LED     42.5  2039-11-02');
		expect(out).toContain('4       PLA        Plato   core  light pipe     18.0  2040-12-09');
		expect(out).toContain('(5, 6)');
	});

	it('dtypes: area_m2 is float64, the other five columns are str', () => {
		const dtypes = out.split('dtype: object')[0].split('\n').slice(-7, -1);
		expect(dtypes.map((l) => l.trim().split(/\s+/))).toEqual([
			['module_id', 'str'],
			['name', 'str'],
			['zone', 'str'],
			['light', 'str'],
			['area_m2', 'float64'],
			['opened', 'str']
		]);
	});

	it('columns and index', () => {
		expect(out).toContain(
			"Index(['module_id', 'name', 'zone', 'light', 'area_m2', 'opened'], dtype='str')"
		);
		expect(out).toContain('RangeIndex(start=0, stop=5, step=1)');
	});

	it('the zone column is a Series named zone that keeps the labels 0 to 4', () => {
		const zone = out.trim().split('\n').slice(-6);
		expect(zone).toEqual(
			[
				'0    north',
				'1    north',
				'2    south',
				'3    south',
				'4     core',
				'Name: zone, dtype: str'
			].slice(0, 6)
		);
		expect(run('print(type(zone).__name__, zone.name, list(zone.index))').trim()).toBe(
			'Series zone [0, 1, 2, 3, 4]'
		);
	});

	it('picking one column is a Series, a list of columns is a DataFrame', () => {
		expect(run('print(type(modules[["name", "area_m2"]]).__name__)').trim()).toBe('DataFrame');
		expect(run('print(modules["name"].shape, modules[["name"]].shape)').trim()).toBe('(5,) (5, 1)');
	});

	it('crops: days_to_harvest is float64 with one nan (strawberry, crop 6)', () => {
		const c = runSnippet(examples.crops);
		expect(
			c
				.split('dtype: object')[0]
				.trim()
				.split('\n')
				.map((l) => l.trim().split(/\s+/))
		).toEqual([
			['crop_id', 'int64'],
			['species', 'str'],
			['variety', 'str'],
			['days_to_harvest', 'float64'],
			['temp_min_c', 'float64'],
			['temp_max_c', 'float64']
		]);
		expect(c).toContain('[75.0, 45.0, 100.0, 40.0, 90.0, nan, 30.0, 60.0]');
		expect(c.trim().split('\n').pop()).toBe('1');
		expect(
			runSnippet(`${examples.crops}\nprint(crops.loc[5, "species"], crops.loc[5, "crop_id"])`)
				.trim()
				.split('\n')
				.pop()
		).toBe('strawberry 6');
	});

	it('TryThis: total area 154.0; dtypes["area_m2"] is float64', () => {
		expect(run('print(modules["area_m2"].sum())').trim()).toBe('154.0');
		expect(run('print(modules.dtypes["area_m2"])').trim()).toBe('float64');
	});
});
