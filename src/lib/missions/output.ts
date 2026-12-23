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
		de: 'Pflanzung 5 liegt mit 41,0 kg vorn. `totals.to_csv()` und `totals.reset_index().to_csv(index=False)` ergeben übrigens denselben Text: So oder so landet `planting_id` als erste Spalte. JSON kennt keinen Index, dort musst du ihn selbst zur Spalte machen.'
	}
};

export default [reportToEarth];
