import type { TableDef } from './types.ts';
import { readingsWeek } from './readingsWeek.ts';

/*
 * The storyline: Selene Greenhouse, a research greenhouse on the Moon. Grow modules (named after
 * craters) feed the crew; sensors log every module every 10 minutes. Small enough to show whole
 * tables in the visuals, with deliberate edge cases:
 *  - Sensor dropouts: PLA at 06:20 has no temp/humidity, KEP at 06:40 no CO2 (→ co2_ppm becomes
 *    float64 in pandas, a teaching point).
 *  - An outlier: ARI's heater glitch at 06:50 (31.8 °C).
 *  - `taken_at` is text in the CSV: pandas keeps it as strings until you parse it.
 *  - crops: two tomato varieties (value_counts), spinach is never planted (its seeds are still
 *    on the way, see shipments), strawberry has no days_to_harvest (everbearing → float64).
 *  - plantings: several crops per module (ARI, COP, KEP, PLA); plantings 9 and 10 have no
 *    harvests yet (lost rows in an inner merge).
 *  - harvests: several per planting, a kg tie (8.4, for rank), one harvest not graded yet (NaN).
 *  - crew: the commander has no rota row; names and countries with non-ASCII letters.
 *    The Thursday (2041-03-14) rota matches the authors in raw.ts' crew_log.
 *  - rota: wide, one column per weekday (week of Mon 2041-03-11), empty = day off (melt/pivot).
 *  - shipments: mixed units (g, kg, L, pcs), a bool column, three not arrived yet (NaN dates).
 *  - readings_week: generated (readingsWeek.ts), hourly for a week; see that file's edge cases.
 * The messy raw files (no SQL table) are in raw.ts. Tables are listed in dependency order.
 */
export const selene: TableDef[] = [
	{
		name: 'modules',
		description: {
			en: 'The grow modules of the greenhouse.',
			de: 'Die Anbaumodule des Gewächshauses.'
		},
		primaryKey: ['module_id'],
		columns: [
			{ name: 'module_id', type: 'text' },
			{ name: 'name', type: 'text', notNull: true, unique: true },
			{ name: 'zone', type: 'text', notNull: true },
			{ name: 'light', type: 'text', notNull: true },
			{ name: 'area_m2', type: 'decimal', notNull: true },
			{ name: 'opened', type: 'date', notNull: true }
		],
		rows: [
			['TYC', 'Tycho', 'north', 'LED', 42.5, '2039-11-02'],
			['COP', 'Copernicus', 'north', 'LED', 38.0, '2039-11-02'],
			['KEP', 'Kepler', 'south', 'light pipe', 25.0, '2040-04-17'],
			['ARI', 'Aristarchus', 'south', 'LED', 30.5, '2040-04-17'],
			['PLA', 'Plato', 'core', 'light pipe', 18.0, '2040-12-09']
		]
	},
	{
		name: 'readings',
		description: {
			en: 'Sensor log: one row per module every 10 minutes.',
			de: 'Sensorprotokoll: eine Zeile pro Modul alle 10 Minuten.'
		},
		primaryKey: ['reading_id'],
		columns: [
			{ name: 'reading_id', type: 'int' },
			{ name: 'module_id', type: 'text', notNull: true, references: 'modules.module_id' },
			{ name: 'taken_at', type: 'timestamp', notNull: true },
			{ name: 'temp_c', type: 'float' },
			{ name: 'humidity_pct', type: 'float' },
			{ name: 'co2_ppm', type: 'int' }
		],
		rows: [
			[1, 'TYC', '2041-03-14 06:00:00', 21.8, 63.6, 832],
			[2, 'TYC', '2041-03-14 06:10:00', 21.6, 65.1, 809],
			[3, 'TYC', '2041-03-14 06:20:00', 21.7, 65.0, 782],
			[4, 'TYC', '2041-03-14 06:30:00', 22.2, 63.3, 787],
			[5, 'TYC', '2041-03-14 06:40:00', 22.3, 66.3, 789],
			[6, 'TYC', '2041-03-14 06:50:00', 22.2, 65.5, 855],
			[7, 'COP', '2041-03-14 06:00:00', 24.6, 69.6, 938],
			[8, 'COP', '2041-03-14 06:10:00', 24.1, 71.4, 883],
			[9, 'COP', '2041-03-14 06:20:00', 24.3, 68.5, 884],
			[10, 'COP', '2041-03-14 06:30:00', 25.2, 68.7, 906],
			[11, 'COP', '2041-03-14 06:40:00', 25.1, 69.5, 903],
			[12, 'COP', '2041-03-14 06:50:00', 24.5, 68.2, 876],
			[13, 'KEP', '2041-03-14 06:00:00', 19.7, 57.7, 745],
			[14, 'KEP', '2041-03-14 06:10:00', 19.7, 57.8, 743],
			[15, 'KEP', '2041-03-14 06:20:00', 20.1, 58.8, 739],
			[16, 'KEP', '2041-03-14 06:30:00', 19.9, 58.1, 790],
			[17, 'KEP', '2041-03-14 06:40:00', 20.2, 57.2, null],
			[18, 'KEP', '2041-03-14 06:50:00', 19.5, 57.7, 780],
			[19, 'ARI', '2041-03-14 06:00:00', 25.6, 74.0, 973],
			[20, 'ARI', '2041-03-14 06:10:00', 26.3, 75.1, 1015],
			[21, 'ARI', '2041-03-14 06:20:00', 26.7, 73.3, 1025],
			[22, 'ARI', '2041-03-14 06:30:00', 26.4, 74.3, 1006],
			[23, 'ARI', '2041-03-14 06:40:00', 26.8, 75.8, 1007],
			[24, 'ARI', '2041-03-14 06:50:00', 31.8, 72.2, 1026],
			[25, 'PLA', '2041-03-14 06:00:00', 21.2, 64.0, 875],
			[26, 'PLA', '2041-03-14 06:10:00', 20.8, 61.5, 863],
			[27, 'PLA', '2041-03-14 06:20:00', null, null, 823],
			[28, 'PLA', '2041-03-14 06:30:00', 20.8, 60.2, 871],
			[29, 'PLA', '2041-03-14 06:40:00', 21.0, 61.0, 841],
			[30, 'PLA', '2041-03-14 06:50:00', 21.9, 60.3, 845]
		]
	},
	{
		name: 'crops',
		description: {
			en: 'The crops the greenhouse can grow, with their ideal temperature range.',
			de: 'Die Pflanzen, die das Gewächshaus anbauen kann, mit ihrem idealen Temperaturbereich.'
		},
		primaryKey: ['crop_id'],
		columns: [
			{ name: 'crop_id', type: 'int' },
			{ name: 'species', type: 'text', notNull: true },
			{ name: 'variety', type: 'text', notNull: true },
			{ name: 'days_to_harvest', type: 'int' },
			{ name: 'temp_min_c', type: 'float', notNull: true },
			{ name: 'temp_max_c', type: 'float', notNull: true }
		],
		rows: [
			[1, 'tomato', 'Lunar Red', 75, 21.0, 27.0],
			[2, 'lettuce', 'Butterhead', 45, 15.0, 21.0],
			[3, 'potato', 'Regolith Gold', 100, 15.0, 22.0],
			[4, 'spinach', 'Bloomsdale', 40, 12.0, 20.0],
			[5, 'soybean', 'Tycho Early', 90, 20.0, 28.0],
			[6, 'strawberry', 'Albion', null, 18.0, 25.0],
			[7, 'basil', 'Genovese', 30, 20.0, 27.0],
			[8, 'tomato', 'Micro Tom (dwarf)', 60, 20.0, 26.0]
		]
	},
	{
		name: 'plantings',
		description: {
			en: 'Which crop was sown in which module, when, and how many plants.',
			de: 'Welche Pflanze wann in welchem Modul gesät wurde, und wie viele Pflanzen.'
		},
		primaryKey: ['planting_id'],
		columns: [
			{ name: 'planting_id', type: 'int' },
			{ name: 'crop_id', type: 'int', notNull: true, references: 'crops.crop_id' },
			{ name: 'module_id', type: 'text', notNull: true, references: 'modules.module_id' },
			{ name: 'sown', type: 'date', notNull: true },
			{ name: 'plants', type: 'int', notNull: true }
		],
		rows: [
			[1, 1, 'ARI', '2040-12-20', 24],
			[2, 8, 'ARI', '2041-01-05', 30],
			[3, 2, 'KEP', '2041-01-10', 60],
			[4, 2, 'PLA', '2041-01-24', 40],
			[5, 3, 'TYC', '2040-11-28', 50],
			[6, 5, 'COP', '2040-12-12', 80],
			[7, 7, 'COP', '2041-02-01', 36],
			[8, 6, 'PLA', '2041-01-15', 20],
			[9, 1, 'COP', '2041-02-20', 24],
			[10, 3, 'KEP', '2041-03-01', 40]
		]
	},
	{
		name: 'harvests',
		description: {
			en: 'Every harvest: which planting, when, how many kg and the quality grade (A/B/C).',
			de: 'Jede Ernte: welche Pflanzung, wann, wie viele kg und die Güteklasse (A/B/C).'
		},
		primaryKey: ['harvest_id'],
		columns: [
			{ name: 'harvest_id', type: 'int' },
			{ name: 'planting_id', type: 'int', notNull: true, references: 'plantings.planting_id' },
			{ name: 'harvested', type: 'date', notNull: true },
			{ name: 'kg', type: 'decimal', notNull: true },
			{ name: 'grade', type: 'text' }
		],
		rows: [
			[1, 3, '2041-02-24', 9.6, 'A'],
			[2, 7, '2041-03-03', 1.2, 'A'],
			[3, 1, '2041-03-05', 14.8, 'B'],
			[4, 3, '2041-03-06', 8.4, 'A'],
			[5, 2, '2041-03-07', 5.5, 'A'],
			[6, 5, '2041-03-08', 41.0, 'B'],
			[7, 4, '2041-03-09', 6.2, 'B'],
			[8, 8, '2041-03-10', 2.4, 'A'],
			[9, 7, '2041-03-10', 1.4, 'B'],
			[10, 1, '2041-03-11', 12.6, 'A'],
			[11, 3, '2041-03-12', 8.4, 'C'],
			[12, 6, '2041-03-12', 22.5, 'B'],
			[13, 2, '2041-03-13', 4.9, 'C'],
			[14, 8, '2041-03-13', 1.9, null],
			[15, 4, '2041-03-14', 5.8, 'A']
		]
	},
	{
		name: 'crew',
		description: {
			en: 'The crew of the greenhouse.',
			de: 'Die Crew des Gewächshauses.'
		},
		primaryKey: ['crew_id'],
		columns: [
			{ name: 'crew_id', type: 'int' },
			{ name: 'name', type: 'text', notNull: true },
			{ name: 'role', type: 'text', notNull: true },
			{ name: 'home_country', type: 'text', notNull: true },
			{ name: 'arrived', type: 'date', notNull: true }
		],
		rows: [
			[1, 'Ayla Demir', 'commander', 'Türkiye', '2040-09-01'],
			[2, 'Kenji Watanabe', 'botanist', 'Japan', '2040-09-01'],
			[3, 'Lucía Ferreira', 'botanist', 'Brazil', '2040-11-15'],
			[4, 'Wanjiru Kamau', 'engineer', 'Kenya', '2040-11-15'],
			[5, 'Jonas Becker', 'engineer', 'Germany', '2041-01-20'],
			[6, 'Priya Nair', 'nutritionist', 'India', '2041-03-02']
		]
	},
	{
		name: 'rota',
		description: {
			en: 'Who tends which module in the week of 11 March 2041: one column per day, empty = day off.',
			de: 'Wer in der Woche ab 11. März 2041 welches Modul betreut: eine Spalte pro Tag, leer = frei.'
		},
		primaryKey: ['crew_id'],
		columns: [
			{ name: 'crew_id', type: 'int', references: 'crew.crew_id' },
			{ name: 'shift', type: 'text', notNull: true },
			{ name: 'mon', type: 'text' },
			{ name: 'tue', type: 'text' },
			{ name: 'wed', type: 'text' },
			{ name: 'thu', type: 'text' },
			{ name: 'fri', type: 'text' },
			{ name: 'sat', type: 'text' },
			{ name: 'sun', type: 'text' }
		],
		rows: [
			[2, 'early', 'TYC', 'TYC', 'ARI', 'TYC', null, 'TYC', null],
			[3, 'late', 'KEP', 'PLA', 'PLA', null, 'KEP', 'KEP', null],
			[4, 'early', null, 'COP', 'COP', 'ARI', 'TYC', null, 'ARI'],
			[5, 'early', 'ARI', null, 'KEP', 'KEP', 'PLA', null, 'COP'],
			[6, 'early', 'PLA', 'KEP', null, 'PLA', 'COP', 'ARI', null]
		]
	},
	{
		name: 'shipments',
		description: {
			en: 'Supplies from Earth: item, quantity and unit, expected and actual arrival.',
			de: 'Lieferungen von der Erde: Artikel, Menge und Einheit, erwartete und tatsächliche Ankunft.'
		},
		primaryKey: ['shipment_id'],
		columns: [
			{ name: 'shipment_id', type: 'int' },
			{ name: 'item', type: 'text', notNull: true },
			{ name: 'quantity', type: 'float', notNull: true },
			{ name: 'unit', type: 'text', notNull: true },
			{ name: 'perishable', type: 'bool', notNull: true },
			{ name: 'eta', type: 'date', notNull: true },
			{ name: 'arrived', type: 'date' }
		],
		rows: [
			[1, 'nutrient concentrate', 40, 'L', false, '2041-02-10', '2041-02-11'],
			[2, 'seed pack: lettuce', 120, 'g', false, '2041-02-10', '2041-02-11'],
			[3, 'CO2 cartridges', 12, 'pcs', false, '2041-02-24', '2041-02-27'],
			[4, 'LED panel', 4, 'pcs', false, '2041-03-03', '2041-03-03'],
			[5, 'fresh cheese', 3.5, 'kg', true, '2041-03-03', '2041-03-03'],
			[6, 'potassium nitrate', 25, 'kg', false, '2041-03-17', null],
			[7, 'seed pack: spinach', 80, 'g', false, '2041-03-17', null],
			[8, 'yeast', 500, 'g', true, '2041-03-17', null]
		]
	},
	readingsWeek
];
