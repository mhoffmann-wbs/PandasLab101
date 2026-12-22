import type { Cell } from '#lib/sql/types.ts';
import type { TableDef } from './types.ts';

/*
 * readings_week: one row per module every hour for the week 2041-03-08 00:00 to 2041-03-14 23:00
 * (lunar base time = UTC), for the time-series chapter, which needs more rows than the visuals
 * can show. Generated deterministically (seeded PRNG), so the CSV, the SQL and the tests always
 * agree. Rows are in logger order: every module per timestamp, then the next hour.
 * Edge cases:
 *  - Lights are on 06:00–21:59: temperature rises and CO2 falls during the day (a daily cycle
 *    for resample/rolling).
 *  - KEP's logger was offline 2041-03-11 13:00–15:00: those 3 rows are missing (837 rows, not
 *    840), so resample shows the gap and shift/diff jump over it.
 *  - Dropouts as NaN: PLA temp + humidity at 2041-03-10 09:00 and 2041-03-13 17:00, KEP CO2 at
 *    2041-03-12 20:00 (co2_ppm becomes float64).
 *  - ARI's heater spike at 2041-03-12 03:00 (33.1 °C), an outlier for rolling medians.
 *  - 2041-03-14 06:00 holds the same values as the 06:00 rows of `readings` (checked in a test).
 */

const MODULES = ['TYC', 'COP', 'KEP', 'ARI', 'PLA'] as const;
type Mod = (typeof MODULES)[number];

/** Night temperature, the day-time rise, humidity and night CO2 per module. */
const BASE: Record<Mod, { temp: number; rise: number; hum: number; co2: number }> = {
	TYC: { temp: 21.0, rise: 1.2, hum: 65, co2: 860 },
	COP: { temp: 23.6, rise: 1.1, hum: 69, co2: 950 },
	KEP: { temp: 19.0, rise: 0.8, hum: 58, co2: 800 },
	ARI: { temp: 25.3, rise: 1.3, hum: 74, co2: 1050 },
	PLA: { temp: 20.2, rise: 0.9, hum: 62, co2: 900 }
};

/** The 06:00 rows of `readings` (2041-03-14): temp_c, humidity_pct, co2_ppm. */
export const READINGS_0600: Record<Mod, [number, number, number]> = {
	TYC: [21.8, 63.6, 832],
	COP: [24.6, 69.6, 938],
	KEP: [19.7, 57.7, 745],
	ARI: [25.6, 74.0, 973],
	PLA: [21.2, 64.0, 875]
};

const MISSING_ROWS = new Set(['KEP 2041-03-11 13', 'KEP 2041-03-11 14', 'KEP 2041-03-11 15']);
const NO_TEMP = new Set(['PLA 2041-03-10 09', 'PLA 2041-03-13 17']);
const NO_CO2 = new Set(['KEP 2041-03-12 20']);
const SPIKES: Record<string, number> = { 'ARI 2041-03-12 03': 33.1 };

/** mulberry32: a small seeded PRNG, so every build produces the same rows. */
function prng(seed: number): () => number {
	let a = seed;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const round1 = (x: number) => Math.round(x * 10) / 10;
const pad = (n: number) => String(n).padStart(2, '0');

function generate(): Cell[][] {
	const rand = prng(2041);
	const noise = (size: number) => (rand() - 0.5) * 2 * size;
	const rows: Cell[][] = [];
	for (let day = 8; day <= 14; day++) {
		for (let hour = 0; hour < 24; hour++) {
			const date = `2041-03-${pad(day)}`;
			const lit = hour >= 6 && hour < 22;
			for (const m of MODULES) {
				const b = BASE[m];
				// Draw the noise for every slot, even skipped ones, so one edge case never shifts the rest.
				const t = round1(b.temp + (lit ? b.rise : 0) + noise(0.3));
				const h = round1(b.hum + (lit ? -1.5 : 1) + noise(1.2));
				const c = Math.round(b.co2 + (lit ? -70 : 40) + noise(25));
				const key = `${m} ${date} ${pad(hour)}`;
				if (MISSING_ROWS.has(key)) continue;
				let row: Cell[] = [m, `${date} ${pad(hour)}:00:00`, t, h, c];
				if (day === 14 && hour === 6) row = [m, row[1], ...READINGS_0600[m]];
				if (key in SPIKES) row[2] = SPIKES[key];
				if (NO_TEMP.has(key)) row[2] = row[3] = null;
				if (NO_CO2.has(key)) row[4] = null;
				rows.push(row);
			}
		}
	}
	return rows;
}

export const readingsWeek: TableDef = {
	name: 'readings_week',
	description: {
		en: 'A week of hourly sensor readings per module (for time series).',
		de: 'Eine Woche stündlicher Sensorwerte pro Modul (für Zeitreihen).'
	},
	primaryKey: ['module_id', 'taken_at'],
	columns: [
		{ name: 'module_id', type: 'text', references: 'modules.module_id' },
		{ name: 'taken_at', type: 'timestamp' },
		{ name: 'temp_c', type: 'float' },
		{ name: 'humidity_pct', type: 'float' },
		{ name: 'co2_ppm', type: 'int' }
	],
	rows: generate()
};
