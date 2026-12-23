// Chapter 9 missions: time series.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")`;

const heaterSpike: Mission = {
	id: 'time-series-heater-spike',
	chapter: 'time-series',
	title: { en: 'Heater spike', de: 'Heizungsspitze' },
	story: {
		en: 'Wanjiru suspects that the heater in Aristarchus (`ARI`) misbehaved some night this week. `readings` holds one row per module and hour, with the time as its index. First she wants the highest `temp_c` of `ARI` on each day.\n\nOne odd hour shouldn’t wreck a chart, so next she wants the `ARI` temperatures smoothed: for every hour the median of that hour and its two neighbours. Last, Kenji says Kepler (`KEP`) lost data: count how many readings `KEP` logged on each day.',
		de: 'Wanjiru vermutet, dass die Heizung in Aristarchus (`ARI`) in einer Nacht dieser Woche verrücktgespielt hat. `readings` enthält eine Zeile pro Modul und Stunde, mit der Zeit als Index. Zuerst will sie die höchste `temp_c` von `ARI` an jedem Tag.\n\nEine seltsame Stunde soll kein Diagramm ruinieren, also will sie als Nächstes die `ARI`-Temperaturen geglättet: für jede Stunde den Median dieser Stunde und ihrer beiden Nachbarn. Zuletzt sagt Kenji, dass Kepler (`KEP`) Daten verloren hat: Zähle, wie viele Messungen `KEP` an jedem Tag aufgezeichnet hat.'
	},
	setup,
	start: `${setup}\n\nreadings.head()\n`,
	goals: [
		{
			id: 'daily-max',
			label: {
				en: 'The highest `temp_c` of `ARI` per day',
				de: 'Die höchste `temp_c` von `ARI` pro Tag'
			},
			solution: `readings.query("module_id == 'ARI'").resample("D")["temp_c"].max()`
		},
		{
			id: 'smooth',
			label: {
				en: '`temp_c` of `ARI` as a centred rolling median over 3 hours',
				de: '`temp_c` von `ARI` als zentrierter gleitender Median über 3 Stunden'
			},
			solution: `readings.query("module_id == 'ARI'")["temp_c"].rolling(3, center=True).median()`
		},
		{
			id: 'kep-count',
			label: {
				en: 'The number of `KEP` readings per day',
				de: 'Die Anzahl der `KEP`-Messungen pro Tag'
			},
			solution: `readings.query("module_id == 'KEP'").resample("D").size()`
		}
	],
	hints: [
		{
			en: 'Keep one module first: `readings.query("module_id == \'ARI\'")`. Its index is still the time.',
			de: 'Behalte zuerst ein Modul: `readings.query("module_id == \'ARI\'")`. Sein Index ist weiterhin die Zeit.'
		},
		{
			en: '`resample("D")` groups the rows by day, like `groupby` does by a column. Pick `["temp_c"]` and call `max()`; for the count, `count()` or `size()`.',
			de: '`resample("D")` gruppiert die Zeilen nach Tag, so wie `groupby` nach einer Spalte. Wähle `["temp_c"]` und rufe `max()` auf; zum Zählen `count()` oder `size()`.'
		},
		{
			en: '`rolling(3)` looks at the current row and the two before it. `center=True` puts the row in the middle of the window instead.',
			de: '`rolling(3)` betrachtet die aktuelle Zeile und die zwei davor. `center=True` setzt die Zeile stattdessen in die Mitte des Fensters.'
		},
		{
			en: '`readings.query("module_id == \'ARI\'")["temp_c"].rolling(3, center=True).median()`',
			de: '`readings.query("module_id == \'ARI\'")["temp_c"].rolling(3, center=True).median()`'
		}
	],
	success: {
		en: 'On 12 March the daily maximum jumps to 33.1 °C, about 6 degrees above every other day. The rolling median ignores that single hour, so the smoothed line stays flat. `KEP` logged 21 readings on 11 March instead of 24: three hours are missing, and `resample` shows that without any extra work.',
		de: 'Am 12. März springt das Tagesmaximum auf 33,1 °C, etwa 6 Grad über jedem anderen Tag. Der gleitende Median ignoriert diese eine Stunde, sodass die geglättete Linie flach bleibt. `KEP` hat am 11. März 21 Messungen aufgezeichnet statt 24: Drei Stunden fehlen, und `resample` zeigt das ohne weiteren Aufwand.'
	}
};

export default [heaterSpike];
