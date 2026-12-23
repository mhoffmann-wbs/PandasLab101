// Chapter 0 missions: Series and DataFrames.
import type { Mission } from './types.ts';

const setup = `import pandas as pd`;

const seedOrder: Mission = {
	id: 'frames-seed-order',
	chapter: 'frames',
	title: { en: 'Seed order', de: 'Saatgut-Bestellung' },
	story: {
		en: `Priya wrote the next seed order for Earth by hand: 120 g of lettuce seeds, 80 g of spinach and 40 g of basil. The lettuce comes in 2 packs, the spinach in 1 and the basil in 3. Before anyone types it into the shipping form, she wants it as pandas objects.

First put the grams into a Series, with the crop names as its index. Then build the whole order as a table with one row per crop.`,
		de: `Priya hat die nächste Saatgut-Bestellung für die Erde von Hand aufgeschrieben: 120 g Salatsamen, 80 g Spinat und 40 g Basilikum. Der Salat kommt in 2 Packungen, der Spinat in 1 und das Basilikum in 3. Bevor jemand das ins Bestellformular tippt, will sie es als pandas-Objekte haben.

Pack zuerst die Gramm in eine Series, mit den Pflanzennamen als Index. Baue dann die ganze Bestellung als Tabelle mit einer Zeile pro Pflanze.`
	},
	setup,
	start: `${setup}\n\n# lettuce: 120 g, 2 packs; spinach: 80 g, 1 pack; basil: 40 g, 3 packs\npd.Series({"lettuce": 120})\n`,
	goals: [
		{
			id: 'grams',
			label: {
				en: 'A Series with the grams per seed pack: 120, 80 and 40, with the crop names `lettuce`, `spinach` and `basil` as the index',
				de: 'Eine Series mit den Gramm pro Saatgut-Packung: 120, 80 und 40, mit den Pflanzennamen `lettuce`, `spinach` und `basil` als Index'
			},
			solution: `pd.Series({"lettuce": 120, "spinach": 80, "basil": 40})`,
			index: true
		},
		{
			id: 'order',
			label: {
				en: 'A DataFrame with the columns `crop`, `grams` and `packs` and one row per crop (lettuce, spinach, basil); `grams` and `packs` are whole numbers (int64)',
				de: 'Ein DataFrame mit den Spalten `crop`, `grams` und `packs` und einer Zeile pro Pflanze (lettuce, spinach, basil); `grams` und `packs` sind ganze Zahlen (int64)'
			},
			solution: `pd.DataFrame({"crop": ["lettuce", "spinach", "basil"], "grams": [120, 80, 40], "packs": [2, 1, 3]})`,
			dtypes: true
		}
	],
	hints: [
		{
			en: 'A dict turns into a Series: its keys become the index, its values the data.',
			de: 'Ein Dict wird zur Series: Die Schlüssel werden der Index, die Werte die Daten.'
		},
		{
			en: "`pd.DataFrame` also takes a dict. Each key is a column name, each value a list with that column's values.",
			de: '`pd.DataFrame` nimmt ebenfalls ein Dict. Jeder Schlüssel ist ein Spaltenname, jeder Wert eine Liste mit den Werten dieser Spalte.'
		},
		{
			en: 'All three lists need the same length, and the nth entry of each list belongs to the same row. Whole numbers in the lists give int64 columns.',
			de: 'Alle drei Listen brauchen die gleiche Länge, und der n-te Eintrag jeder Liste gehört zur selben Zeile. Ganze Zahlen in den Listen ergeben int64-Spalten.'
		},
		{
			en: '`pd.DataFrame({"crop": ["lettuce", "spinach", "basil"], "grams": [120, 80, 40], "packs": [2, 1, 3]})`',
			de: '`pd.DataFrame({"crop": ["lettuce", "spinach", "basil"], "grams": [120, 80, 40], "packs": [2, 1, 3]})`'
		}
	],
	success: {
		en: 'The order is in pandas now. The same three numbers appear twice: as a Series, where the crops are the index, and as a DataFrame, where they are an ordinary column and the index is just 0, 1, 2.',
		de: 'Die Bestellung steckt jetzt in pandas. Dieselben drei Zahlen erscheinen zweimal: als Series, in der die Pflanzen der Index sind, und als DataFrame, in dem sie eine gewöhnliche Spalte sind und der Index nur 0, 1, 2 ist.'
	}
};

export default [seedOrder];
