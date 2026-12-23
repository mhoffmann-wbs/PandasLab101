import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/rolling', () => {
	const WEEK = `import pandas as pd
week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
ari = week.query("module_id == 'ARI'")["temp_c"]
kep = week.query("module_id == 'KEP'")["temp_c"]
readings = pd.read_csv("readings.csv")
tyc = readings.query("module_id == 'TYC'")["temp_c"]
`;
	const py = (code: string) => runSnippet(`${WEEK}${code}`).trim();

	it('rolling(3): first two rows NaN, row 2 is 21.7, row 5 is 22.23; min_periods=1 gives 21.8, 21.7', () => {
		const out = runSnippet(examples.window);
		expect(out).toMatch(/^0\s+21\.8\s+NaN\s+21\.8\d*$/m);
		expect(out).toMatch(/^1\s+21\.6\s+NaN\s+21\.7\d*$/m);
		expect(py('print(tyc.rolling(3).mean().isna().tolist())')).toBe(
			'[True, True, False, False, False, False]'
		);
		expect(py('r = tyc.rolling(3).mean(); print(round(r[2], 2), round(r[5], 2))')).toBe(
			'21.7 22.23'
		);
		expect(
			py('r = tyc.rolling(3, min_periods=1).mean(); print(round(r[0], 2), round(r[1], 2))')
		).toBe('21.8 21.7');
		expect(py('print(tyc.rolling(3).mean().index.tolist() == tyc.index.tolist())')).toBe('True');
	});

	it('the ARI spike is 33.1 at 2041-03-12 03:00; the other readings 00:00-05:00 are at most 25.5', () => {
		const out = runSnippet(examples.spike);
		expect(out).toMatch(/^2041-03-12 03:00:00\s+33\.1\s+26\.96\s+25\.5$/m);
		expect(py('print(ari["2041-03-12 03:00"], ari.idxmax())')).toBe('33.1 2041-03-12 03:00:00');
		expect(
			py(
				'x = ari["2041-03-12 00":"2041-03-12 05"].drop(pd.Timestamp("2041-03-12 03:00")); print(x.max())'
			)
		).toBe('25.5');
	});

	it('mean at 01:00-04:00 is at least 26.9; medians 01:00-05:00 stay between 25.4 and 26.6', () => {
		expect(
			py(
				'm = ari.rolling(5, center=True).mean()["2041-03-12 01:00":"2041-03-12 04:00"]; print(m.round(6).tolist(), (m.round(6) >= 26.9).all())'
			)
		).toBe('[26.9, 26.9, 26.96, 27.2] True');
		expect(
			py(
				'd = ari.rolling(5, center=True).median()["2041-03-12 01:00":"2041-03-12 05:00"]; print(d.tolist(), d.min(), d.max())'
			)
		).toBe('[25.4, 25.4, 25.5, 25.5, 26.6] 25.4 26.6');
	});

	it('a centred window of 5 leaves the first two and last two rows NaN', () => {
		expect(
			py(
				'm = ari.rolling(5, center=True).mean(); print(m.isna().sum(), m.index[m.isna()].strftime("%m-%d %H").tolist())'
			)
		).toBe("4 ['03-08 00', '03-08 01', '03-14 22', '03-14 23']");
	});

	it('KEP gap: 3 rows at 16:00 gives 19.9 (reaches 11:00, 12:00); "3h" holds 1 row and gives 19.6', () => {
		const out = runSnippet(examples.gap);
		expect(out).toMatch(/^2041-03-11 16:00:00\s+19\.6\s+19\.9\d*\s+19\.6\s+1\.0$/m);
		expect(
			py(
				't = pd.Timestamp("2041-03-11 16:00"); i = kep.index.get_loc(t); print(kep.index[i - 2:i + 1].strftime("%H").tolist(), round(kep.rolling(3).mean()[t], 2), round(kep.rolling("3h").mean()[t], 2), kep.rolling("3h").count()[t])'
			)
		).toBe("['11', '12', '16'] 19.9 19.6 1.0");
	});

	it('TryThis answers', () => {
		expect(py('print(tyc.rolling(3, center=True).mean().isna().tolist())')).toBe(
			'[True, False, False, False, False, True]'
		);
		expect(
			py('print(round(tyc.rolling(3).median()[3], 2), round(tyc.rolling(3).mean()[3], 2))')
		).toBe('21.7 21.83');
		expect(py('print(ari.rolling(7, center=True).median()["2041-03-12 03:00"])')).toBe('25.5');
		expect(py('print(kep.rolling("6h").count()["2041-03-11 16:00"])')).toBe('3.0');
	});
});
