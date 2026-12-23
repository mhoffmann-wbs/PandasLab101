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

const tanksSetup = `import pandas as pd

litres = {"A": 40, "B": 25.5, "C": 12, "D": 33}
ph = {"A": 5.8, "B": 6.1, "C": 5.9}`;

const nutrientTanks: Mission = {
	id: 'frames-nutrient-tanks',
	chapter: 'frames',
	title: { en: 'Nutrient tanks', de: 'Nährlösungstanks' },
	story: {
		en: `Jonas checks the four nutrient tanks A to D. He wrote down the litres left in each tank in the dict \`litres\`. The pH meter was only dipped into three of them, so \`ph\` has no entry for tank D.

First put the litres into a Series, with the tank letters as its index. Then combine both measurements into one table, one row per tank and one column per measurement. Last, he wants to know which tanks hold less than 30 litres: the litres of just those tanks, as a Series.`,
		de: `Jonas kontrolliert die vier Nährlösungstanks A bis D. Die Restmenge in Litern hat er im Dict \`litres\` notiert. Das pH-Messgerät wurde nur in drei Tanks getaucht, deshalb hat \`ph\` keinen Eintrag für Tank D.

Pack zuerst die Liter in eine Series, mit den Tank-Buchstaben als Index. Fasse dann beide Messungen in einer Tabelle zusammen, eine Zeile pro Tank und eine Spalte pro Messung. Zuletzt will er wissen, welche Tanks weniger als 30 Liter enthalten: die Liter nur dieser Tanks, als Series.`
	},
	setup: tanksSetup,
	start: `${tanksSetup}\n\n# the pH values as a first look\npd.Series(ph)\n`,
	goals: [
		{
			id: 'series',
			label: {
				en: 'A Series with the litres of tanks A to D, with the tank letters as the index',
				de: 'Eine Series mit den Litern der Tanks A bis D, mit den Tank-Buchstaben als Index'
			},
			solution: `pd.Series(litres)`,
			index: true
		},
		{
			id: 'table',
			label: {
				en: 'A DataFrame with the columns `litres` and `ph`, one row per tank A to D (the tank letters as the index)',
				de: 'Ein DataFrame mit den Spalten `litres` und `ph`, eine Zeile pro Tank A bis D (die Tank-Buchstaben als Index)'
			},
			solution: `pd.DataFrame({"litres": litres, "ph": ph})`,
			index: true
		},
		{
			id: 'low',
			label: {
				en: 'The litres of the tanks with less than 30 litres, as a Series with the tank letters',
				de: 'Die Liter der Tanks mit weniger als 30 Litern, als Series mit den Tank-Buchstaben'
			},
			solution: `tank_litres = pd.Series(litres)
tank_litres[tank_litres < 30]`,
			index: true
		}
	],
	hints: [
		{
			en: '`pd.Series(litres)` turns the dict into a Series: the keys become the index.',
			de: '`pd.Series(litres)` macht aus dem Dict eine Series: Die Schlüssel werden der Index.'
		},
		{
			en: 'A DataFrame can be built from a dict of dicts: each outer key is a column, and the inner keys are the row labels. pandas lines the rows up by label, not by position.',
			de: 'Ein DataFrame lässt sich aus einem Dict von Dicts bauen: Jeder äußere Schlüssel ist eine Spalte, die inneren Schlüssel sind die Zeilenlabels. pandas richtet die Zeilen nach Label aus, nicht nach Position.'
		},
		{
			en: 'A tank without a pH value becomes a row with `NaN`, it is not dropped. For the last goal, a comparison like `tank_litres < 30` gives a mask you can put in `[...]`.',
			de: 'Ein Tank ohne pH-Wert wird zur Zeile mit `NaN`, er fällt nicht weg. Für das letzte Ziel ergibt ein Vergleich wie `tank_litres < 30` eine Maske, die du in `[...]` setzen kannst.'
		},
		{
			en: '`pd.DataFrame({"litres": litres, "ph": ph})`, and `s = pd.Series(litres)` followed by `s[s < 30]`',
			de: '`pd.DataFrame({"litres": litres, "ph": ph})`, und `s = pd.Series(litres)` gefolgt von `s[s < 30]`'
		}
	],
	success: {
		en: 'Tank D is in the table with a `NaN` in `ph`: the two dicts were joined by their keys, and a key missing on one side leaves a gap. The litres are `float64` although two of them were whole numbers, because 25.5 forces the whole column to float. Only B (25.5) and C (12.0) are below 30 litres.',
		de: 'Tank D steht mit einem `NaN` in `ph` in der Tabelle: Die beiden Dicts wurden über ihre Schlüssel zusammengeführt, und ein Schlüssel, der auf einer Seite fehlt, hinterlässt eine Lücke. Die Liter sind `float64`, obwohl zwei davon ganze Zahlen waren, weil 25,5 die ganze Spalte zu Float macht. Nur B (25,5) und C (12,0) liegen unter 30 Litern.'
	}
};
export default [seedOrder, nutrientTanks];
