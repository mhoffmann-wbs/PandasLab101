// Chapter 2 missions: selecting rows and columns.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

readings = pd.read_csv("readings.csv")`;

const heaterWatch: Mission = {
	id: 'selecting-heater-watch',
	chapter: 'selecting',
	title: { en: 'Heater watch', de: 'Heizungswache' },
	story: {
		en: `At 06:52 Wanjiru wrote in the crew log that the heater in Aristarchus (ARI) spiked. Before she calls Earth about it, she wants to see this morning's warm readings: every reading above 26 °C, with only the module, the time and the temperature.

The south modules, Kepler (KEP) and Aristarchus (ARI), are also out of their humidity band now and then. Find their readings with a humidity below 58 % or above 75 %. Last, the sensors dropped out twice this morning: list every reading where the temperature or the CO₂ value is missing.`,
		de: `Um 06:52 hat Wanjiru ins Crew-Log geschrieben, dass die Heizung in Aristarchus (ARI) ausgeschlagen hat. Bevor sie deswegen die Erde anruft, will sie die warmen Messungen von heute Morgen sehen: jede Messung über 26 °C, nur mit Modul, Uhrzeit und Temperatur.

Die Südmodule Kepler (KEP) und Aristarchus (ARI) verlassen auch ab und zu ihren Feuchtebereich. Finde ihre Messungen mit einer Luftfeuchte unter 58 % oder über 75 %. Zuletzt: Die Sensoren sind heute Morgen zweimal ausgefallen. Liste jede Messung auf, bei der die Temperatur oder der CO₂-Wert fehlt.`
	},
	setup,
	start: `${setup}\n\nreadings.head()\n`,
	goals: [
		{
			id: 'warm',
			label: {
				en: 'Every reading above 26 °C, with only the columns `module_id`, `taken_at` and `temp_c`',
				de: 'Jede Messung über 26 °C, nur mit den Spalten `module_id`, `taken_at` und `temp_c`'
			},
			solution: `readings.loc[readings["temp_c"] > 26, ["module_id", "taken_at", "temp_c"]]`
		},
		{
			id: 'south',
			label: {
				en: 'The readings of KEP and ARI with a humidity below 58 % or above 75 % (all columns)',
				de: 'Die Messungen von KEP und ARI mit einer Luftfeuchte unter 58 % oder über 75 % (alle Spalten)'
			},
			solution: `south = readings["module_id"].isin(["KEP", "ARI"])
off_band = (readings["humidity_pct"] < 58) | (readings["humidity_pct"] > 75)
readings[south & off_band]`
		},
		{
			id: 'gaps',
			label: {
				en: 'Every reading where `temp_c` or `co2_ppm` is missing (all columns)',
				de: 'Jede Messung, bei der `temp_c` oder `co2_ppm` fehlt (alle Spalten)'
			},
			solution: `readings[readings["temp_c"].isna() | readings["co2_ppm"].isna()]`
		}
	],
	hints: [
		{
			en: 'A comparison like `readings["temp_c"] > 26` gives a mask; `readings.loc[mask, columns]` picks rows and columns in one go.',
			de: 'Ein Vergleich wie `readings["temp_c"] > 26` ergibt eine Maske; `readings.loc[maske, spalten]` wählt Zeilen und Spalten in einem Schritt.'
		},
		{
			en: '`isin(["KEP", "ARI"])` checks for several values. Combine masks with `&` and `|`, and put each comparison in brackets.',
			de: '`isin(["KEP", "ARI"])` prüft auf mehrere Werte. Verknüpfe Masken mit `&` und `|` und setz jeden Vergleich in Klammern.'
		},
		{
			en: 'A comparison with NaN is always False, so `== None` finds nothing. `isna()` gives True where a value is missing.',
			de: 'Ein Vergleich mit NaN ist immer False, `== None` findet also nichts. `isna()` ergibt True, wo ein Wert fehlt.'
		},
		{
			en: '`readings[readings["module_id"].isin(["KEP", "ARI"]) & ((readings["humidity_pct"] < 58) | (readings["humidity_pct"] > 75))]`',
			de: '`readings[readings["module_id"].isin(["KEP", "ARI"]) & ((readings["humidity_pct"] < 58) | (readings["humidity_pct"] > 75))]`'
		}
	],
	success: {
		en: 'Five warm readings, all from ARI, and the 31.8 °C spike stands out. Notice that the PLA reading at 06:20 is missing from the warm list even though nobody knows its temperature: NaN > 26 is False.',
		de: 'Fünf warme Messungen, alle aus ARI, und der Ausreißer mit 31,8 °C sticht heraus. Die PLA-Messung um 06:20 fehlt in der warmen Liste, obwohl niemand ihre Temperatur kennt: NaN > 26 ist False.'
	}
};

const ledgerSetup = `import pandas as pd

harvests = pd.read_csv("harvests.csv")`;

const harvestLedger: Mission = {
	id: 'selecting-harvest-ledger',
	chapter: 'selecting',
	title: { en: 'Harvest ledger', de: 'Erntebuch' },
	story: {
		en: `Lucía keeps the harvest ledger and wants three extracts for the weekly report. First the rows in the middle of the ledger, the ones with the row labels 5 to 8. Then every harvest that weighs between 5 and 10 kg, the usual size for a basket. Last the best harvests of the recent days: grade A, harvested after 8 March 2041.`,
		de: `Lucía führt das Erntebuch und braucht drei Auszüge für den Wochenbericht. Zuerst die Zeilen aus der Mitte des Buchs, die mit den Zeilenlabels 5 bis 8. Dann jede Ernte, die zwischen 5 und 10 kg wiegt, die übliche Größe für einen Korb. Zuletzt die besten Ernten der letzten Tage: Güteklasse A, geerntet nach dem 8. März 2041.`
	},
	setup: ledgerSetup,
	start: `${ledgerSetup}\n\nharvests.head()\n`,
	goals: [
		{
			id: 'labels',
			label: {
				en: 'The rows of `harvests` with the row labels 5 to 8, both included (4 rows, all columns)',
				de: 'Die Zeilen von `harvests` mit den Zeilenlabels 5 bis 8, beide eingeschlossen (4 Zeilen, alle Spalten)'
			},
			solution: `harvests.loc[5:8]`
		},
		{
			id: 'mid',
			label: {
				en: 'Every harvest of 5 to 10 kg, both limits included (all columns)',
				de: 'Jede Ernte von 5 bis 10 kg, beide Grenzen eingeschlossen (alle Spalten)'
			},
			solution: `harvests[harvests["kg"].between(5, 10)]`
		},
		{
			id: 'grade_a',
			label: {
				en: 'Every harvest of grade `A` that was harvested after 2041-03-08 (all columns)',
				de: 'Jede Ernte der Güteklasse `A`, die nach dem 2041-03-08 geerntet wurde (alle Spalten)'
			},
			solution: `harvests.query('grade == "A" and harvested > "2041-03-08"')`
		}
	],
	hints: [
		{
			en: '`.loc` selects by label and includes the end of a slice: `.loc[5:8]` has 4 rows, not 3.',
			de: '`.loc` wählt nach Label und schließt das Ende eines Slices ein: `.loc[5:8]` hat 4 Zeilen, nicht 3.'
		},
		{
			en: '`between(low, high)` is a mask for "from low to high", both limits included. Use it inside `harvests[...]`.',
			de: '`between(low, high)` ist eine Maske für „von low bis high“, beide Grenzen eingeschlossen. Setz sie in `harvests[...]` ein.'
		},
		{
			en: "`query()` takes the condition as a text, with column names written bare: `harvests.query('kg > 20')`. Join conditions with `and`.",
			de: "`query()` nimmt die Bedingung als Text, mit Spaltennamen ohne Anführungszeichen: `harvests.query('kg > 20')`. Verknüpfe Bedingungen mit `and`."
		},
		{
			en: '`harvests.query(\'grade == "A" and harvested > "2041-03-08"\')`',
			de: '`harvests.query(\'grade == "A" and harvested > "2041-03-08"\')`'
		}
	],
	success: {
		en: 'Six harvests weigh between 5 and 10 kg, and the query leaves three grade A harvests after 8 March (ids 8, 10 and 15). The dates are still text here, but ISO dates (year first) sort like dates, so comparing them with `>` works.',
		de: 'Sechs Ernten wiegen zwischen 5 und 10 kg, und die Abfrage lässt drei Ernten der Güteklasse A nach dem 8. März übrig (ids 8, 10 und 15). Die Daten sind hier noch Text, aber ISO-Daten (Jahr zuerst) lassen sich wie Daten sortieren, der Vergleich mit `>` funktioniert also.'
	}
};

export default [heaterWatch, harvestLedger];
