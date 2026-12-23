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
		de: 'Am 12. März springt das Tagesmaximum auf 33.1 °C, etwa 6 Grad über jedem anderen Tag. Der gleitende Median ignoriert diese eine Stunde, sodass die geglättete Linie flach bleibt. `KEP` hat am 11. März 21 Messungen aufgezeichnet statt 24: Drei Stunden fehlen, und `resample` zeigt das ohne weiteren Aufwand.'
	}
};

const gapSetup = `${setup}
kep = readings[readings["module_id"] == "KEP"]`;

const keplerGap: Mission = {
	id: 'time-series-kepler-gap',
	chapter: 'time-series',
	title: { en: 'Kepler gap', de: 'Kepler-Lücke' },
	story: {
		en: 'Kenji says the logger of Kepler (`KEP`) was offline for a while. `kep` holds the `KEP` rows of the week, with the time as its index, one row per hour.\n\nFirst he wants a complete hourly grid of `temp_c`: one value for every hour of the week, with `NaN` where the logger was offline. Then he wants to know how many readings fall in the 6 hours up to each reading (the reading itself included). Last, he wants to find the gap itself: the reading that comes **more than one hour** after the reading before it.',
		de: 'Kenji sagt, der Logger von Kepler (`KEP`) war eine Zeit lang offline. `kep` enthält die `KEP`-Zeilen der Woche, mit der Zeit als Index, eine Zeile pro Stunde.\n\nZuerst will er ein lückenloses Stundenraster von `temp_c`: einen Wert für jede Stunde der Woche, mit `NaN`, wo der Logger offline war. Dann will er wissen, wie viele Messungen in den 6 Stunden bis zu jeder Messung liegen (die Messung selbst eingeschlossen). Zuletzt will er die Lücke selbst finden: die Messung, die **mehr als eine Stunde** nach der Messung davor kommt.'
	},
	setup: gapSetup,
	start: `${gapSetup}\n\nkep.head()\n`,
	goals: [
		{
			id: 'grid',
			label: {
				en: 'The mean `temp_c` of `kep` for every hour of the week (168 values, 3 of them `NaN`)',
				de: 'Die mittlere `temp_c` von `kep` für jede Stunde der Woche (168 Werte, 3 davon `NaN`)'
			},
			solution: `kep["temp_c"].resample("h").mean()`
		},
		{
			id: 'count6',
			label: {
				en: 'For each row of `kep`: the number of `temp_c` values in the time window of 6 hours that ends at that row',
				de: 'Für jede Zeile von `kep`: die Anzahl der `temp_c`-Werte im Zeitfenster von 6 Stunden, das an dieser Zeile endet'
			},
			solution: `kep["temp_c"].rolling("6h").count()`
		},
		{
			id: 'after_gap',
			label: {
				en: 'The rows of `kep` (all columns) that come more than 1 hour after the row before',
				de: 'Die Zeilen von `kep` (alle Spalten), die mehr als 1 Stunde nach der Zeile davor kommen'
			},
			solution: `kep[kep.index.to_series().diff() > pd.Timedelta("1h")]`
		}
	],
	hints: [
		{
			en: '`resample("h")` makes one bin for every hour between the first and the last row, also for hours with no row. Pick `["temp_c"]` and call `mean()`; an empty bin gives `NaN`.',
			de: '`resample("h")` macht ein Fach für jede Stunde zwischen erster und letzter Zeile, auch für Stunden ohne Zeile. Wähle `["temp_c"]` und rufe `mean()` auf; ein leeres Fach ergibt `NaN`.'
		},
		{
			en: 'A window given as a text like `"6h"` is a time span, not a number of rows, so it also counts correctly where rows are missing. Then call `count()`.',
			de: 'Ein Fenster als Text wie `"6h"` ist eine Zeitspanne und keine Zeilenzahl, es zählt also auch dort richtig, wo Zeilen fehlen. Rufe dann `count()` auf.'
		},
		{
			en: '`kep.index.to_series().diff()` gives the time since the previous row, as a Timedelta. Compare it with `pd.Timedelta("1h")` to get a mask.',
			de: '`kep.index.to_series().diff()` ergibt die Zeit seit der vorherigen Zeile, als Timedelta. Vergleiche sie mit `pd.Timedelta("1h")`, um eine Maske zu bekommen.'
		},
		{
			en: '`kep[kep.index.to_series().diff() > pd.Timedelta("1h")]`',
			de: '`kep[kep.index.to_series().diff() > pd.Timedelta("1h")]`'
		}
	],
	success: {
		en: 'The reading after the gap is the one at 2041-03-11 16:00: the previous row is 12:00, so 13:00, 14:00 and 15:00 are the three `NaN` of the grid. The 6-hour count shows the gap too: it falls to 3 at 16:00, where a full window holds 6. A window of 6 rows would not notice anything, it would simply reach further back.',
		de: 'Die Messung nach der Lücke ist die um 16:00 am 11.03.2041: Die Zeile davor ist 12:00, also sind 13:00, 14:00 und 15:00 die drei `NaN` des Rasters. Die 6-Stunden-Zählung zeigt die Lücke auch: Sie fällt um 16:00 auf 3, wo ein volles Fenster 6 enthält. Ein Fenster aus 6 Zeilen würde nichts merken, es würde einfach weiter zurückreichen.'
	}
};
export default [heaterSpike, keplerGap];
