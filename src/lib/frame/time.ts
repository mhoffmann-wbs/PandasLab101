// Dates and times for the teaching engine. A datetime64[us] value is a number: microseconds since
// 1970-01-01 (lunar base time is UTC, so there are no time zones); a timedelta64[us] value is a
// number of microseconds. Both print as pandas prints them. Also: frequency strings ("D", "6h",
// "30min"), the bins of resample and pandas' rolling-window algorithms (window_aggregations.pyx),
// whose compensated sums the engine copies so that results agree bit for bit.

import { runtime, TeachError } from './errors.ts';
import type { Value } from './types.ts';

export const US = { s: 1e6, min: 60e6, h: 3600e6, D: 86400e6 } as const;

export type Reso = 'day' | 'hour' | 'minute' | 'second';
const RESO_ORDER: Reso[] = ['day', 'hour', 'minute', 'second'];
/** Whether resolution `a` is coarser than `b` (day is coarser than hour). */
export const coarser = (a: Reso, b: Reso) => RESO_ORDER.indexOf(a) < RESO_ORDER.indexOf(b);

const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2})(?::(\d{2})(?::(\d{2}))?)?)?$/;

/** An ISO date text ("2041-03-14", "2041-03-14 06:10[:00]") as µs and its resolution, else null. */
export function parseIso(text: string): { us: number; reso: Reso; period: number } | null {
	const m = ISO.exec(text.trim());
	if (!m) return null;
	const [y, mo, d, h, mi, s] = m.slice(1).map((x) => (x === undefined ? undefined : Number(x)));
	if (mo! < 1 || mo! > 12 || d! < 1 || d! > 31 || (h ?? 0) > 23 || (mi ?? 0) > 59 || (s ?? 0) > 59)
		return null;
	const ms = Date.UTC(y!, mo! - 1, d!, h ?? 0, mi ?? 0, s ?? 0);
	if (new Date(ms).getUTCDate() !== d) return null;
	const reso: Reso =
		s !== undefined ? 'second' : mi !== undefined ? 'minute' : h !== undefined ? 'hour' : 'day';
	const period = { day: US.D, hour: US.h, minute: US.min, second: US.s }[reso];
	return { us: ms * 1000, reso, period };
}

/** A date text as µs; text pandas would read but the engine doesn't is unsupported. */
export function toDatetime(text: string): number {
	const p = parseIso(text);
	if (!p)
		throw new TeachError(
			'unsupported',
			`the date text ${JSON.stringify(text)} (the engine reads YYYY-MM-DD[ HH:MM[:SS]])`
		);
	return p.us;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** A datetime as `str(Timestamp)` gives it: "2041-03-14 06:00:00" (or only the date). */
export function formatDatetime(us: number, dateOnly = false): string {
	const d = new Date(Math.floor(us / 1000));
	const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
	if (dateOnly) return date;
	const frac = us % 1e6 ? '.' + pad(((us % 1e6) + 1e6) % 1e6, 6) : '';
	return `${date} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}${frac}`;
}

/** A column of datetimes as pandas prints it: only dates when every value is midnight. */
export function formatDatetimes(values: Value[]): string[] {
	const dateOnly = values.every((v) => v === null || (v as number) % US.D === 0);
	return values.map((v) => (v === null ? 'NaT' : formatDatetime(v as number, dateOnly)));
}

/** A timedelta as `str(Timedelta)` gives it: "0 days 01:00:00", "-1 days +23:10:00". */
export function formatTimedelta(us: number): string {
	const days = Math.floor(us / US.D);
	let rest = us - days * US.D;
	const h = Math.floor(rest / US.h);
	rest -= h * US.h;
	const m = Math.floor(rest / US.min);
	rest -= m * US.min;
	const s = Math.floor(rest / US.s);
	const frac = rest - s * US.s ? '.' + pad(rest - s * US.s, 6) : '';
	return `${days} days ${days < 0 ? '+' : ''}${pad(h)}:${pad(m)}:${pad(s)}${frac}`;
}

/** The finest resolution among the values (DatetimeIndex.resolution). */
export function resolutionOf(values: Value[]): Reso {
	let reso: Reso = 'day';
	for (const v of values) {
		if (v === null) continue;
		const x = v as number;
		const r: Reso = x % US.min ? 'second' : x % US.h ? 'minute' : x % US.D ? 'hour' : 'day';
		if (coarser(reso, r)) reso = r;
	}
	return reso;
}

const UNITS: Record<string, number> = {
	D: US.D,
	d: US.D,
	day: US.D,
	days: US.D,
	h: US.h,
	hour: US.h,
	hours: US.h,
	min: US.min,
	minute: US.min,
	minutes: US.min,
	s: US.s,
	second: US.s,
	seconds: US.s
};

/**
 * A fixed frequency ("D", "6h", "30min", "10s") as µs. pandas 3 no longer reads "H" or "T";
 * calendar frequencies ("W", "ME") are valid pandas the engine doesn't model.
 */
export function parseFreq(rule: string): number {
	const m = /^(\d*)([A-Za-z]+)$/.exec(rule.trim());
	const unit = m && { D: US.D, h: US.h, min: US.min, s: US.s }[m[2]];
	if (!m || !unit) {
		if (m && ['H', 'T', 'S'].includes(m[2]))
			throw runtime('ValueError', `Invalid frequency: ${rule}`);
		throw new TeachError(
			'unsupported',
			`the frequency ${JSON.stringify(rule)} (use D, h, min or s)`
		);
	}
	const n = m[1] === '' ? 1 : Number(m[1]);
	if (n === 0) throw runtime('ValueError', `Invalid frequency: ${rule}`);
	return n * unit;
}

/** `pd.Timedelta("1h")`, `pd.Timedelta("90min")`, `pd.Timedelta("2 days")` as µs. */
export function parseTimedelta(text: string): number {
	const m = /^\s*(\d+)\s*([A-Za-z]+)\s*$/.exec(text);
	const unit = m && UNITS[m[2]];
	if (!m || !unit)
		throw new TeachError('unsupported', `the duration ${JSON.stringify(text)} (use e.g. "1h")`);
	return Number(m[1]) * unit;
}

/** The weekday as pandas counts it (Monday = 0). */
export const dayOfWeek = (us: number) => (new Date(Math.floor(us / 1000)).getUTCDay() + 6) % 7;
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const dayName = (us: number) => DAY_NAMES[dayOfWeek(us)];

export type DtField = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayofweek';
export function dtField(us: number, f: DtField): number {
	const d = new Date(Math.floor(us / 1000));
	switch (f) {
		case 'year':
			return d.getUTCFullYear();
		case 'month':
			return d.getUTCMonth() + 1;
		case 'day':
			return d.getUTCDate();
		case 'hour':
			return d.getUTCHours();
		case 'minute':
			return d.getUTCMinutes();
		case 'second':
			return d.getUTCSeconds();
		case 'dayofweek':
			return dayOfWeek(us);
	}
}

/** `.dt.floor(freq)`: down to a multiple of the frequency, counted from 1970-01-01. */
export const floorTo = (us: number, freq: number) => Math.floor(us / freq) * freq;

/**
 * The bins of `resample(freq)` for a fixed frequency: pandas' default origin "start_day" counts
 * from midnight of the first day, bins are closed and labelled on the left. Every bin from the
 * first value's to the last value's is there, empty ones too. `bin[i]` is the row's bin (-1 for
 * NaT).
 */
export function resampleBins(values: Value[], freq: number): { starts: number[]; bin: number[] } {
	const present = values.filter((v): v is number => v !== null);
	if (!present.length) return { starts: [], bin: values.map(() => -1) };
	const min = Math.min(...present);
	const max = Math.max(...present);
	const origin = floorTo(min, US.D);
	const first = origin + Math.floor((min - origin) / freq) * freq;
	const n = Math.floor((max - first) / freq) + 1;
	const starts = Array.from({ length: n }, (_, i) => first + i * freq);
	const bin = values.map((v) => (v === null ? -1 : Math.floor(((v as number) - first) / freq)));
	return { starts, bin };
}

// --- rolling windows ---

/** Per row: the window's [start, end) positions. */
export interface Bounds {
	start: number[];
	end: number[];
}

/** A window of n rows ending at each row (center=True: around it), as pandas' FixedWindowIndexer. */
export function fixedBounds(n: number, window: number, center: boolean): Bounds {
	const offset = center ? (window - 1) >> 1 : 0;
	const start: number[] = [];
	const end: number[] = [];
	for (let i = 0; i < n; i++) {
		const e = i + 1 + offset;
		start.push(Math.min(Math.max(e - window, 0), n));
		end.push(Math.min(e, n));
	}
	return { start, end };
}

/**
 * A time window ("3h") ending at each row: the rows with a time in (t - window, t]. The index must
 * be increasing (pandas raises otherwise) and, here, without repeats.
 */
export function timeBounds(times: number[], window: number): Bounds {
	for (let i = 1; i < times.length; i++) {
		if (times[i] < times[i - 1]) throw runtime('ValueError', 'index values must be monotonic');
		if (times[i] === times[i - 1])
			throw new TeachError('unsupported', 'a time window over repeated timestamps');
	}
	const start: number[] = [];
	const end: number[] = [];
	let s = 0;
	for (let i = 0; i < times.length; i++) {
		while (times[s] <= times[i] - window) s++;
		start.push(s);
		end.push(i + 1);
	}
	return { start, end };
}

export type RollFunc = 'sum' | 'mean' | 'min' | 'max' | 'median' | 'count';
export const rollFuncs: RollFunc[] = ['sum', 'mean', 'min', 'max', 'median', 'count'];

/**
 * A rolling aggregation, as pandas computes it: sum and mean add and remove values with Kahan
 * compensation as the window moves (so a window's mean can differ in the last bit from the mean of
 * its values), and snap to the value when every value in the window is the same. Windows with fewer
 * than minp values give NaN.
 */
export function roll(
	fn: RollFunc,
	xs: (number | null)[],
	b: Bounds,
	minp: number
): (number | null)[] {
	const n = xs.length;
	const vals = xs.map((x) => (x === null ? NaN : x));
	const out: (number | null)[] = [];
	if (fn === 'sum' || fn === 'mean') {
		let nobs = 0;
		let sum = 0;
		let negCt = 0;
		let compAdd = 0;
		let compRemove = 0;
		let same = 0;
		let prev = NaN;
		const add = (v: number) => {
			if (Number.isNaN(v)) return;
			nobs++;
			const y = v - compAdd;
			const t = sum + y;
			compAdd = t - sum - y;
			sum = t;
			if (v < 0 || Object.is(v, -0)) negCt++;
			if (v === prev) same++;
			else same = 1;
			prev = v;
		};
		const remove = (v: number) => {
			if (Number.isNaN(v)) return;
			nobs--;
			const y = -v - compRemove;
			const t = sum + y;
			compRemove = t - sum - y;
			sum = t;
			if (v < 0 || Object.is(v, -0)) negCt--;
		};
		for (let i = 0; i < n; i++) {
			const s = b.start[i];
			const e = b.end[i];
			if (i === 0 || s >= b.end[i - 1]) {
				prev = vals[s];
				same = 0;
				compAdd = compRemove = sum = 0;
				nobs = negCt = 0;
				for (let j = s; j < e; j++) add(vals[j]);
			} else {
				for (let j = b.start[i - 1]; j < s; j++) remove(vals[j]);
				for (let j = b.end[i - 1]; j < e; j++) add(vals[j]);
			}
			let r: number | null;
			if (fn === 'sum') {
				if (nobs === 0 && minp === 0) r = 0;
				else if (nobs >= minp) r = same >= nobs ? prev * nobs : sum;
				else r = null;
			} else if (nobs >= minp && nobs > 0) {
				r = sum / nobs;
				if (same >= nobs) r = prev;
				else if (negCt === 0 && r < 0) r = 0;
				else if (negCt === nobs && r > 0) r = 0;
			} else r = null;
			out.push(r === null ? null : r + 0);
		}
		return out;
	}
	for (let i = 0; i < n; i++) {
		const w = vals.slice(b.start[i], b.end[i]).filter((v) => !Number.isNaN(v));
		// count is a rolling sum of notna(): min_periods counts the rows, NaN or not.
		if (fn === 'count') {
			out.push(b.end[i] - b.start[i] >= minp ? w.length : null);
			continue;
		}
		if (w.length < minp || !w.length) {
			out.push(null);
			continue;
		}
		if (fn === 'min') out.push(Math.min(...w));
		else if (fn === 'max') out.push(Math.max(...w));
		else {
			const s = [...w].sort((a, c) => a - c);
			const m = s.length >> 1;
			out.push(s.length % 2 ? s[m] : (s[m] + s[m - 1]) / 2);
		}
	}
	return out;
}

// --- exponentially weighted windows ---

/** `ewm(…)`'s settings: the centre of mass pandas derives from span / alpha / com / halflife. */
export interface Ewm {
	com: number;
	adjust: boolean;
	ignoreNa: boolean;
	minp: number;
}

/**
 * `ewm(…).mean()`, pandas' recursion (window_aggregations.ewm): each new value is mixed into the
 * running mean with weight 1 (adjust=False: alpha) against the decayed weight of everything
 * before it. pandas on arm64 is compiled with fused multiply-add, so there its last bit can differ;
 * this is what the browser's Pyodide and x86-64 compute. A halflife goes through exp/log, and V8's
 * Math.exp can be one ulp off libm's, so with halflife= the last bit can differ everywhere.
 */
export function ewmMean(xs: (number | null)[], p: Ewm): (number | null)[] {
	return ewmRun(xs, p).out;
}

/**
 * The weight of every value in each row's mean (each row's weights sum to 1). Follows the same
 * recursion as ewmMean, so NaN rows weigh 0 and, with ignore_na=False, still let the older values
 * decay.
 */
export function ewmWeights(xs: (number | null)[], p: Ewm): number[][] {
	return ewmRun(xs, p, true).weights;
}

function ewmRun(xs: (number | null)[], p: Ewm, track = false) {
	const alpha = 1 / (1 + p.com);
	const oldFactor = 1 - alpha;
	const newWt = p.adjust ? 1 : alpha;
	const out: (number | null)[] = [];
	const weights: number[][] = [];
	if (!xs.length) return { out, weights };
	const val = (x: number | null) => (x === null ? NaN : x);
	let weighted = val(xs[0]);
	let nobs = Number.isNaN(weighted) ? 0 : 1;
	let w: number[] = track ? [nobs ? 1 : 0] : [];
	const push = () => {
		out.push(nobs >= p.minp && !Number.isNaN(weighted) ? weighted + 0 : null);
		if (track) weights.push(Number.isNaN(weighted) ? w.map(() => 0) : [...w]);
	};
	push();
	let oldWt = 1;
	for (let i = 1; i < xs.length; i++) {
		const cur = val(xs[i]);
		const obs = !Number.isNaN(cur);
		if (track) w.push(0);
		if (obs) nobs++;
		if (!Number.isNaN(weighted)) {
			if (obs || !p.ignoreNa) {
				oldWt *= oldFactor;
				if (obs) {
					if (weighted !== cur) {
						weighted = oldWt * weighted + newWt * cur;
						weighted /= oldWt + newWt;
					}
					if (track) {
						const k = oldWt / (oldWt + newWt);
						w = w.map((x) => x * k);
						w[i] = newWt / (oldWt + newWt);
					}
					if (p.adjust) oldWt += newWt;
					else oldWt = 1;
				}
			}
		} else if (obs) {
			weighted = cur;
			if (track) w = w.map((_, j) => (j === i ? 1 : 0));
		}
		push();
	}
	return { out, weights };
}

/** pandas' get_center_of_mass: exactly one of com, span, halflife, alpha. */
export function centerOfMass(o: {
	com: number | null;
	span: number | null;
	halflife: number | null;
	alpha: number | null;
}): number {
	const given = [o.com, o.span, o.halflife, o.alpha].filter((x) => x !== null).length;
	if (given > 1)
		throw runtime('ValueError', 'comass, span, halflife, and alpha are mutually exclusive');
	if (o.com !== null) {
		if (o.com < 0) throw runtime('ValueError', 'comass must satisfy: comass >= 0');
		return o.com;
	}
	if (o.span !== null) {
		if (o.span < 1) throw runtime('ValueError', 'span must satisfy: span >= 1');
		return (o.span - 1) / 2;
	}
	if (o.halflife !== null) {
		if (o.halflife <= 0) throw runtime('ValueError', 'halflife must satisfy: halflife > 0');
		const decay = 1 - Math.exp(Math.log(0.5) / o.halflife);
		return 1 / decay - 1;
	}
	if (o.alpha !== null) {
		if (o.alpha <= 0 || o.alpha > 1)
			throw runtime('ValueError', 'alpha must satisfy: 0 < alpha <= 1');
		return (1 - o.alpha) / o.alpha;
	}
	throw runtime('ValueError', 'Must pass one of comass, span, halflife, or alpha');
}
