// Values as pandas prints them, so the visuals match the Python panel's output.

import type { Dtype, Value } from './types.ts';

/**
 * A float column as pandas prints it: six decimals, then trailing zeros trimmed from all values
 * together (keeping one), so a column shows 21.8 / 22.0 and a mean -1.234483. Very large or very
 * small magnitudes switch the whole column to scientific notation.
 */
function formatFloats(values: Value[]): string[] {
	const nums = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
	const abs = nums.map(Math.abs).filter((x) => x !== 0);
	const sci = abs.length > 0 && (Math.max(...abs) >= 1e16 || Math.min(...abs) < 1e-4);
	if (sci)
		return values.map((v) =>
			v === null ? 'NaN' : (v as number).toExponential(6).replace(/e([+-])(\d)$/, 'e$10$2')
		);
	const fixed = values.map((v) =>
		typeof v === 'number' && Number.isFinite(v) ? v.toFixed(6) : null
	);
	let trim = 0;
	while (trim < 5 && fixed.every((s) => s === null || s[s.length - 1 - trim] === '0')) trim++;
	return values.map((v, i) => {
		if (v === null) return 'NaN';
		if (v === Infinity) return 'inf';
		if (v === -Infinity) return '-inf';
		return fixed[i]!.slice(0, fixed[i]!.length - trim);
	});
}

/** Every value of a column (or Series) as pandas prints it in a table. */
export function formatColumn(values: Value[], dtype: Dtype): string[] {
	if (dtype === 'float64') return formatFloats(values);
	return values.map((v) => formatValue(v));
}

/** One value as pandas shows it inside a table. */
export function formatValue(v: Value): string {
	if (v === null) return 'NaN';
	if (typeof v === 'boolean') return v ? 'True' : 'False';
	return String(v);
}

/** Python's repr of a float (shortest round-trip, `22.0` for whole numbers). */
export function pyFloat(x: number): string {
	if (Number.isNaN(x)) return 'nan';
	if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
	if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1);
	return String(x).replace(/e([+-])(\d)$/, 'e$10$2');
}

/** A single value (a reduction, `.loc[row, col]`) as `print()` shows it. */
export function formatScalar(v: Value, dtype: Dtype): string {
	if (v === null) return 'nan';
	if (typeof v === 'number') return dtype === 'float64' ? pyFloat(v) : String(v);
	return formatValue(v);
}
