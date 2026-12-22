import { describe, expect, it } from 'vitest';
import { selene } from './selene.ts';
import { READINGS_0600 } from './readingsWeek.ts';
import { datasetCsv } from './index.ts';
import { toCsv } from './csv.ts';
import { createTable } from './render.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';

describe('Selene dataset', () => {
	it('has rows that fit the columns, unique primary keys and valid foreign keys', () => {
		const byName = new Map(selene.map((t) => [t.name, t]));
		for (const t of selene) {
			for (const row of t.rows) expect(row, t.name).toHaveLength(t.columns.length);
			const pk = t.primaryKey.map((k) => t.columns.findIndex((c) => c.name === k));
			const keys = t.rows.map((r) => JSON.stringify(pk.map((i) => r[i])));
			expect(new Set(keys).size, `${t.name} primary key`).toBe(keys.length);
			t.columns.forEach((c, i) => {
				if (!c.references) return;
				const [refName, refCol] = c.references.split('.');
				const ref = byName.get(refName)!;
				const j = ref.columns.findIndex((rc) => rc.name === refCol);
				const known = new Set(ref.rows.map((r) => r[j]));
				for (const row of t.rows)
					if (row[i] !== null) expect(known, `${t.name}.${c.name}`).toContain(row[i]);
			});
		}
	});

	it('renders CSV with empty fields for NULL and quotes where needed', () => {
		const csv = toCsv({
			name: 't',
			description: { en: '', de: '' },
			primaryKey: ['a'],
			columns: [
				{ name: 'a', type: 'int' },
				{ name: 'b', type: 'text' }
			],
			rows: [
				[1, 'x, "y"'],
				[2, null]
			]
		});
		expect(csv).toBe('a,b\n1,"x, ""y"""\n2,\n');
	});

	it('writes whole floats with ".0", so float columns stay float64', () => {
		expect(datasetCsv()['crops.csv']).toContain('1,tomato,Lunar Red,75,21.0,27.0\n');
	});

	it('readings_week matches readings at 2041-03-14 06:00', () => {
		const readings = selene.find((t) => t.name === 'readings')!;
		const week = selene.find((t) => t.name === 'readings_week')!;
		for (const [m, values] of Object.entries(READINGS_0600)) {
			const r = readings.rows.find((x) => x[1] === m && x[2] === '2041-03-14 06:00:00')!;
			const w = week.rows.find((x) => x[0] === m && x[1] === '2041-03-14 06:00:00')!;
			expect(r.slice(3), m).toEqual(values);
			expect(w.slice(2), m).toEqual(values);
		}
		expect(week.rows).toHaveLength(7 * 24 * 5 - 3);
	});

	it('renders SQL types per dialect', () => {
		const readings = selene.find((t) => t.name === 'readings')!;
		expect(createTable(readings, 'postgres')).toContain('taken_at TIMESTAMP NOT NULL');
		expect(createTable(readings, 'mysql')).toContain('taken_at DATETIME NOT NULL');
		expect(createTable(readings, 'sqlite')).toContain('temp_c REAL');
	});
});

describe.skipIf(!hasVenvPython())('Selene dataset in pandas (.venv)', () => {
	it('reads every CSV with the expected shape', () => {
		const code = [
			'import pandas as pd',
			...selene.map((t) => `print("${t.name}", pd.read_csv("${t.name}.csv").shape)`)
		].join('\n');
		const out = runSnippet(code);
		for (const t of selene)
			expect(out).toContain(`${t.name} (${t.rows.length}, ${t.columns.length})`);
	});

	// How pandas reads each file is a teaching point (int → float64 through NaN, dates as str,
	// "n/a" as NaN), so it is pinned here. A change means the module texts need a look.
	it('reads every file with the pinned dtypes', () => {
		const expected: Record<string, Record<string, string>> = {
			'modules.csv': {
				module_id: 'str',
				name: 'str',
				zone: 'str',
				light: 'str',
				area_m2: 'float64',
				opened: 'str'
			},
			'readings.csv': {
				reading_id: 'int64',
				module_id: 'str',
				taken_at: 'str',
				temp_c: 'float64',
				humidity_pct: 'float64',
				co2_ppm: 'float64'
			},
			'crops.csv': {
				crop_id: 'int64',
				species: 'str',
				variety: 'str',
				days_to_harvest: 'float64',
				temp_min_c: 'float64',
				temp_max_c: 'float64'
			},
			'plantings.csv': {
				planting_id: 'int64',
				crop_id: 'int64',
				module_id: 'str',
				sown: 'str',
				plants: 'int64'
			},
			'harvests.csv': {
				harvest_id: 'int64',
				planting_id: 'int64',
				harvested: 'str',
				kg: 'float64',
				grade: 'str'
			},
			'crew.csv': {
				crew_id: 'int64',
				name: 'str',
				role: 'str',
				home_country: 'str',
				arrived: 'str'
			},
			'rota.csv': {
				crew_id: 'int64',
				shift: 'str',
				mon: 'str',
				tue: 'str',
				wed: 'str',
				thu: 'str',
				fri: 'str',
				sat: 'str',
				sun: 'str'
			},
			'shipments.csv': {
				shipment_id: 'int64',
				item: 'str',
				quantity: 'float64',
				unit: 'str',
				perishable: 'bool',
				eta: 'str',
				arrived: 'str'
			},
			'readings_week.csv': {
				module_id: 'str',
				taken_at: 'str',
				temp_c: 'float64',
				humidity_pct: 'float64',
				co2_ppm: 'float64'
			},
			'earth_manifest.csv': {
				'Shipment No': 'str',
				Item: 'str',
				Qty: 'str',
				Shipped: 'str',
				Notes: 'str'
			},
			'crew_log.csv': { logged_at: 'str', author: 'str', entry: 'str' }
		};
		expect(Object.keys(expected).sort()).toEqual(Object.keys(datasetCsv()).sort());
		const code = [
			'import json, pandas as pd',
			`files = ${JSON.stringify(Object.keys(expected))}`,
			'print(json.dumps({f: pd.read_csv(f).dtypes.astype(str).to_dict() for f in files}))'
		].join('\n');
		expect(JSON.parse(runSnippet(code))).toEqual(expected);
	});

	it('reads the raw files with their snags intact', () => {
		const out = runSnippet(
			[
				'import pandas as pd',
				'm = pd.read_csv("earth_manifest.csv")',
				'print(m.shape, m["Shipped"].isna().sum(), m.duplicated().sum())',
				'print(m["Item"].str.strip().str.lower().duplicated().sum())',
				'print(repr(m.loc[5, "Notes"]))',
				'w = pd.read_csv("readings_week.csv")',
				'print(w.isna().sum().to_dict())'
			].join('\n')
		);
		expect(out).toBe(
			[
				'(7, 5) 1 0', // "n/a" → NaN; no exact duplicate row…
				'1', // …until the item names are cleaned
				"'size M, size L'",
				"{'module_id': 0, 'taken_at': 0, 'temp_c': 2, 'humidity_pct': 2, 'co2_ppm': 1}",
				''
			].join('\n')
		);
	});
});
