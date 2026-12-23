// Chapter 10 missions: copies and performance.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

readings = pd.read_csv("readings_week.csv")`;

const lighterLog: Mission = {
	id: 'performance-lighter-log',
	chapter: 'performance',
	title: { en: 'A lighter log', de: 'Ein leichteres Logbuch' },
	story: {
		en: 'The base computer sends `readings` to Earth every week, and bandwidth is scarce. `module_id` repeats the same five codes in hundreds of rows. Store it so that each code is kept only once.\n\nEarth also wants every temperature in Fahrenheit (°F = °C × 1.8 + 32). Compute that for the whole column at once, without a loop. Last, count how many readings were warmer than 24 °C.',
		de: 'Der Basisrechner schickt `readings` jede Woche zur Erde, und die Bandbreite ist knapp. `module_id` wiederholt dieselben fünf Kürzel in Hunderten von Zeilen. Speichere die Spalte so, dass jedes Kürzel nur einmal abgelegt wird.\n\nDie Erde will außerdem jede Temperatur in Fahrenheit (°F = °C × 1,8 + 32). Berechne das für die ganze Spalte auf einmal, ohne Schleife. Zuletzt: Zähle, wie viele Messungen wärmer als 24 °C waren.'
	},
	setup,
	start: `${setup}\n\nreadings.dtypes\n`,
	goals: [
		{
			id: 'category',
			label: {
				en: '`readings` with `module_id` as a `category` column',
				de: '`readings` mit `module_id` als `category`-Spalte'
			},
			solution: `readings["module_id"] = readings["module_id"].astype("category")
readings`,
			dtypes: true
		},
		{
			id: 'fahrenheit',
			label: {
				en: '`temp_c` in Fahrenheit, for every row',
				de: '`temp_c` in Fahrenheit, für jede Zeile'
			},
			solution: `readings["temp_c"] * 1.8 + 32`
		},
		{
			id: 'warm',
			label: {
				en: 'The number of readings with `temp_c` above 24',
				de: 'Die Anzahl der Messungen mit `temp_c` über 24'
			},
			solution: `(readings["temp_c"] > 24).sum()`
		}
	],
	hints: [
		{
			en: '`astype("category")` keeps each distinct value once and stores a small code per row. Assign the result back to `readings["module_id"]`.',
			de: '`astype("category")` legt jeden verschiedenen Wert einmal ab und speichert pro Zeile einen kleinen Code. Weise das Ergebnis wieder `readings["module_id"]` zu.'
		},
		{
			en: 'Arithmetic on a column works on every row at once: `readings["temp_c"] * 1.8` needs no `for` and no `apply`.',
			de: 'Rechnen mit einer Spalte wirkt auf jede Zeile auf einmal: `readings["temp_c"] * 1.8` braucht kein `for` und kein `apply`.'
		},
		{
			en: 'A comparison gives a column of `True`/`False`. `sum()` counts the `True` values.',
			de: 'Ein Vergleich ergibt eine Spalte aus `True`/`False`. `sum()` zählt die `True`-Werte.'
		},
		{
			en: '`(readings["temp_c"] > 24).sum()`',
			de: '`(readings["temp_c"] > 24).sum()`'
		}
	],
	success: {
		en: 'Check `readings["module_id"].memory_usage(deep=True)` before and after: the category column needs a small fraction of the text column. The Fahrenheit column and the count took one vectorised step each, and missing temperatures stayed NaN, so they don’t count as warm.',
		de: 'Prüfe `readings["module_id"].memory_usage(deep=True)` vorher und nachher: Die Kategorie-Spalte braucht nur einen kleinen Bruchteil der Textspalte. Die Fahrenheit-Spalte und die Zählung brauchten je einen vektorisierten Schritt, und fehlende Temperaturen blieben NaN, zählen also nicht als warm.'
	}
};

export default [lighterLog];
