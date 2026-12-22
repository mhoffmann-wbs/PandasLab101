import type { TableDef } from './types.ts';

/*
 * The storyline: Selene Greenhouse, a research greenhouse on the Moon. Grow modules (named after
 * craters) feed the crew; sensors log every module every 10 minutes. Small enough to show whole
 * tables in the visuals, with deliberate edge cases:
 *  - Sensor dropouts: PLA at 06:20 has no temp/humidity, KEP at 06:40 no CO2 (→ co2_ppm becomes
 *    float64 in pandas, a teaching point).
 *  - An outlier: ARI's heater glitch at 06:50 (31.8 °C).
 *  - `taken_at` is text in the CSV: pandas keeps it as strings until you parse it.
 * Phase 0 ships modules + readings; PLAN.md lists the tables still to come (crops, plantings,
 * harvests, crew, rota, shipments, messy raw files). Tables are listed in dependency order.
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
	}
];
