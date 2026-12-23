import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('performance/copy-on-write', () => {
	const lines = (code: string) => runSnippet(code).trim().split('\n');
	const run = (code: string) => runSnippet(`import pandas as pd\n${code}`).trim();

	it('subset: no warning, ari is all 0.0, readings untouched with no zero; ARI has six rows', () => {
		expect(lines(examples.subset)).toEqual([
			'warnings: 0',
			'ari: [0.]',
			'0    21.8',
			'1    21.6',
			'2    21.7',
			'Name: temp_c, dtype: float64',
			'zeros in readings: 0'
		]);
		expect(run('r = pd.read_csv("readings.csv")\nprint((r["module_id"] == "ARI").sum())')).toBe(
			'6'
		);
	});

	it('chained: one ChainedAssignmentError, 0 zeros; loc gives 6 zeros', () => {
		expect(lines(examples.chained)).toEqual([
			"['ChainedAssignmentError']",
			'zeros after chained: 0',
			'zeros after loc: 6'
		]);
	});

	it('alias is the same object (99.0 in row 0); copy keeps 21.8', () => {
		expect(lines(examples.alias)).toEqual(['True 99.0', '21.8']);
	});

	it('memory: shared before the write, not after; temps -1.0, readings 21.8', () => {
		expect(lines(examples.memory)).toEqual(['True', 'False', '-1.0 21.8']);
	});

	it('reset_index(drop=True) and [["temp_c"]] share memory until written', () => {
		expect(
			run(
				'import numpy as np\nr = pd.read_csv("readings.csv")\nprint(np.shares_memory(r.reset_index(drop=True)["temp_c"].to_numpy(), r["temp_c"].to_numpy()))\nprint(np.shares_memory(r[["temp_c"]]["temp_c"].to_numpy(), r["temp_c"].to_numpy()))'
			)
		).toBe('True\nTrue');
	});

	it('TryThis: loc on the subset: readings unchanged, no warning', () => {
		expect(
			run(
				'import warnings\nr = pd.read_csv("readings.csv")\nari = r[r["module_id"] == "ARI"]\nwith warnings.catch_warnings(record=True) as w:\n    warnings.simplefilter("always")\n    ari.loc[ari.index[0], "temp_c"] = 0.0\nprint(len(w), (r["temp_c"] == 0).sum(), (ari["temp_c"] == 0).sum())'
			)
		).toBe('0 0 1');
	});

	it('TryThis: copied = readings shows 99.0', () => {
		expect(lines(examples.alias.replace('copied = readings.copy()', 'copied = readings'))[1]).toBe(
			'99.0'
		);
	});

	it('TryThis: readings["temp_c"][mask] = 0.0 is chained too: same warning, no change', () => {
		const code = examples.chained.replace(
			'readings[readings["module_id"] == "ARI"]["temp_c"] = 0.0',
			'readings["temp_c"][readings["module_id"] == "ARI"] = 0.0'
		);
		expect(lines(code).slice(0, 2)).toEqual([
			"['ChainedAssignmentError']",
			'zeros after chained: 0'
		]);
	});
});
