// The cell runner (capture.ts) in .venv: what it captures, and errors shown like a notebook's.
import { describe, expect, it } from 'vitest';
import { hasVenvPython, runCells } from './testing.ts';

describe.skipIf(!hasVenvPython())('_lab_run', () => {
	const read = 'import pandas as pd\nreadings = pd.read_csv("readings.csv")\n';
	const [plain, changed, error, syntax, display, shared] = runCells([
		{
			code: `${read}warm = readings[readings["temp_c"] > 26]\nwarm.shape`,
			scope: 'a',
			fresh: true
		},
		{
			code: `${read}readings["temp_f"] = readings["temp_c"] * 1.8 + 32\nreadings.head(2)`,
			scope: 'b',
			fresh: true
		},
		{ code: `${read}x = 1\nreadings["nope"]`, scope: 'c', fresh: true },
		{ code: 'readings[', scope: 'c' },
		{ code: `${read}readings["temp_c"].max()`, scope: 'd', fresh: true, display: true },
		{ code: 'warm["temp_c"].min()', scope: 'a' }
	]);

	it('captures the last expression and the assigned variables, and knows which tables are untouched', () => {
		expect(plain.ok).toBe(true);
		if (!plain.ok) return;
		expect(plain.expr).toBe('warm.shape');
		// A tuple counts as a one-column array (like a list).
		expect(plain.value).toMatchObject({ kind: 'array', type: 'tuple', rows: 2 });
		expect(Object.keys(plain.vars)).toEqual(['readings', 'warm']);
		expect(plain.pristine).toEqual(['readings']);
		if (!changed.ok) throw new Error(changed.error);
		expect(changed.pristine).toEqual([]);
	});

	it('keeps variables per scope', () => {
		expect(shared).toMatchObject({ ok: true, value: { kind: 'scalar', value: 26.3 } });
	});

	it('prints the last value with display, as a notebook does', () => {
		// numpy 2's repr, which Jupyter shows too.
		expect(display).toMatchObject({ ok: true, stdout: 'np.float64(31.8)\n' });
	});

	it("shows only the cell's frames in a traceback, with the source line", () => {
		expect(error.ok).toBe(false);
		if (error.ok) return;
		expect(error.errorType).toBe('KeyError');
		expect(error.error).toMatch(
			/^Traceback \(most recent call last\):\n {2}File "<cell>", line 4, in <module>\n {4}readings\["nope"\]\n/
		);
		expect(error.error).toMatch(/\nKeyError: 'nope'\n$/);
		expect(error.error).not.toMatch(/pandas|_lab_/);
		expect(syntax).toMatchObject({ ok: false, errorType: 'SyntaxError' });
		if (!syntax.ok) expect(syntax.error).toMatch(/^ {2}File "<cell>", line 1\n/);
	});
});
