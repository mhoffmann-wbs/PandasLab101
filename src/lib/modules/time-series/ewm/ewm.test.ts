import { describe, expect, it } from 'vitest';
import { runFrame } from '#lib/frame/run.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';
import frames from './frames.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels, the step-throughs'
// weight column and the TryThis tasks.
describe.skipIf(!hasVenvPython())('time-series/ewm', () => {
	const WEEK = `import numpy as np
import pandas as pd
week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
ari = week.query("module_id == 'ARI'")["temp_c"]
kep = week.query("module_id == 'KEP'")["temp_c"]
readings = pd.read_csv("readings.csv")
tyc = readings.query("module_id == 'TYC'")["temp_c"]
# Without NaN, ewm is linear: the mean of a unit impulse at row j, read at row i, is row j's weight.
def weights(n, i, **kw):
    return [float(round(pd.Series(np.eye(n)[j]).ewm(**kw).mean()[i], 3)) for j in range(i + 1)]
`;
	const py = (code: string) => runSnippet(`${WEEK}${code}`).trim();
	const shown = (code: string, row: number) =>
		runFrame(code)
			.steps.at(-1)!
			.ewm!.weights[row].map((w) => w.toFixed(3));

	it('span=3 is alpha 0.5; the weights at row 3 are 0.067, 0.133, 0.267, 0.533 (sum 1)', () => {
		expect(py('print(weights(6, 3, span=3))')).toBe('[0.067, 0.133, 0.267, 0.533]');
		expect(shown(frames.tyc, 3)).toEqual(['0.067', '0.133', '0.267', '0.533']);
		expect(runFrame(frames.tyc).steps.at(-1)!.ewm!.alpha).toBe(0.5);
	});

	it('no NaN; row 0 is 21.8 in both; at row 3 ewm 21.96 vs rolling 21.83', () => {
		const out = runSnippet(examples.tyc);
		expect(out).toMatch(/^0\s+21\.8\s+21\.80*\s+21\.80*$/m);
		expect(out).toMatch(/^3\s+22\.2\s+21\.83\d*\s+21\.96\d*$/m);
		expect(py('print(tyc.ewm(span=3).mean().isna().any(), tyc.ewm(span=3).min_periods)')).toBe(
			'False 1'
		);
		expect(
			py(
				'import inspect; print(inspect.signature(pd.Series.ewm).parameters["min_periods"].default)'
			)
		).toBe('0');
	});

	it('ARI spike: rolling(5) >= 26.9 from 03:00 to 07:00, drops 1.28 to 26.18 at 08:00 (reading 26.7)', () => {
		const out = runSnippet(examples.spike);
		expect(out).toMatch(/^2041-03-12 03:00:00\s+33\.1\s+26\.90?\s+28\.07$/m);
		expect(out).toMatch(/^2041-03-12 04:00:00\s+25\.3\s+26\.90?\s+27\.15$/m);
		expect(out).toMatch(/^2041-03-12 05:00:00\s+25\.5\s+26\.96\s+26\.60?$/m);
		expect(out).toMatch(/^2041-03-12 08:00:00\s+26\.7\s+26\.18\s+26\.68$/m);
		expect(
			py(
				'r = ari.rolling(5).mean(); print((r["2041-03-12 03:00":"2041-03-12 07:00"].round(2) >= 26.9).all(), round(r["2041-03-12 07:00"] - r["2041-03-12 08:00"], 2), ari["2041-03-12 03:00"], ari.isna().sum())'
			)
		).toBe('True 1.28 33.1 0');
		// "it never drops out all at once": no fall after 04:00 as large as the rolling one
		expect(
			py(
				'print(ari.ewm(span=5).mean()["2041-03-12 05:00":"2041-03-12 09:00"].diff().abs().max() < 0.2)'
			)
		).toBe('True');
	});

	it('step-through from midnight: the 03:00 spike weighs 0.415 at 03:00 and 0.030 at 09:00', () => {
		expect(py('print(weights(10, 3, span=5)[3], weights(10, 9, span=5)[3])')).toBe('0.415 0.03');
		expect([shown(frames.spike, 3)[3], shown(frames.spike, 9)[3]]).toEqual(['0.415', '0.030']);
		expect(
			py(
				'print(round(ari["2041-03-12 00":"2041-03-12 09"].ewm(span=5).mean()["2041-03-12 03:00"], 2))'
			)
		).toBe('28.6');
	});

	it('alpha=0.5, com=1, halflife=1 give the same means as span=3; two of them raise ValueError', () => {
		expect(
			py(
				'a = tyc.ewm(span=3).mean(); print(all((a == tyc.ewm(**kw).mean()).all() for kw in [{"alpha": 0.5}, {"com": 1}, {"halflife": 1}]))'
			)
		).toBe('True');
		expect(
			py('try:\n    tyc.ewm(span=3, alpha=0.5)\nexcept ValueError as e:\n    print("ValueError")')
		).toBe('ValueError');
	});

	it('adjust=False: row 1 is 21.7 vs 21.67 (weights 0.333/0.667); row 5 differs by less than 0.01', () => {
		const out = runSnippet(examples.adjust);
		expect(out).toMatch(/^1\s+21\.6\s+21\.666667\s+21\.70*$/m);
		expect(py('print(weights(6, 1, alpha=0.5))')).toBe('[0.333, 0.667]');
		expect(
			py(
				'd = tyc.ewm(alpha=0.5).mean() - tyc.ewm(alpha=0.5, adjust=False).mean(); print(abs(d.iloc[5]) < 0.01, abs(d.iloc[1]) > abs(d.iloc[5]))'
			)
		).toBe('True True');
	});

	it('KEP gap: at 16:00 by rows 19.85, by time ("2h") 19.75; a plain halflife with times raises', () => {
		const out = runSnippet(examples.times);
		expect(out).toMatch(/^2041-03-11 16:00:00\s+19\.6\s+19\.85\s+19\.75$/m);
		expect(
			py(
				'k = kep.loc["2041-03-11 10:00":"2041-03-11 18:00"]; print(k.index[2:4].strftime("%H").tolist())'
			)
		).toBe("['12', '16']");
		expect(
			py(
				'try:\n    kep.ewm(halflife=2, times=kep.index).mean()\nexcept ValueError:\n    print("ValueError")'
			)
		).toBe('ValueError');
	});

	it('TryThis answers', () => {
		expect(
			py(
				't = "2041-03-12 03:00"; print(round(ari.ewm(span=10).mean()[t], 2), round(ari.ewm(span=2).mean()[t], 2))'
			)
		).toBe('27.14 30.55');
		expect(py('print((tyc.ewm(span=3).mean() == tyc.ewm(com=1).mean()).all())')).toBe('True');
		expect(
			py(
				'd = ari.ewm(span=5).mean() - ari.rolling(5).mean(); print(round(d["2041-03-12 03:00"], 2), round(d["2041-03-12 08:00"], 2))'
			)
		).toBe('1.17 0.5');
	});
});
