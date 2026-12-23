// Chapter 6 missions: groupby.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

readings = pd.read_csv("readings.csv")`;

const climateReport: Mission = {
	id: 'groupby-climate-report',
	chapter: 'groupby',
	title: { en: 'Climate report', de: 'Klimabericht' },
	story: {
		en: 'Wanjiru sends a climate report to Earth every morning, one line per grow module. First the mean temperature of each module. Then the humidity range of each module: the lowest and the highest value side by side.\n\nLast, Earth wants to know which readings were unusual for their own module. Add a column `temp_diff` to `readings` that holds how far each reading is from the mean temperature of its module.',
		de: 'Wanjiru schickt jeden Morgen einen Klimabericht zur Erde, eine Zeile pro Anbaumodul. Zuerst die mittlere Temperatur jedes Moduls. Dann die Spanne der Luftfeuchte jedes Moduls: der niedrigste und der höchste Wert nebeneinander.\n\nZuletzt will die Erde wissen, welche Messungen für ihr eigenes Modul ungewöhnlich waren. Füge `readings` eine Spalte `temp_diff` hinzu, die angibt, wie weit jede Messung von der mittleren Temperatur ihres Moduls entfernt ist.'
	},
	setup,
	start: `${setup}\n\nreadings.head()\n`,
	goals: [
		{
			id: 'mean',
			label: {
				en: 'The mean `temp_c` per `module_id`',
				de: 'Die mittlere `temp_c` pro `module_id`'
			},
			solution: `readings.groupby("module_id")["temp_c"].mean()`
		},
		{
			id: 'range',
			label: {
				en: 'Per `module_id` the lowest and the highest `humidity_pct`, in the columns `min` and `max`',
				de: 'Pro `module_id` die niedrigste und die höchste `humidity_pct`, in den Spalten `min` und `max`'
			},
			solution: `readings.groupby("module_id")["humidity_pct"].agg(["min", "max"])`
		},
		{
			id: 'diff',
			label: {
				en: '`readings` with a new column `temp_diff`: `temp_c` minus the mean `temp_c` of the reading’s module',
				de: '`readings` mit einer neuen Spalte `temp_diff`: `temp_c` minus die mittlere `temp_c` des Moduls der Messung'
			},
			solution: `readings["temp_diff"] = readings["temp_c"] - readings.groupby("module_id")["temp_c"].transform("mean")
readings`
		}
	],
	hints: [
		{
			en: '`readings.groupby("module_id")` splits the table by module. Pick a column with `[...]` and call an aggregation on it.',
			de: '`readings.groupby("module_id")` teilt die Tabelle nach Modul auf. Wähle mit `[...]` eine Spalte und rufe eine Aggregation darauf auf.'
		},
		{
			en: '`agg(["min", "max"])` runs two aggregations at once and gives one column per function.',
			de: '`agg(["min", "max"])` führt zwei Aggregationen auf einmal aus und ergibt eine Spalte pro Funktion.'
		},
		{
			en: 'An aggregation gives one row per module. `transform("mean")` gives the module mean on every row instead, so you can subtract it from `temp_c`.',
			de: 'Eine Aggregation ergibt eine Zeile pro Modul. `transform("mean")` liefert den Modulmittelwert stattdessen auf jeder Zeile, sodass du ihn von `temp_c` abziehen kannst.'
		},
		{
			en: '`readings["temp_diff"] = readings["temp_c"] - readings.groupby("module_id")["temp_c"].transform("mean")`',
			de: '`readings["temp_diff"] = readings["temp_c"] - readings.groupby("module_id")["temp_c"].transform("mean")`'
		}
	],
	success: {
		en: 'Aristarchus is the warm one at about 27.3 °C, Kepler the cool and dry one. Notice that `temp_diff` is NaN where the sensor dropped out: the module mean skips the gap, but a missing reading has no distance to it.',
		de: 'Aristarchus ist mit etwa 27,3 °C das warme Modul, Kepler das kühle und trockene. `temp_diff` ist NaN, wo der Sensor ausgefallen ist: Der Modulmittelwert überspringt die Lücke, aber eine fehlende Messung hat keinen Abstand dazu.'
	}
};

export default [climateReport];
