// Chapter 11 missions: output.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])`;

const reportToEarth: Mission = {
	id: 'output-report-to-earth',
	chapter: 'output',
	title: { en: 'Report to Earth', de: 'Bericht an die Erde' },
	story: {
		en: 'Lucía reports the harvest to Earth. First she needs the total `kg` per `planting_id`, rounded to one decimal.\n\nThe mission archive takes CSV text: the totals with a header line `planting_id,kg` and one line per planting. The dashboard on Earth reads JSON instead: a list with one object per planting, like `{"planting_id":1,"kg":27.4}`. Leave both as text, without writing a file.',
		de: 'Lucía meldet die Ernte zur Erde. Zuerst braucht sie die gesamten `kg` pro `planting_id`, auf eine Nachkommastelle gerundet.\n\nDas Missionsarchiv nimmt CSV-Text an: die Summen mit einer Kopfzeile `planting_id,kg` und einer Zeile pro Pflanzung. Das Dashboard auf der Erde liest dagegen JSON: eine Liste mit einem Objekt pro Pflanzung, etwa `{"planting_id":1,"kg":27.4}`. Lass beides als Text, ohne eine Datei zu schreiben.'
	},
	setup,
	start: `${setup}\n\nharvests.head()\n`,
	goals: [
		{
			id: 'totals',
			label: {
				en: 'The total `kg` per `planting_id`, rounded to 1 decimal',
				de: 'Die gesamten `kg` pro `planting_id`, auf 1 Nachkommastelle gerundet'
			},
			solution: `harvests.groupby("planting_id")["kg"].sum().round(1)`
		},
		{
			id: 'csv',
			label: {
				en: 'The totals as CSV text with the header `planting_id,kg`',
				de: 'Die Summen als CSV-Text mit der Kopfzeile `planting_id,kg`'
			},
			solution: `harvests.groupby("planting_id")["kg"].sum().round(1).to_csv()`
		},
		{
			id: 'json',
			label: {
				en: 'The totals as JSON text, one object per planting',
				de: 'Die Summen als JSON-Text, ein Objekt pro Pflanzung'
			},
			solution: `harvests.groupby("planting_id")["kg"].sum().round(1).reset_index().to_json(orient="records")`
		}
	],
	hints: [
		{
			en: 'Group by `planting_id`, pick `["kg"]`, then `sum()` and `round(1)`. Keep the result in a variable, for example `totals`.',
			de: 'Gruppiere nach `planting_id`, wähle `["kg"]`, dann `sum()` und `round(1)`. Speichere das Ergebnis in einer Variablen, zum Beispiel `totals`.'
		},
		{
			en: '`to_csv()` without a file name returns the CSV as a string. The index `planting_id` becomes the first column.',
			de: '`to_csv()` ohne Dateinamen gibt das CSV als String zurück. Der Index `planting_id` wird zur ersten Spalte.'
		},
		{
			en: '`to_json(orient="records")` writes one object per row, but it drops the index. Call `reset_index()` first, so `planting_id` becomes a column.',
			de: '`to_json(orient="records")` schreibt ein Objekt pro Zeile, lässt aber den Index weg. Rufe zuerst `reset_index()` auf, damit `planting_id` zu einer Spalte wird.'
		},
		{
			en: '`totals.reset_index().to_json(orient="records")`',
			de: '`totals.reset_index().to_json(orient="records")`'
		}
	],
	success: {
		en: 'Planting 5 leads with 41.0 kg. Notice that `totals.to_csv()` and `totals.reset_index().to_csv(index=False)` give the same text: either way `planting_id` ends up as the first column. JSON has no index, so there you have to make it a column yourself.',
		de: 'Pflanzung 5 liegt mit 41.0 kg vorn. `totals.to_csv()` und `totals.reset_index().to_csv(index=False)` ergeben übrigens denselben Text: So oder so landet `planting_id` als erste Spalte. JSON kennt keinen Index, dort musst du ihn selbst zur Spalte machen.'
	}
};

const sheetSetup = `import pandas as pd

crew = pd.read_csv("crew.csv", parse_dates=["arrived"])
harvests = pd.read_csv("harvests.csv")`;

const crewSheets: Mission = {
	id: 'output-crew-sheets',
	chapter: 'output',
	title: { en: 'Crew sheets', de: 'Crew-Blätter' },
	story: {
		en: `Three partners on Earth want data from the greenhouse, each in its own format. Leave everything as text, without writing a file.

The archive wants the crew list as CSV: only \`name\` and \`role\`, with a header line and without the row numbers. The crew dashboard reads JSON: a list with one object per person, with \`crew_id\`, \`role\` and \`arrived\`, and the arrival as an ISO date-time text. The lab in Germany opens CSV in a spreadsheet with German settings: the first four harvests with \`harvest_id\` and \`kg\`, columns separated by a semicolon and the decimal comma as the decimal mark.`,
		de: `Drei Partner auf der Erde wollen Daten aus dem Gewächshaus, jeder in seinem eigenen Format. Lass alles als Text, ohne eine Datei zu schreiben.

Das Archiv will die Crewliste als CSV: nur \`name\` und \`role\`, mit Kopfzeile und ohne die Zeilennummern. Das Crew-Dashboard liest JSON: eine Liste mit einem Objekt pro Person, mit \`crew_id\`, \`role\` und \`arrived\`, die Ankunft als ISO-Datum-Zeit-Text. Das Labor in Deutschland öffnet CSV in einer Tabellenkalkulation mit deutschen Einstellungen: die ersten vier Ernten mit \`harvest_id\` und \`kg\`, Spalten durch Semikolon getrennt und mit Dezimalkomma als Dezimalzeichen.`
	},
	setup: sheetSetup,
	start: `${sheetSetup}\n\ncrew\n`,
	goals: [
		{
			id: 'csv',
			label: {
				en: 'The CSV text of `crew` with only `name` and `role`: header line, no index column',
				de: 'Der CSV-Text von `crew` mit nur `name` und `role`: Kopfzeile, keine Indexspalte'
			},
			solution: `crew[["name", "role"]].to_csv(index=False)`
		},
		{
			id: 'json',
			label: {
				en: 'The JSON text of `crew` with `crew_id`, `role` and `arrived`: one object per row, dates as ISO text',
				de: 'Der JSON-Text von `crew` mit `crew_id`, `role` und `arrived`: ein Objekt pro Zeile, Daten als ISO-Text'
			},
			solution: `crew[["crew_id", "role", "arrived"]].to_json(orient="records", date_format="iso")`
		},
		{
			id: 'german',
			label: {
				en: 'The CSV text of the first 4 rows of `harvests` with `harvest_id` and `kg`: separator `;`, decimal comma, no index',
				de: 'Der CSV-Text der ersten 4 Zeilen von `harvests` mit `harvest_id` und `kg`: Trennzeichen `;`, Dezimalkomma, kein Index'
			},
			solution: `harvests[["harvest_id", "kg"]].head(4).to_csv(sep=";", decimal=",", index=False)`
		}
	],
	hints: [
		{
			en: '`to_csv()` with no file name returns the text. The row numbers come as a first column unless you pass `index=False`.',
			de: '`to_csv()` ohne Dateinamen gibt den Text zurück. Die Zeilennummern kommen als erste Spalte mit, außer du gibst `index=False` an.'
		},
		{
			en: '`to_json(orient="records")` gives a list of objects. `arrived` is a datetime column; without `date_format="iso"` it is written as milliseconds since 1970 (and pandas warns).',
			de: '`to_json(orient="records")` ergibt eine Liste von Objekten. `arrived` ist eine Datetime-Spalte; ohne `date_format="iso"` wird sie als Millisekunden seit 1970 geschrieben (und pandas warnt).'
		},
		{
			en: '`to_csv` has the options `sep=";"` and `decimal=","`. Select the columns and the first rows before you write.',
			de: '`to_csv` kennt die Optionen `sep=";"` und `decimal=","`. Wähle die Spalten und die ersten Zeilen vor dem Schreiben aus.'
		},
		{
			en: '`crew[["crew_id", "role", "arrived"]].to_json(orient="records", date_format="iso")`',
			de: '`crew[["crew_id", "role", "arrived"]].to_json(orient="records", date_format="iso")`'
		}
	],
	success: {
		en: 'The same table became three texts: with `index=False` the CSV starts with `name,role`, in the JSON the arrival reads `2040-09-01T00:00:00.000`, and the German CSV has `9,6` where the default has `9.6`. Keep in mind that a decimal comma only works together with a different `sep`, otherwise the comma would split the number.',
		de: 'Dieselbe Tabelle wurde zu drei Texten: Mit `index=False` beginnt das CSV mit `name,role`, im JSON lautet die Ankunft `2040-09-01T00:00:00.000`, und das deutsche CSV hat `9,6`, wo der Standard `9.6` schreibt. Beachte, dass ein Dezimalkomma nur zusammen mit einem anderen `sep` funktioniert, sonst würde das Komma die Zahl zerschneiden.'
	}
};
export default [reportToEarth, crewSheets];
