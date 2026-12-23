// Chapter 1 missions: reading files.
import type { Mission } from './types.ts';

const lookSetup = `import pandas as pd

crops = pd.read_csv("crops.csv")
harvests = pd.read_csv("harvests.csv")`;

const firstLook: Mission = {
	id: 'reading-first-look',
	chapter: 'reading',
	title: { en: 'First look', de: 'Erster Blick' },
	story: {
		en: `Priya has just arrived and wants to know what the greenhouse grows and what it yields. Start with the variety list: how many varieties does each species have? Then check how long the logger's hourly log of the week is, and last get the key numbers of the harvest weights.`,
		de: `Priya ist gerade erst angekommen und will wissen, was das Gewächshaus anbaut und was es erntet. Fang mit der Sortenliste an: Wie viele Sorten hat jede Art? Prüf dann, wie lang das stündliche Log der Woche ist, und hol zuletzt die Kennzahlen der Erntegewichte.`
	},
	setup: lookSetup,
	start: `${lookSetup}\n\ncrops.head()\n`,
	goals: [
		{
			id: 'species',
			label: {
				en: 'How many varieties each species has in `crops`, the species with the most varieties first',
				de: 'Wie viele Sorten jede Art in `crops` hat, die Art mit den meisten Sorten zuerst'
			},
			solution: `crops["species"].value_counts()`
		},
		{
			id: 'week',
			label: {
				en: 'The number of rows in `readings_week.csv`, the hourly log of the week (a single number)',
				de: 'Die Anzahl der Zeilen in `readings_week.csv`, dem stündlichen Log der Woche (eine einzelne Zahl)'
			},
			solution: `len(pd.read_csv("readings_week.csv"))`
		},
		{
			id: 'kg',
			label: {
				en: 'The summary statistics of the column `kg` in `harvests` (count, mean, std, min, quartiles, max)',
				de: 'Die Kennzahlen der Spalte `kg` in `harvests` (count, mean, std, min, Quartile, max)'
			},
			solution: `harvests["kg"].describe()`
		}
	],
	hints: [
		{
			en: 'Pick one column with `crops["species"]`. A method on it counts how often each value occurs.',
			de: 'Wähle eine Spalte mit `crops["species"]`. Eine Methode darauf zählt, wie oft jeder Wert vorkommt.'
		},
		{
			en: 'Read the file with `pd.read_csv("readings_week.csv")`. `len()` of a DataFrame is its number of rows.',
			de: 'Lies die Datei mit `pd.read_csv("readings_week.csv")`. `len()` eines DataFrames ist die Zahl seiner Zeilen.'
		},
		{
			en: '`describe()` on a column gives count, mean, std, min, the quartiles and max in one go.',
			de: '`describe()` auf einer Spalte liefert count, mean, std, min, die Quartile und max in einem Schritt.'
		},
		{
			en: '`crops["species"].value_counts()`, `len(pd.read_csv("readings_week.csv"))` and `harvests["kg"].describe()`',
			de: '`crops["species"].value_counts()`, `len(pd.read_csv("readings_week.csv"))` und `harvests["kg"].describe()`'
		}
	],
	success: {
		en: 'Tomato is the only species with two varieties. The week has 837 rows, not the 840 you would expect for 7 days of 24 hours at 5 modules: the Kepler logger missed 3 hours, so some hours are simply absent. And the heaviest harvest of 41.0 kg (the Tycho potatoes) pulls the mean up to about 9.77 kg, well above a typical harvest.',
		de: 'Tomate ist die einzige Art mit zwei Sorten. Die Woche hat 837 Zeilen statt der erwarteten 840 (7 Tage mal 24 Stunden mal 5 Module): Der Logger in Kepler hat 3 Stunden verpasst, einige Stunden fehlen also schlicht. Und die schwerste Ernte mit 41,0 kg (die Kartoffeln aus Tycho) zieht den Mittelwert auf etwa 9,77 kg hoch, deutlich über eine typische Ernte.'
	}
};

const filesSetup = `import pandas as pd`;

const shipmentFiles: Mission = {
	id: 'reading-shipment-files',
	chapter: 'reading',
	title: { en: 'Shipment files', de: 'Lieferdateien' },
	story: {
		en: `Jonas keeps the shipment list for the supply runs. Dates in a CSV are just text until you say otherwise, so first read the shipments with the planned and the actual arrival as real dates. For a quick plot he needs only two columns of the readings. And the manifest from Earth writes "n/a" and "unknown" where something is not known; pandas should treat these as missing values.`,
		de: `Jonas führt die Lieferliste für die Versorgungsflüge. Daten in einer CSV sind nur Text, solange du nichts anderes sagst. Lies also zuerst die Lieferungen so ein, dass geplante und tatsächliche Ankunft echte Datumswerte sind. Für ein schnelles Diagramm braucht er nur zwei Spalten der Messungen. Und das Manifest von der Erde schreibt „n/a“ und „unknown“, wo etwas nicht bekannt ist; pandas soll das als fehlende Werte behandeln.`
	},
	setup: filesSetup,
	start: `${filesSetup}\n\npd.read_csv("shipments.csv").head()\n`,
	goals: [
		{
			id: 'dates',
			label: {
				en: 'All columns of `shipments.csv`, with `eta` and `arrived` read as datetime columns (datetime64)',
				de: 'Alle Spalten von `shipments.csv`, wobei `eta` und `arrived` als Datumsspalten (datetime64) gelesen werden'
			},
			solution: `pd.read_csv("shipments.csv", parse_dates=["eta", "arrived"])`,
			dtypes: true
		},
		{
			id: 'columns',
			label: {
				en: 'Only the columns `module_id` and `temp_c` of `readings.csv`, all rows',
				de: 'Nur die Spalten `module_id` und `temp_c` aus `readings.csv`, alle Zeilen'
			},
			solution: `pd.read_csv("readings.csv", usecols=["module_id", "temp_c"])`
		},
		{
			id: 'missing',
			label: {
				en: 'All of `earth_manifest.csv`, where the texts "n/a" and "unknown" are read as missing values (NaN)',
				de: 'Ganz `earth_manifest.csv`, wobei die Texte „n/a“ und „unknown“ als fehlende Werte (NaN) gelesen werden'
			},
			solution: `pd.read_csv("earth_manifest.csv", na_values=["n/a", "unknown"])`
		}
	],
	hints: [
		{
			en: '`pd.read_csv` has an argument for each of these jobs; look for the ones that start with `parse_`, `use` and `na_`.',
			de: '`pd.read_csv` hat für jede dieser Aufgaben ein eigenes Argument; such die, die mit `parse_`, `use` und `na_` beginnen.'
		},
		{
			en: 'All three take a list: `parse_dates` the date columns, `usecols` the columns to keep, `na_values` the extra texts that mean "missing".',
			de: 'Alle drei nehmen eine Liste: `parse_dates` die Datumsspalten, `usecols` die Spalten, die bleiben, `na_values` die zusätzlichen Texte für „fehlt“.'
		},
		{
			en: 'Example: `pd.read_csv("shipments.csv", parse_dates=["eta", "arrived"])`. Then check `.dtypes`.',
			de: 'Beispiel: `pd.read_csv("shipments.csv", parse_dates=["eta", "arrived"])`. Prüf danach `.dtypes`.'
		},
		{
			en: '`pd.read_csv("readings.csv", usecols=["module_id", "temp_c"])` and `pd.read_csv("earth_manifest.csv", na_values=["n/a", "unknown"])`',
			de: '`pd.read_csv("readings.csv", usecols=["module_id", "temp_c"])` und `pd.read_csv("earth_manifest.csv", na_values=["n/a", "unknown"])`'
		}
	],
	success: {
		en: 'Everything was decided while reading the file: the dates are real dates (the three shipments still on the way have no arrival, so that column shows NaT), the readings carry only two columns, and the manifest now counts "n/a" and "unknown" as missing instead of as text.',
		de: 'Alles wurde schon beim Einlesen entschieden: Die Daten sind echte Datumswerte (die drei Lieferungen, die noch unterwegs sind, haben keine Ankunft, die Spalte zeigt dort NaT), die Messungen haben nur zwei Spalten, und das Manifest zählt „n/a“ und „unknown“ jetzt als fehlend statt als Text.'
	}
};

export default [firstLook, shipmentFiles];
