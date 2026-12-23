import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/to-datetime', () => {
	const parse = runSnippet(examples.parse).split('\n');
	const dur = runSnippet(examples.durations);
	const run = (base: string, extra: string) =>
		runSnippet(`${base}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('read_csv leaves taken_at as str; to_datetime gives datetime64[us]', () => {
		expect(parse[0]).toBe('str');
		expect(parse[1]).toBe('datetime64[us]');
	});

	it('minutes are 0..50 in steps of 10, hour is 6, the day is Thursday', () => {
		expect(run(examples.parse, 'print(sorted(set(readings["taken_at"].dt.minute.tolist())))')).toBe(
			'[0, 10, 20, 30, 40, 50]'
		);
		expect(parse.slice(2, 9).map((l) => l.split(/\s+/)[1])).toEqual([
			'0',
			'10',
			'20',
			'30',
			'40',
			'50',
			'0'
		]);
		expect(parse[10]).toMatch(/^0\s+Thursday$/);
		expect(run(examples.parse, 'print(readings["taken_at"].dt.day_name().unique().tolist())')).toBe(
			"['Thursday']"
		);
		expect(run(examples.parse, 'print(readings["taken_at"].dt.hour.unique())')).toBe('[6]');
	});

	it('the date-text comparison counts 15 of 30 rows; on text it would be 20', () => {
		expect(parse.at(-2)).toBe('15');
		expect(
			run(
				'import pandas as pd\nreadings = pd.read_csv("readings.csv")',
				'print(len(readings), (readings["taken_at"] > "2041-03-14 06:20").sum())'
			)
		).toBe('30 20');
	});

	it('.dt on the text column raises AttributeError', () => {
		expect(
			run(
				'import pandas as pd\nreadings = pd.read_csv("readings.csv")',
				'try:\n    readings["taken_at"].dt.hour\nexcept AttributeError as e:\n    print(type(e).__name__)'
			)
		).toBe('AttributeError');
	});

	it('parse_dates gives the same dtype as to_datetime', () => {
		expect(
			run(
				'import pandas as pd',
				'print(pd.read_csv("readings.csv", parse_dates=["taken_at"])["taken_at"].dtype)'
			)
		).toBe('datetime64[us]');
	});

	it('durations: sown is datetime64[us], age is timedelta64[us], oldest planting 5 is 106 days', () => {
		const l = dur.split('\n');
		expect(l[0]).toBe('datetime64[us]');
		expect(l[1]).toBe('timedelta64[us]');
		expect(dur).toMatch(/^0\s+1\s+2040-12-20\s+84 days$/m);
		expect(dur).toMatch(/^4\s+5\s+2040-11-28\s+106 days$/m);
		expect(
			run(
				examples.durations,
				'print(plantings.loc[plantings["age"].idxmax(), ["planting_id", "sown"]].tolist())'
			)
		).toBe("[np.int64(5), Timestamp('2040-11-28 00:00:00')]");
	});

	it('TryThis: window is 50 minutes, Thursday is 3, cutoff 06:45 leaves 5 rows', () => {
		expect(
			run(examples.parse, 'print(readings["taken_at"].max() - readings["taken_at"].min())')
		).toBe('0 days 00:50:00');
		expect(run(examples.parse, 'print(readings["taken_at"].dt.dayofweek.unique())')).toBe('[3]');
		expect(run(examples.parse, 'print((readings["taken_at"] > "2041-03-14 06:45").sum())')).toBe(
			'5'
		);
	});

	it('mixed formats: to_datetime raises a ValueError at the first value it cannot read; ISO text sorts right', () => {
		expect(
			run(
				examples.parse,
				'try:\n    pd.to_datetime(pd.Series(["2041-03-02", "03/02/2041", "2 Mar 2041"]))\nexcept ValueError as e:\n    print(str(e).split(" doesn")[0])'
			)
		).toBe('time data "03/02/2041"');
		expect(
			run(
				examples.parse,
				'print(pd.Series(["2041-03-10 06:00", "2041-02-24 18:00", "2041-03-02 00:00"]).sort_values().tolist())'
			)
		).toBe("['2041-02-24 18:00', '2041-03-02 00:00', '2041-03-10 06:00']");
	});
});
