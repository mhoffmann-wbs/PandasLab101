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

const recalSetup = `import pandas as pd
import numpy as np

readings = pd.read_csv("readings.csv")`;

const recalibration: Mission = {
	id: 'performance-recalibration',
	chapter: 'performance',
	title: { en: 'Recalibration', de: 'Neukalibrierung' },
	story: {
		en: `Wanjiru found that the temperature sensor of Aristarchus (ARI) reads 1.5 °C too high. Correct it **in \`readings\` itself**: subtract 1.5 from \`temp_c\` in the ARI rows only, and leave every other row alone.

Then she wants a dry-air flag for every reading, without a loop: \`"dry"\` where \`humidity_pct\` is below 58, \`"ok"\` everywhere else. Last, Earth asks for \`humidity_pct\` in half the bytes: as \`float32\`, in a **separate** variable, so that \`readings\` keeps its \`float64\`.`,
		de: `Wanjiru hat festgestellt, dass der Temperatursensor von Aristarchus (ARI) 1,5 °C zu hoch misst. Korrigiere das **in \`readings\` selbst**: Ziehe nur in den ARI-Zeilen 1,5 von \`temp_c\` ab und lass jede andere Zeile in Ruhe.

Dann will sie ein Trockenluft-Flag für jede Messung, ohne Schleife: \`"dry"\`, wo \`humidity_pct\` unter 58 liegt, und \`"ok"\` überall sonst. Zuletzt will die Erde \`humidity_pct\` in der Hälfte der Bytes: als \`float32\`, in einer **eigenen** Variable, damit \`readings\` sein \`float64\` behält.`
	},
	setup: recalSetup,
	start: `${recalSetup}\n\nreadings.dtypes\n`,
	goals: [
		{
			id: 'fix',
			label: {
				en: '`readings` after the correction: `temp_c` is 1.5 lower in the ARI rows and unchanged in all others',
				de: '`readings` nach der Korrektur: `temp_c` ist in den ARI-Zeilen um 1,5 niedriger und in allen anderen unverändert'
			},
			solution: `readings.loc[readings["module_id"] == "ARI", "temp_c"] -= 1.5
readings`
		},
		{
			id: 'flag',
			label: {
				en: 'A flag for every row: `"dry"` where `humidity_pct` is below 58, otherwise `"ok"`',
				de: 'Ein Flag für jede Zeile: `"dry"`, wo `humidity_pct` unter 58 liegt, sonst `"ok"`'
			},
			solution: `np.where(readings["humidity_pct"] < 58, "dry", "ok")`
		},
		{
			id: 'float32',
			label: {
				en: '`humidity_pct` as `float32` (as its own variable, `readings` stays as it is)',
				de: '`humidity_pct` als `float32` (als eigene Variable, `readings` bleibt, wie es ist)'
			},
			solution: `readings["humidity_pct"].astype("float32")`,
			dtypes: true
		}
	],
	hints: [
		{
			en: 'Select rows and column in one `.loc`: `readings.loc[mask, "temp_c"]`. Then `-= 1.5` changes just those cells of `readings`.',
			de: 'Wähle Zeilen und Spalte in einem `.loc`: `readings.loc[maske, "temp_c"]`. Dann ändert `-= 1.5` nur diese Zellen von `readings`.'
		},
		{
			en: '`readings[mask]["temp_c"] -= 1.5` is a chained assignment: it changes a temporary copy, `readings` stays as it was (pandas warns). Use one `.loc` on the original instead.',
			de: '`readings[maske]["temp_c"] -= 1.5` ist eine verkettete Zuweisung: Sie ändert eine temporäre Kopie, `readings` bleibt, wie es war (pandas warnt). Nimm stattdessen ein einziges `.loc` auf dem Original.'
		},
		{
			en: '`np.where(condition, a, b)` is the vectorised if/else. For the last goal, `astype("float32")` returns a new Series: assign it to a new name, not back to the column.',
			de: '`np.where(bedingung, a, b)` ist das vektorisierte If/Else. Für das letzte Ziel gibt `astype("float32")` eine neue Series zurück: Weise sie einem neuen Namen zu, nicht wieder der Spalte.'
		},
		{
			en: '`readings.loc[readings["module_id"] == "ARI", "temp_c"] -= 1.5`, `np.where(readings["humidity_pct"] < 58, "dry", "ok")` and `humidity32 = readings["humidity_pct"].astype("float32")`',
			de: '`readings.loc[readings["module_id"] == "ARI", "temp_c"] -= 1.5`, `np.where(readings["humidity_pct"] < 58, "dry", "ok")` und `humidity32 = readings["humidity_pct"].astype("float32")`'
		}
	],
	success: {
		en: 'The six ARI readings dropped by 1.5 °C, the heater spike of 31.8 °C became 30.3 °C, and no other module moved. Four readings are dry; the PLA reading without a humidity is flagged `"ok"`, because `NaN < 58` is `False`. A `float32` stores `63.6` as 63.599998…, which is fine for a humidity sensor but is no longer equal to the `float64` value.',
		de: 'Die sechs ARI-Messungen sind um 1,5 °C gesunken, der Heizungsausschlag von 31,8 °C wurde zu 30,3 °C, und kein anderes Modul hat sich bewegt. Vier Messungen sind trocken; die PLA-Messung ohne Luftfeuchte bekommt `"ok"`, weil `NaN < 58` `False` ist. Ein `float32` speichert `63.6` als 63,599998…, das reicht für einen Feuchtesensor, ist aber nicht mehr gleich dem `float64`-Wert.'
	}
};
export default [lighterLog, recalibration];
