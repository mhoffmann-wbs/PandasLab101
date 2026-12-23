// Chapter 4 missions: cleaning messy data.
import type { Mission } from './types.ts';

const manifestSetup = `import pandas as pd

manifest = pd.read_csv("earth_manifest.csv")`;

const earthManifest: Mission = {
	id: 'cleaning-earth-manifest',
	chapter: 'cleaning',
	title: { en: 'Earth manifest', de: 'Erdmanifest' },
	story: {
		en: `The manifest of the last supply run was typed by hand on Earth, and it shows. Item names have stray spaces and mixed capitals, the yeast shipment appears twice, and the shipping dates come in three different formats (and once as "n/a").

Clean it up step by step: tidy the item names, remove the duplicate rows, and turn the shipping dates into real dates.`,
		de: `Das Manifest des letzten Versorgungsflugs wurde auf der Erde von Hand getippt, und das sieht man. Artikelnamen haben überflüssige Leerzeichen und gemischte Groß- und Kleinschreibung, die Hefe-Lieferung steht doppelt drin, und die Versanddaten kommen in drei verschiedenen Formaten (und einmal als „n/a“).

Räum es Schritt für Schritt auf: Bring die Artikelnamen in Ordnung, entferne die doppelten Zeilen und mach aus den Versanddaten echte Daten.`
	},
	setup: manifestSetup,
	start: `${manifestSetup}\n\nmanifest.head()\n`,
	goals: [
		{
			id: 'items',
			label: {
				en: 'The `Item` column without spaces at the start and end, all in lower case (one value per row)',
				de: 'Die Spalte `Item` ohne Leerzeichen am Anfang und Ende, komplett in Kleinbuchstaben (ein Wert pro Zeile)'
			},
			solution: `manifest["Item"].str.strip().str.lower()`
		},
		{
			id: 'dedupe',
			label: {
				en: 'The whole manifest with the cleaned `Item` column (stripped, lower case) and without duplicate rows: 6 rows, the two yeast rows become one',
				de: 'Das ganze Manifest mit der bereinigten Spalte `Item` (ohne Leerzeichen am Rand, Kleinbuchstaben) und ohne doppelte Zeilen: 6 Zeilen, die zwei Hefe-Zeilen werden zu einer'
			},
			solution: `manifest.assign(Item=manifest["Item"].str.strip().str.lower()).drop_duplicates()`
		},
		{
			id: 'shipped',
			label: {
				en: 'The column `Shipped` as datetimes (all three formats; the text "n/a" becomes NaT), one value per row',
				de: 'Die Spalte `Shipped` als Datumswerte (alle drei Formate; der Text „n/a“ wird zu NaT), ein Wert pro Zeile'
			},
			solution: `pd.to_datetime(manifest["Shipped"], format="mixed", errors="coerce")`
		}
	],
	hints: [
		{
			en: 'Chain text methods on `.str`: one removes the spaces at both ends, one changes the case.',
			de: 'Verkette Textmethoden auf `.str`: Eine entfernt die Leerzeichen an beiden Enden, eine ändert die Schreibweise.'
		},
		{
			en: 'Two rows only count as duplicates once they look the same, so replace `Item` first (`assign(Item=...)`), then call `drop_duplicates()`.',
			de: 'Zwei Zeilen gelten erst als doppelt, wenn sie gleich aussehen. Ersetze also zuerst `Item` (`assign(Item=...)`) und ruf dann `drop_duplicates()` auf.'
		},
		{
			en: '`pd.to_datetime` parses text into dates. `format="mixed"` guesses the format per value, `errors="coerce"` turns what it cannot parse into NaT.',
			de: '`pd.to_datetime` wandelt Text in Datumswerte um. `format="mixed"` rät das Format pro Wert, `errors="coerce"` macht aus allem, was nicht geht, NaT.'
		},
		{
			en: '`manifest.assign(Item=manifest["Item"].str.strip().str.lower()).drop_duplicates()` and `pd.to_datetime(manifest["Shipped"], format="mixed", errors="coerce")`',
			de: '`manifest.assign(Item=manifest["Item"].str.strip().str.lower()).drop_duplicates()` und `pd.to_datetime(manifest["Shipped"], format="mixed", errors="coerce")`'
		}
	],
	success: {
		en: 'The two yeast rows were only different in capitals, so after the cleanup of `Item` they are one: 6 rows are left. The three date formats all mean 2 March 2041 and now agree; the "n/a" turned into NaT, the missing-value marker for dates.',
		de: 'Die zwei Hefe-Zeilen unterschieden sich nur in der Großschreibung, nach dem Bereinigen von `Item` sind sie eine: 6 Zeilen bleiben übrig. Die drei Datumsformate meinen alle den 2. März 2041 und stimmen jetzt überein; aus „n/a“ wurde NaT, die Markierung für fehlende Datumswerte.'
	}
};

const gapsSetup = `import pandas as pd

readings = pd.read_csv("readings.csv")`;

const sensorGaps: Mission = {
	id: 'cleaning-sensor-gaps',
	chapter: 'cleaning',
	title: { en: 'Sensor gaps', de: 'Sensorlücken' },
	story: {
		en: `Some sensors dropped out this morning. Before Wanjiru averages anything, she wants to know how bad it is: how many values are missing in each column? Then she needs the readings that are complete, and last a CO₂ column where the gap in Kepler is filled with the last value the sensor reported.`,
		de: `Einige Sensoren sind heute Morgen ausgefallen. Bevor Wanjiru irgendetwas mittelt, will sie wissen, wie schlimm es ist: Wie viele Werte fehlen in jeder Spalte? Dann braucht sie die Messungen, die vollständig sind, und zuletzt eine CO₂-Spalte, in der die Lücke in Kepler mit dem letzten gemeldeten Wert des Sensors gefüllt ist.`
	},
	setup: gapsSetup,
	start: `${gapsSetup}\n\nreadings.head()\n`,
	goals: [
		{
			id: 'count',
			label: {
				en: 'The number of missing values per column of `readings` (a Series with the column names as index)',
				de: 'Die Anzahl fehlender Werte pro Spalte von `readings` (eine Series mit den Spaltennamen als Index)'
			},
			solution: `readings.isna().sum()`,
			index: true
		},
		{
			id: 'complete',
			label: {
				en: 'Only the readings without any missing value (all columns, 28 rows)',
				de: 'Nur die Messungen ohne fehlenden Wert (alle Spalten, 28 Zeilen)'
			},
			solution: `readings.dropna()`
		},
		{
			id: 'ffill',
			label: {
				en: 'The column `co2_ppm` with the gap filled by the value before it (the KEP gap at 06:40 gets 790), one value per reading',
				de: 'Die Spalte `co2_ppm`, in der die Lücke mit dem Wert davor gefüllt ist (die KEP-Lücke um 06:40 bekommt 790), ein Wert pro Messung'
			},
			solution: `readings["co2_ppm"].ffill()`
		}
	],
	hints: [
		{
			en: '`isna()` turns the table into True/False. True counts as 1, so a sum per column counts the gaps.',
			de: '`isna()` macht aus der Tabelle True/False. True zählt als 1, eine Summe pro Spalte zählt also die Lücken.'
		},
		{
			en: '`dropna()` drops every row that has at least one missing value.',
			de: '`dropna()` entfernt jede Zeile mit mindestens einem fehlenden Wert.'
		},
		{
			en: '`ffill()` ("forward fill") carries the last known value forward. It looks at the row above, which is why it only makes sense when the rows are in time order, as here.',
			de: '`ffill()` („forward fill“) trägt den letzten bekannten Wert nach vorn. Es schaut auf die Zeile darüber, daher ergibt es nur Sinn, wenn die Zeilen zeitlich geordnet sind, wie hier.'
		},
		{
			en: '`readings.isna().sum()`, `readings.dropna()` and `readings["co2_ppm"].ffill()`',
			de: '`readings.isna().sum()`, `readings.dropna()` und `readings["co2_ppm"].ffill()`'
		}
	],
	success: {
		en: 'One missing value each in `temp_c`, `humidity_pct` and `co2_ppm`: two of the 30 readings are affected (the PLA reading lost two values at once), so `dropna()` keeps 28. Filling forward gave KEP 790, the value of 06:30. That is a guess, not a measurement, so note where you filled.',
		de: 'Je ein fehlender Wert in `temp_c`, `humidity_pct` und `co2_ppm`: Zwei der 30 Messungen sind betroffen (die PLA-Messung hat gleich zwei Werte verloren), `dropna()` behält also 28. Das Vorwärtsfüllen gab KEP den Wert 790 von 06:30. Das ist eine Schätzung, keine Messung, merk dir also, wo du gefüllt hast.'
	}
};

export default [earthManifest, sensorGaps];
