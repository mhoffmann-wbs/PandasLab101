import { describe, expect, it } from 'vitest';
import {
	apiLabel,
	pandasApis,
	pandasDoc,
	pandasGuide,
	pandasGuides,
	usedMembers
} from './pandas.ts';

describe('pandas doc links', () => {
	it('build reference and guide URLs on the stable docs', () => {
		expect(pandasDoc('DataFrame.head')).toBe(
			'https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.head.html'
		);
		expect(pandasGuide('groupby')).toBe('https://pandas.pydata.org/docs/user_guide/groupby.html');
	});

	it('list each API and guide once, with well-formed names', () => {
		expect(new Set(pandasApis).size).toBe(pandasApis.length);
		for (const api of pandasApis) expect(api).toMatch(/^[A-Za-z_][\w.]*$/);
		for (const guide of Object.keys(pandasGuides)) expect(guide).toMatch(/^\w+$/);
	});

	it('label APIs as they are written in code', () => {
		expect(apiLabel('read_csv')).toBe('pd.read_csv');
		expect(apiLabel('DataFrame.head')).toBe('DataFrame.head');
	});

	it('find the pandas calls in a snippet, not names in strings or comments', () => {
		const code = [
			'import pandas as pd',
			'df = pd.read_csv("a.b(c).csv")  # df.tail()',
			'print(df.loc[df["x"] > 1].head())',
			'print(df["name"].str.lower(), df.dtypes, df.shape)'
		].join('\n');
		expect(usedMembers(code)).toEqual(['dtypes', 'head', 'loc', 'lower', 'read_csv', 'shape']);
	});

	it('skip calls on numpy, matplotlib and standard-library modules', () => {
		const code =
			'np.where(df["x"] > 1, 1, 0)\nwarnings.catch_warnings()\nt = time.perf_counter()\nopen("a.csv").read()';
		expect(usedMembers(code)).toEqual([]);
	});
});
