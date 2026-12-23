import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/time-zones', () => {
	const setup = `import pandas as pd
w = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
utc = w["taken_at"].dt.tz_localize("UTC")
`;
	const run = (code: string) => runSnippet(setup + code).trim();

	it('localize: naive dtype becomes UTC-aware; first reading in Chicago and Berlin; 837 rows', () => {
		const out = runSnippet(examples.localize);
		const lines = out.split('\n');
		expect(lines[0]).toBe('datetime64[us]');
		expect(lines[1]).toBe('datetime64[us, UTC]');
		expect(out).toMatch(
			/^0\s+2041-03-08 00:00:00\+00:00\s+2041-03-07 18:00:00-06:00\s+2041-03-08 01:00:00\+01:00$/m
		);
		expect(run('print(len(w), len(utc))')).toBe('837 837');
	});

	it('2041-03-10 is the second Sunday of March', () => {
		expect(
			run('print(pd.Timestamp("2041-03-10").day_name(), pd.Timestamp("2041-03-31").day_name())')
		).toBe('Sunday Sunday');
		expect(run('print(pd.Timestamp("2041-03-03").day_name())')).toBe('Sunday');
	});

	it('dst: Chicago jumps 01:00-06:00 to 03:00-05:00, Berlin stays +01:00; gap 7h for 56 hours, 6h for 112', () => {
		const out = runSnippet(examples.dst);
		expect(out).toMatch(
			/2041-03-10 07:00:00\+00:00 2041-03-10 01:00:00-06:00 2041-03-10 08:00:00\+01:00/
		);
		expect(out).toMatch(
			/2041-03-10 08:00:00\+00:00 2041-03-10 03:00:00-05:00 2041-03-10 09:00:00\+01:00/
		);
		expect(out).not.toMatch(/2041-03-10 02:00:00/);
		expect(out).toMatch(/0 days 07:00:00\s+56/);
		expect(out).toMatch(/0 days 06:00:00\s+112/);
		expect(out).toMatch(/2041-03-07\s+6\n/);
		expect(out).toMatch(/2041-03-09\s+24\n/);
		expect(out).toMatch(/2041-03-10\s+23\n/);
		expect(out).toMatch(/2041-03-14\s+19\n/);
		expect(run('print(utc.nunique())')).toBe('168');
	});

	it('Berlin stays at +01:00 for the whole week', () => {
		expect(
			run(
				'print(utc.dt.tz_convert("Europe/Berlin").map(lambda t: str(t.utcoffset())).unique().tolist())'
			)
		).toBe("['1:00:00']");
	});

	it('gap: 7h, 6h from 03-10, 7h from 03-31', () => {
		const out = runSnippet(examples.gap);
		expect(out).toMatch(/2041-03-08 0 days 07:00:00/);
		expect(out).toMatch(/2041-03-10 0 days 06:00:00/);
		expect(out).toMatch(/2041-03-31 0 days 07:00:00/);
		expect(out.trim().split('\n').length).toBe(4);
	});

	it('errors: tz_convert on naive and naive/aware comparison raise TypeError; 532 later than the cutoff', () => {
		const out = runSnippet(examples.errors);
		expect(out).toMatch(/^tz_convert: /m);
		expect(out).toMatch(/^compare: /m);
		expect(out.trim().split('\n').pop()).toBe('532');
		expect(
			run(`
try:
    w["taken_at"].dt.tz_convert("UTC")
except Exception as e:
    print(type(e).__name__)
try:
    utc > pd.Timestamp("2041-03-10 12:00")
except Exception as e:
    print(type(e).__name__)`)
		).toBe('TypeError\nTypeError');
	});

	it('TryThis answers', () => {
		expect(run('print(utc.dt.tz_convert("Europe/Berlin").dt.hour.iloc[0])')).toBe('1');
		expect(
			run(
				'c = utc.dt.tz_convert("America/Chicago").drop_duplicates()\nprint((c.dt.date == pd.Timestamp("2041-03-10").date()).sum(), (c.dt.date == pd.Timestamp("2041-03-09").date()).sum())'
			)
		).toBe('23 24');
		expect(
			run(
				'k = utc.dt.tz_convert("Asia/Kolkata")\nprint(k.iloc[0].utcoffset(), k.map(lambda t: t.utcoffset()).nunique())'
			)
		).toBe('5:30:00 1');
		expect(
			run(`
try:
    w["taken_at"].dt.tz_localize("America/Chicago")
except Exception as e:
    print(type(e).__name__, "nonexistent time" in str(e), "2041-03-10 02:00:00" in str(e))`)
		).toBe('ValueError True True');
	});
});
