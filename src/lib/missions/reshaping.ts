// Chapter 8 missions: melt, pivot, pivot_table, crosstab.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

rota = pd.read_csv("rota.csv")
harvests = pd.read_csv("harvests.csv")`;

const rotaBoard: Mission = {
	id: 'reshaping-rota-board',
	chapter: 'reshaping',
	title: { en: 'Rota board', de: 'Dienstplantafel' },
	story: {
		en: 'Ayla, the commander, likes the rota as a grid, one column per weekday. For the duty log she needs it long instead: one row per crew member and working day, with the day and the module, and no rows for days off.\n\nFrom that long rota she wants a check table: how many crew members tend each module on each day, one row per module and one column per day. Last, Lucía wants the harvest kg per planting and grade as a table, with 0 where a planting has no harvest of that grade.',
		de: 'Ayla, die Kommandantin, mag den Dienstplan als Raster, eine Spalte pro Wochentag. Fürs Dienstbuch braucht sie ihn aber lang: eine Zeile pro Crewmitglied und Arbeitstag, mit Tag und Modul, und keine Zeilen für freie Tage.\n\nAus dem langen Dienstplan will sie eine Kontrolltabelle: wie viele Crewmitglieder jedes Modul an jedem Tag betreuen, eine Zeile pro Modul und eine Spalte pro Tag. Zuletzt will Lucía die Ernte-kg pro Pflanzung und Güteklasse als Tabelle, mit 0, wo eine Pflanzung keine Ernte dieser Güteklasse hat.'
	},
	setup,
	start: `${setup}\n\nrota\n`,
	goals: [
		{
			id: 'long',
			label: {
				en: 'The rota in long form with the columns `crew_id`, `shift`, `day` and `module_id`, without days off',
				de: 'Der Dienstplan in langer Form mit den Spalten `crew_id`, `shift`, `day` und `module_id`, ohne freie Tage'
			},
			solution: `rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id").dropna()`
		},
		{
			id: 'check',
			label: {
				en: 'The number of crew members per `module_id` (rows) and `day` (columns), 0 where nobody works',
				de: 'Die Anzahl Crewmitglieder pro `module_id` (Zeilen) und `day` (Spalten), 0, wo niemand arbeitet'
			},
			solution: `long = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id").dropna()
pd.crosstab(long["module_id"], long["day"])`
		},
		{
			id: 'kg',
			label: {
				en: 'The summed `kg` per `planting_id` (rows) and `grade` (columns), 0 where there is none',
				de: 'Die summierten `kg` pro `planting_id` (Zeilen) und `grade` (Spalten), 0, wo es keine gibt'
			},
			solution: `harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)`
		}
	],
	hints: [
		{
			en: '`melt` turns columns into rows. `id_vars` are the columns that stay; `var_name` and `value_name` name the two new columns.',
			de: '`melt` macht aus Spalten Zeilen. `id_vars` sind die Spalten, die bleiben; `var_name` und `value_name` benennen die zwei neuen Spalten.'
		},
		{
			en: 'A day off becomes a row with NaN in `module_id`; `dropna()` removes those rows.',
			de: 'Ein freier Tag wird zu einer Zeile mit NaN in `module_id`; `dropna()` entfernt diese Zeilen.'
		},
		{
			en: '`pd.crosstab(rows, columns)` counts how often each pair occurs. `pivot_table(..., aggfunc="sum", fill_value=0)` sums and fills the gaps.',
			de: '`pd.crosstab(zeilen, spalten)` zählt, wie oft jedes Paar vorkommt. `pivot_table(..., aggfunc="sum", fill_value=0)` summiert und füllt die Lücken.'
		},
		{
			en: '`long = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id").dropna()`, then `pd.crosstab(long["module_id"], long["day"])`',
			de: '`long = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id").dropna()`, dann `pd.crosstab(long["module_id"], long["day"])`'
		}
	],
	success: {
		en: 'No module ever has two carers on the same day, and every module has a gap somewhere in the week. Notice that the day columns come out sorted alphabetically, `fri` to `wed`: `crosstab` and `pivot_table` sort their labels, so list the columns yourself if you want Monday first.',
		de: 'Kein Modul hat je zwei Betreuer am selben Tag, und jedes Modul hat irgendwo in der Woche eine Lücke. Die Tagesspalten kommen alphabetisch sortiert heraus, `fri` bis `wed`: `crosstab` und `pivot_table` sortieren ihre Labels, also gib die Spalten selbst an, wenn du Montag zuerst willst.'
	}
};

const climateSetup = `import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
readings["hour"] = readings["taken_at"].dt.hour
crops = pd.read_csv("crops.csv")`;

const climateGrid: Mission = {
	id: 'reshaping-climate-grid',
	chapter: 'reshaping',
	title: { en: 'Climate grid', de: 'Klimaraster' },
	story: {
		en: `For a chart, Wanjiru needs the week's temperatures as a grid: one row per hour and one column per module. The log \`readings\` has one row per module and hour (and a helper column \`hour\`, the hour of the day).

Then she wants the typical day: the mean \`temp_c\` for each hour of the day (rows) and each module (columns). Each hour of the day occurs seven times in the week, so that is more than one value per cell. Last, Priya lists the crops' temperature limits: turn \`crops\` into one row per species and limit (\`temp_min_c\` and \`temp_max_c\`), with the limit's name in \`limit\` and its value in \`temp_c\`.`,
		de: `Für ein Diagramm braucht Wanjiru die Temperaturen der Woche als Raster: eine Zeile pro Stunde und eine Spalte pro Modul. Das Protokoll \`readings\` hat eine Zeile pro Modul und Stunde (und eine Hilfsspalte \`hour\`, die Stunde des Tages).

Dann will sie den typischen Tag: die mittlere \`temp_c\` für jede Stunde des Tages (Zeilen) und jedes Modul (Spalten). Jede Stunde des Tages kommt in der Woche siebenmal vor, es gibt also mehr als einen Wert pro Zelle. Zuletzt listet Priya die Temperaturgrenzen der Kulturen: Forme \`crops\` um in eine Zeile pro Art und Grenze (\`temp_min_c\` und \`temp_max_c\`), mit dem Namen der Grenze in \`limit\` und ihrem Wert in \`temp_c\`.`
	},
	setup: climateSetup,
	start: `${climateSetup}\n\nreadings.head()\n`,
	goals: [
		{
			id: 'grid',
			label: {
				en: '`temp_c` with `taken_at` as rows and `module_id` as columns (168 rows, 5 columns)',
				de: '`temp_c` mit `taken_at` als Zeilen und `module_id` als Spalten (168 Zeilen, 5 Spalten)'
			},
			solution: `readings.pivot(index="taken_at", columns="module_id", values="temp_c")`
		},
		{
			id: 'typical_day',
			label: {
				en: 'The mean `temp_c` per `hour` (rows) and `module_id` (columns): 24 rows, 5 columns',
				de: 'Die mittlere `temp_c` pro `hour` (Zeilen) und `module_id` (Spalten): 24 Zeilen, 5 Spalten'
			},
			solution: `readings.pivot_table(index="hour", columns="module_id", values="temp_c", aggfunc="mean")`
		},
		{
			id: 'limits',
			label: {
				en: '`crops` in long form with the columns `species`, `limit` and `temp_c` (16 rows)',
				de: '`crops` in langer Form mit den Spalten `species`, `limit` und `temp_c` (16 Zeilen)'
			},
			solution: `crops.melt(id_vars="species", value_vars=["temp_min_c", "temp_max_c"], var_name="limit", value_name="temp_c")`
		}
	],
	hints: [
		{
			en: '`pivot(index=..., columns=..., values=...)` reshapes without calculating. It needs every index/column pair to occur only once: one reading per hour and module is exactly that.',
			de: '`pivot(index=..., columns=..., values=...)` formt um, ohne zu rechnen. Es braucht, dass jedes Paar aus Index und Spalte nur einmal vorkommt: eine Messung pro Stunde und Modul ist genau das.'
		},
		{
			en: 'Try `pivot` with `index="hour"`: it raises `ValueError: Index contains duplicate entries`. When cells have several values, use `pivot_table` with an `aggfunc`.',
			de: 'Probiere `pivot` mit `index="hour"`: Es wirft `ValueError: Index contains duplicate entries`. Wenn Zellen mehrere Werte haben, nimm `pivot_table` mit einer `aggfunc`.'
		},
		{
			en: '`melt(id_vars="species", value_vars=[...], var_name="limit", value_name="temp_c")` turns the two limit columns into rows. Without `value_vars`, melt would also take the other columns.',
			de: '`melt(id_vars="species", value_vars=[...], var_name="limit", value_name="temp_c")` macht aus den zwei Grenzspalten Zeilen. Ohne `value_vars` würde melt auch die anderen Spalten nehmen.'
		},
		{
			en: '`readings.pivot_table(index="hour", columns="module_id", values="temp_c", aggfunc="mean")`',
			de: '`readings.pivot_table(index="hour", columns="module_id", values="temp_c", aggfunc="mean")`'
		}
	],
	success: {
		en: 'The grid has 168 rows, and the gaps of the log show up as `NaN`: 3 in KEP (its offline hours) and 2 in PLA. In the typical day, ARI is the warmest module (about 26.4 °C at 03:00) and KEP the coolest (19.1 °C). `pivot` only rearranges, `pivot_table` also calculates, and that is why only the second one accepts repeated pairs.',
		de: 'Das Raster hat 168 Zeilen, und die Lücken des Protokolls erscheinen als `NaN`: 3 bei KEP (seine Offline-Stunden) und 2 bei PLA. Am typischen Tag ist ARI das wärmste Modul (um 03:00 etwa 26.4 °C) und KEP das kühlste (19.1 °C). `pivot` ordnet nur um, `pivot_table` rechnet auch, und deshalb akzeptiert nur Letzteres wiederholte Paare.'
	}
};
export default [rotaBoard, climateGrid];
