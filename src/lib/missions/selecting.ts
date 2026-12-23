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

const auditSetup = `import pandas as pd

readings = pd.read_csv("readings.csv")
warm = readings[readings["temp_c"] > 22]`;

const warmAudit: Mission = {
	id: 'selecting-warm-audit',
	chapter: 'selecting',
	title: { en: 'Warm audit', de: 'Wärme-Prüfung' },
	story: {
		en: `Kenji has filtered this morning's warm readings into \`warm\` (above 22 °C) and now checks them against the full sensor log. He looks rows up by their row label, so every extract must **keep the labels** the rows have in \`readings\`.

First the Aristarchus rows, which carry the labels 18 to 23. Then the first three warm readings, whatever their labels are. Last, only the temperatures of the last three warm readings.`,
		de: `Kenji hat die warmen Messungen von heute Morgen in \`warm\` gefiltert (über 22 °C) und gleicht sie jetzt mit dem ganzen Sensorprotokoll ab. Er sucht Zeilen über ihr Zeilenlabel, also muss jeder Auszug **die Labels behalten**, die die Zeilen in \`readings\` haben.

Zuerst die Zeilen von Aristarchus, die die Labels 18 bis 23 tragen. Dann die ersten drei warmen Messungen, egal welche Labels sie haben. Zuletzt nur die Temperaturen der letzten drei warmen Messungen.`
	},
	setup: auditSetup,
	start: `${auditSetup}\n\nwarm\n`,
	goals: [
		{
			id: 'labels',
			label: {
				en: 'The rows of `warm` with the row labels 18 to 23, both included (6 rows, all columns, labels kept)',
				de: 'Die Zeilen von `warm` mit den Zeilenlabels 18 bis 23, beide eingeschlossen (6 Zeilen, alle Spalten, Labels behalten)'
			},
			solution: `warm.loc[18:23]`,
			index: true
		},
		{
			id: 'first',
			label: {
				en: 'The first three rows of `warm` (all columns, labels kept)',
				de: 'Die ersten drei Zeilen von `warm` (alle Spalten, Labels behalten)'
			},
			solution: `warm.iloc[:3]`,
			index: true
		},
		{
			id: 'last_temps',
			label: {
				en: 'The `temp_c` values of the last three rows of `warm`, as a Series with their labels',
				de: 'Die `temp_c`-Werte der letzten drei Zeilen von `warm`, als Series mit ihren Labels'
			},
			solution: `warm["temp_c"].iloc[-3:]`,
			index: true
		}
	],
	hints: [
		{
			en: '`warm` has 15 rows, but its labels run from 3 to 23 with a gap. `.loc` asks for labels, `.iloc` for positions.',
			de: '`warm` hat 15 Zeilen, aber seine Labels laufen von 3 bis 23, mit einer Lücke. `.loc` fragt nach Labels, `.iloc` nach Positionen.'
		},
		{
			en: '`warm.iloc[18:23]` is empty: there is no position 18 in 15 rows. A label slice with `.loc` includes its end.',
			de: '`warm.iloc[18:23]` ist leer: In 15 Zeilen gibt es keine Position 18. Ein Label-Slice mit `.loc` schließt sein Ende ein.'
		},
		{
			en: 'Positions count from the end with negative numbers, like in a Python list: `.iloc[-3:]` is the last three. Neither `.loc` nor `.iloc` changes the labels; `reset_index()` would.',
			de: 'Positionen zählen mit negativen Zahlen vom Ende, wie in einer Python-Liste: `.iloc[-3:]` sind die letzten drei. Weder `.loc` noch `.iloc` ändert die Labels; `reset_index()` würde das tun.'
		},
		{
			en: '`warm.loc[18:23]`, `warm.iloc[:3]` and `warm["temp_c"].iloc[-3:]`',
			de: '`warm.loc[18:23]`, `warm.iloc[:3]` und `warm["temp_c"].iloc[-3:]`'
		}
	],
	success: {
		en: 'The labels 18 to 23 are all Aristarchus, ending with the heater spike of 31.8 °C at 06:50, and the first three warm rows carry the labels 3, 4 and 5. Because the extracts kept their labels, Kenji finds each row in `readings` under the same number.',
		de: 'Die Labels 18 bis 23 gehören alle zu Aristarchus und enden mit dem Heizungsausschlag von 31,8 °C um 06:50, und die ersten drei warmen Zeilen tragen die Labels 3, 4 und 5. Weil die Auszüge ihre Labels behalten haben, findet Kenji jede Zeile in `readings` unter derselben Nummer.'
	}
};

export default [heaterWatch, harvestLedger, warmAudit];
