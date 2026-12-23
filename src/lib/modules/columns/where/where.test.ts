import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('columns/where', () => {
	const out = runSnippet(examples.where);
	const run = (extra: string) =>
		runSnippet(`${examples.where}\nprint("---")\n${extra}`).split('---\n')[1];

	it('the glitch (row 23, ARI 06:50) goes from 31.8 to nan, row 22 stays', () => {
		const lines = out.split('\n');
		expect(lines[1]).toMatch(/^22\s+26\.8\s+26\.8$/);
		expect(lines[2]).toMatch(/^23\s+31\.8\s+NaN$/);
		expect(run('print(readings.loc[23, ["module_id", "taken_at"]].tolist())').trim()).toBe(
			"['ARI', '2041-03-14 06:50:00']"
		);
	});

	it('where with the opposite condition is the same; 2 missing values (glitch + row 26)', () => {
		const lines = out.split('\n');
		expect(lines[3]).toBe('True');
		expect(lines[4]).toBe('2');
		expect(run('print(clean.isna()[[23, 26]].tolist(), len(clean))').trim()).toBe(
			'[True, True] 30'
		);
	});

	it('np.where returns an ndarray; row 23 is warm, row 26 (NaN) is ok', () => {
		const block = out.split('\n\n')[1];
		expect(block.split('\n')[0]).toBe('ndarray');
		expect(block).toMatch(/^0\s+TYC\s+21\.8\s+ok$/m);
		expect(block).toMatch(/^23\s+ARI\s+31\.8\s+warm$/m);
		expect(block).toMatch(/^26\s+PLA\s+NaN\s+ok$/m);
	});

	it('TryThis: mask with 25.0 replaces the glitch', () => {
		expect(
			run(
				'print(temp.mask(temp > 30, 25.0).loc[23], temp.mask(temp > 30, 25.0).isna().sum())'
			).trim()
		).toBe('25.0 1');
	});

	it('TryThis: where(temp > 30) leaves only the glitch, float64', () => {
		expect(
			run('w = temp.where(temp > 30)\nprint(w.notna().sum(), w.loc[23], w.dtype)').trim()
		).toBe('1 31.8 float64');
	});

	it('TryThis: nested np.where gives 1 glitch, 7 warm, 22 ok', () => {
		expect(
			run(
				'lab = np.where(temp > 30, "glitch", np.where(temp > 25, "warm", "ok"))\nprint(pd.Series(lab).value_counts().to_dict())'
			).trim()
		).toBe("{'ok': 22, 'warm': 7, 'glitch': 1}");
	});

	it('cap: mask(temp > 30, 30) writes 30.0 at row 23; maxima 30.0 / 26.8; means 23.03 / 22.97 / 22.72; where(temp <= 30, 30) also fills the NaN', () => {
		const cap = runSnippet(examples.cap).trim().split('\n');
		expect(cap).toEqual(['30.0 nan', '30.0 26.8', '23.03 22.97 22.72', '30.0']);
	});
});

describe.skipIf(!hasVenvPython())('columns/where: SQL comparison (np.where ↔ CASE)', () => {
	it('8 readings are warm; Plato at label 26 (NaN) becomes ok', () => {
		const out = runSnippet(String.raw`import numpy as np
import pandas as pd
readings = pd.read_csv("readings.csv")
status = np.where(readings["temp_c"] > 25, "warm", "ok")
print((status == "warm").sum(), status[26], readings.loc[26, "module_id"], readings["temp_c"].isna()[26])`);
		expect(out.trim()).toBe('8 ok PLA True');
	});
});
