// The capstone: one story across the chapters, as a chain of missions. Each step's `setup` is the
// work of the steps before it, written as their reference solutions wrote it, so every step can be
// played on its own. Not a chapter: `chapter` is CAPSTONE, and the missions page lists the steps
// after the chapters.
import type { Mission } from './types.ts';

export const CAPSTONE = 'capstone';

const readAll = `harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])
plantings = pd.read_csv("plantings.csv", parse_dates=["sown"])
crops = pd.read_csv("crops.csv")
modules = pd.read_csv("modules.csv")
full = harvests.merge(plantings, on="planting_id").merge(crops, on="crop_id").merge(modules, on="module_id")`;

const step1Work = `# Step 1: the harvest table
${readAll}
full["days"] = (full["harvested"] - full["sown"]).dt.days`;

const yieldLines = `yield_table = full.groupby(["module_id", "name"]).agg(kg=("kg", "sum"), area_m2=("area_m2", "first")).reset_index()
yield_table["kg_per_m2"] = (yield_table["kg"] / yield_table["area_m2"]).round(2)`;

const inRangeLines = `m = readings.dropna(subset=["temp_c"]).merge(plantings, on="module_id").merge(crops, on="crop_id")
m["in_range"] = m["temp_c"].between(m["temp_min_c"], m["temp_max_c"])`;

// Step 1 ---------------------------------------------------------------------------------------

const setup1 = `import pandas as pd`;

const harvestTable: Mission = {
	id: 'capstone-harvest-table',
	chapter: CAPSTONE,
	title: { en: 'The harvest table', de: 'Die Erntetabelle' },
	story: {
		en: `Mission Control wants a report on the greenhouse's first season by tomorrow, and Ayla, the commander, asks you to write it. Over five steps you'll build it from the raw tables, the way you'd do it on a real project.

Everything starts with one table that has all the facts of each harvest. Read \`harvests.csv\` so that \`harvested\` is a real date, not text. Then attach the planting, the crop and the module to every harvest: \`harvests\` knows the \`planting_id\`, \`plantings\` the \`crop_id\` and \`module_id\`. Last, Ayla wants to know how many days passed between sowing (\`sown\` in \`plantings\`) and each harvest.`,
		de: `Die Missionskontrolle will bis morgen einen Bericht über die erste Saison des Gewächshauses, und Ayla, die Kommandantin, bittet dich, ihn zu schreiben. In fünf Schritten baust du ihn aus den Rohtabellen auf, so wie du es in einem echten Projekt machen würdest.

Alles beginnt mit einer Tabelle, die alle Fakten jeder Ernte enthält. Lies \`harvests.csv\` so ein, dass \`harvested\` ein echtes Datum ist und kein Text. Dann hänge an jede Ernte die Pflanzung, die Kultur und das Modul: \`harvests\` kennt die \`planting_id\`, \`plantings\` die \`crop_id\` und die \`module_id\`. Zuletzt will Ayla wissen, wie viele Tage zwischen der Aussaat (\`sown\` in \`plantings\`) und jeder Ernte vergangen sind.`
	},
	setup: setup1,
	start: `${setup1}\n\nharvests = pd.read_csv("harvests.csv")\nharvests.dtypes\n`,
	goals: [
		{
			id: 'parsed',
			label: {
				en: '`harvests.csv` read with `harvested` as a datetime column',
				de: '`harvests.csv` eingelesen, mit `harvested` als Datumsspalte'
			},
			solution: `pd.read_csv("harvests.csv", parse_dates=["harvested"])`,
			dtypes: true
		},
		{
			id: 'full',
			label: {
				en: 'All 15 harvests with the columns `harvest_id`, `harvested`, `module_id`, `name` (of the module), `species` and `kg`',
				de: 'Alle 15 Ernten mit den Spalten `harvest_id`, `harvested`, `module_id`, `name` (des Moduls), `species` und `kg`'
			},
			solution: `${readAll}
full[["harvest_id", "harvested", "module_id", "name", "species", "kg"]]`
		},
		{
			id: 'days',
			label: {
				en: 'For each harvest: `harvest_id` and `days`, the whole days from sowing to the harvest',
				de: 'Für jede Ernte: `harvest_id` und `days`, die ganzen Tage von der Aussaat bis zur Ernte'
			},
			solution: `${readAll}
full["days"] = (full["harvested"] - full["sown"]).dt.days
full[["harvest_id", "days"]]`
		}
	],
	hints: [
		{
			en: '`pd.read_csv("harvests.csv", parse_dates=["harvested"])` reads the column as `datetime64`. Do the same for `sown` in `plantings.csv`, or the subtraction at the end fails.',
			de: '`pd.read_csv("harvests.csv", parse_dates=["harvested"])` liest die Spalte als `datetime64`. Mach dasselbe mit `sown` in `plantings.csv`, sonst scheitert am Ende die Subtraktion.'
		},
		{
			en: 'Chain the merges: `harvests.merge(plantings, on="planting_id")`, then `.merge(crops, on="crop_id")`, then `.merge(modules, on="module_id")`. Keep the result as `full`; the next steps use it.',
			de: 'Verkette die Merges: `harvests.merge(plantings, on="planting_id")`, dann `.merge(crops, on="crop_id")`, dann `.merge(modules, on="module_id")`. Speichere das Ergebnis als `full`; die nächsten Schritte brauchen es.'
		},
		{
			en: 'Two dates subtracted give a `Timedelta`; `.dt.days` turns it into whole days.',
			de: 'Zwei subtrahierte Datumswerte ergeben ein `Timedelta`; `.dt.days` macht ganze Tage daraus.'
		},
		{
			en: '`full["days"] = (full["harvested"] - full["sown"]).dt.days`, then `full[["harvest_id", "days"]]`',
			de: '`full["days"] = (full["harvested"] - full["sown"]).dt.days`, dann `full[["harvest_id", "days"]]`'
		}
	],
	success: {
		en: 'All 15 harvests made it through the three merges: each harvest has its planting, and each planting its crop and module. If a key had been missing, an inner merge would have dropped the row without a word, so check `len(full)` after a merge. The potatoes in Tycho took the longest, 100 days; the basil in Copernicus only 30.',
		de: 'Alle 15 Ernten haben die drei Merges überstanden: Jede Ernte hat ihre Pflanzung und jede Pflanzung ihre Kultur und ihr Modul. Hätte ein Schlüssel gefehlt, hätte ein Inner-Merge die Zeile kommentarlos verloren, prüfe also nach einem Merge `len(full)`. Die Kartoffeln in Tycho haben am längsten gebraucht, 100 Tage; das Basilikum in Copernicus nur 30.'
	}
};

// Step 2 ---------------------------------------------------------------------------------------

const setup2 = `import pandas as pd

${step1Work}`;

const yieldStep: Mission = {
	id: 'capstone-yield',
	chapter: CAPSTONE,
	title: { en: 'Yield per square metre', de: 'Ertrag pro Quadratmeter' },
	story: {
		en: `The editor already holds your work from step 1: \`full\` has one row per harvest with its crop and module.

The first section of the report compares the modules. Total kg alone is unfair: Tycho is more than twice as big as Plato. So Ayla wants the kg per module, then a table of the modules ranked by kg per m² of floor area. The report opens with one number for the whole greenhouse: all kg harvested divided by the area of all five modules.`,
		de: `Im Editor steht schon deine Arbeit aus Schritt 1: \`full\` hat eine Zeile pro Ernte mit ihrer Kultur und ihrem Modul.

Der erste Abschnitt des Berichts vergleicht die Module. Die kg allein sind unfair: Tycho ist mehr als doppelt so groß wie Plato. Ayla will also die kg pro Modul, dann eine Tabelle der Module, geordnet nach kg pro m² Grundfläche. Der Bericht beginnt mit einer Zahl für das ganze Gewächshaus: alle geernteten kg geteilt durch die Fläche aller fünf Module.`
	},
	setup: setup2,
	start: `${setup2}\n\nfull.head()\n`,
	goals: [
		{
			id: 'kg',
			label: {
				en: 'The total `kg` per `module_id`',
				de: 'Die gesamten `kg` pro `module_id`'
			},
			solution: `full.groupby("module_id")["kg"].sum()`
		},
		{
			id: 'per_m2',
			label: {
				en: 'One row per module with `module_id`, `name`, `kg`, `area_m2` and `kg_per_m2` (rounded to 2 decimals), best first',
				de: 'Eine Zeile pro Modul mit `module_id`, `name`, `kg`, `area_m2` und `kg_per_m2` (auf 2 Nachkommastellen gerundet), das beste zuerst'
			},
			solution: `${yieldLines}
yield_table.sort_values("kg_per_m2", ascending=False)`
		},
		{
			id: 'greenhouse',
			label: {
				en: 'The kg per m² of the whole greenhouse, rounded to 2 decimals',
				de: 'Die kg pro m² des ganzen Gewächshauses, auf 2 Nachkommastellen gerundet'
			},
			solution: `round(full["kg"].sum() / modules["area_m2"].sum(), 2)`
		}
	],
	hints: [
		{
			en: '`full.groupby("module_id")["kg"].sum()` gives the kg per module.',
			de: '`full.groupby("module_id")["kg"].sum()` ergibt die kg pro Modul.'
		},
		{
			en: 'For the table, group by both `module_id` and `name` (a module has one name) and use named aggregation: `kg=("kg", "sum")` and `area_m2=("area_m2", "first")`. Then add `kg_per_m2` and sort with `ascending=False`.',
			de: 'Für die Tabelle gruppierst du nach `module_id` und `name` (ein Modul hat einen Namen) und nutzt benannte Aggregation: `kg=("kg", "sum")` und `area_m2=("area_m2", "first")`. Dann `kg_per_m2` ergänzen und mit `ascending=False` sortieren.'
		},
		{
			en: 'Careful with the area: `full` has one row per harvest, so `full["area_m2"]` repeats a module’s area for every one of its harvests. The area of the greenhouse is in `modules`.',
			de: 'Vorsicht bei der Fläche: `full` hat eine Zeile pro Ernte, also wiederholt `full["area_m2"]` die Fläche eines Moduls bei jeder seiner Ernten. Die Fläche des Gewächshauses steht in `modules`.'
		},
		{
			en: '`round(full["kg"].sum() / modules["area_m2"].sum(), 2)`',
			de: '`round(full["kg"].sum() / modules["area_m2"].sum(), 2)`'
		}
	],
	success: {
		en: 'Tycho brought in the most, 41.0 kg, but per m² Aristarchus leads with 1.24 kg, and Copernicus comes last with 0.66. The whole greenhouse made 0.95 kg per m². Dividing by `full["area_m2"].sum()` gives 0.34, because every harvest adds its module’s area once more. The mean of the five `kg_per_m2` values, 0.97, is off too: it weighs little Plato as much as big Tycho.',
		de: 'Tycho hat am meisten eingebracht, 41,0 kg, aber pro m² führt Aristarchus mit 1,24 kg, und Copernicus ist mit 0,66 Letzter. Das ganze Gewächshaus kam auf 0,95 kg pro m². Teilst du durch `full["area_m2"].sum()`, kommt 0,34 heraus, weil jede Ernte die Fläche ihres Moduls noch einmal addiert. Auch der Mittelwert der fünf `kg_per_m2`-Werte, 0,97, liegt daneben: Er gewichtet das kleine Plato so stark wie das große Tycho.'
	}
};

// Step 3 ---------------------------------------------------------------------------------------

const onSchedule: Mission = {
	id: 'capstone-on-schedule',
	chapter: CAPSTONE,
	title: { en: 'On schedule?', de: 'Im Zeitplan?' },
	story: {
		en: `The seed catalogue in \`crops\` promises a harvest after \`days_to_harvest\` days. Mission Control wants to know if the crops keep that promise on the Moon.

Only the **first** harvest of a planting counts here: lettuce and tomatoes are picked several times. Find the date of each planting's first harvest. Then work out, per planting, how many days later than promised that first harvest came (a negative number means early). Last, list only the plantings that were not on time.`,
		de: `Der Saatgutkatalog in \`crops\` verspricht eine Ernte nach \`days_to_harvest\` Tagen. Die Missionskontrolle will wissen, ob die Pflanzen das Versprechen auf dem Mond halten.

Hier zählt nur die **erste** Ernte einer Pflanzung: Salat und Tomaten werden mehrmals gepflückt. Finde das Datum der ersten Ernte jeder Pflanzung. Rechne dann pro Pflanzung aus, wie viele Tage später als versprochen diese erste Ernte kam (eine negative Zahl heißt: früher). Zuletzt liste nur die Pflanzungen auf, die nicht pünktlich waren.`
	},
	setup: setup2,
	start: `${setup2}\n\nfull[["planting_id", "species", "sown", "harvested", "days", "days_to_harvest"]]\n`,
	goals: [
		{
			id: 'first',
			label: {
				en: 'The date of the first harvest per `planting_id`',
				de: 'Das Datum der ersten Ernte pro `planting_id`'
			},
			solution: `full.groupby("planting_id")["harvested"].min()`
		},
		{
			id: 'late',
			label: {
				en: 'Per `planting_id`: the days from sowing to the first harvest minus `days_to_harvest`',
				de: 'Pro `planting_id`: die Tage von der Aussaat bis zur ersten Ernte minus `days_to_harvest`'
			},
			solution: `first = full.groupby("planting_id").agg(days=("days", "min"), days_to_harvest=("days_to_harvest", "first"))
first["days"] - first["days_to_harvest"]`
		},
		{
			id: 'off',
			label: {
				en: 'Only the plantings whose first harvest came early or late, with that difference',
				de: 'Nur die Pflanzungen, deren erste Ernte früher oder später kam, mit dieser Differenz'
			},
			solution: `first = full.groupby("planting_id").agg(days=("days", "min"), days_to_harvest=("days_to_harvest", "first"))
late = first["days"] - first["days_to_harvest"]
late[late.abs() > 0]`
		}
	],
	hints: [
		{
			en: 'The first harvest is the earliest date: `groupby("planting_id")["harvested"].min()`.',
			de: 'Die erste Ernte ist das früheste Datum: `groupby("planting_id")["harvested"].min()`.'
		},
		{
			en: 'Every row of a planting has the same `days_to_harvest`. Named aggregation gets both numbers per planting: `agg(days=("days", "min"), days_to_harvest=("days_to_harvest", "first"))`. Subtract the two columns.',
			de: 'Jede Zeile einer Pflanzung hat dasselbe `days_to_harvest`. Benannte Aggregation holt beide Zahlen pro Pflanzung: `agg(days=("days", "min"), days_to_harvest=("days_to_harvest", "first"))`. Subtrahiere die beiden Spalten.'
		},
		{
			en: 'Look at the strawberries before you filter: they have no `days_to_harvest`. What does `late != 0` say about a `NaN`?',
			de: 'Schau dir vor dem Filtern die Erdbeeren an: Sie haben kein `days_to_harvest`. Was sagt `late != 0` über ein `NaN`?'
		},
		{
			en: '`late[late.abs() > 0]`: a comparison with `NaN` is False, except `!=`.',
			de: '`late[late.abs() > 0]`: Ein Vergleich mit `NaN` ist False, außer `!=`.'
		}
	],
	success: {
		en: 'Five plantings came exactly on schedule. The dwarf tomatoes (planting 2) were one day late, the lettuce in Plato (planting 4) one day early. The strawberries are everbearing and have no `days_to_harvest`, so their difference is `NaN`, and `NaN != 0` is True: `late[late != 0]` would have listed them as late.',
		de: 'Fünf Pflanzungen kamen genau nach Plan. Die Zwergtomaten (Pflanzung 2) waren einen Tag zu spät, der Salat in Plato (Pflanzung 4) einen Tag zu früh. Die Erdbeeren tragen immer wieder und haben kein `days_to_harvest`, ihre Differenz ist also `NaN`, und `NaN != 0` ist True: `late[late != 0]` hätte sie als verspätet aufgeführt.'
	}
};

// Step 4 ---------------------------------------------------------------------------------------

const setup4 = `import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
plantings = pd.read_csv("plantings.csv", parse_dates=["sown"])
crops = pd.read_csv("crops.csv")`;

const climateStep: Mission = {
	id: 'capstone-climate',
	chapter: CAPSTONE,
	title: { en: 'Climate check', de: 'Klimacheck' },
	story: {
		en: `The report also has to say whether the modules suit their crops. \`readings_week\` holds one reading per module and hour for the last week. Every crop in \`crops\` has an ideal range from \`temp_min_c\` to \`temp_max_c\`.

First count, per module, the hours that have a temperature at all: a logger can be offline, a sensor can drop out. Then work out, for each planting, the share of those hours in which its module stayed inside the range of its crop. Last, Ayla wants the plantings that were in range less than 90 % of the time.`,
		de: `Der Bericht muss auch sagen, ob die Module zu ihren Pflanzen passen. \`readings_week\` enthält eine Messung pro Modul und Stunde für die letzte Woche. Jede Kultur in \`crops\` hat einen idealen Bereich von \`temp_min_c\` bis \`temp_max_c\`.

Zähle zuerst pro Modul die Stunden, die überhaupt eine Temperatur haben: Ein Logger kann ausfallen, ein Sensor kann aussetzen. Rechne dann für jede Pflanzung aus, in welchem Anteil dieser Stunden ihr Modul im Bereich ihrer Kultur blieb. Zuletzt will Ayla die Pflanzungen, die weniger als 90 % der Zeit im Bereich waren.`
	},
	setup: setup4,
	start: `${setup4}\n\nreadings.head()\n`,
	goals: [
		{
			id: 'hours',
			label: {
				en: 'Per `module_id`: the number of hours with a `temp_c` value',
				de: 'Pro `module_id`: die Zahl der Stunden mit einem Wert in `temp_c`'
			},
			solution: `readings.groupby("module_id")["temp_c"].count()`
		},
		{
			id: 'share',
			label: {
				en: 'Per `planting_id`: the share (0 to 1) of the hours with a temperature in which it lay between `temp_min_c` and `temp_max_c` (both included)',
				de: 'Pro `planting_id`: der Anteil (0 bis 1) der Stunden mit einer Temperatur, in denen sie zwischen `temp_min_c` und `temp_max_c` lag (beide eingeschlossen)'
			},
			solution: `${inRangeLines}
m.groupby("planting_id")["in_range"].mean()`
		},
		{
			id: 'below',
			label: {
				en: 'Only the plantings with a share below 0.9, with their share',
				de: 'Nur die Pflanzungen mit einem Anteil unter 0,9, mit ihrem Anteil'
			},
			solution: `${inRangeLines}
share = m.groupby("planting_id")["in_range"].mean()
share[share < 0.9]`
		}
	],
	hints: [
		{
			en: '`count()` counts the values that are not missing; `size()` counts rows.',
			de: '`count()` zählt die Werte, die nicht fehlen; `size()` zählt Zeilen.'
		},
		{
			en: 'Merge `readings` with `plantings` on `module_id` (each reading then appears once per planting of its module), then with `crops` on `crop_id`. `temp_c.between(temp_min_c, temp_max_c)` gives True or False per row, and the mean of booleans is the share of True.',
			de: 'Merge `readings` mit `plantings` über `module_id` (jede Messung erscheint dann einmal pro Pflanzung ihres Moduls), dann mit `crops` über `crop_id`. `temp_c.between(temp_min_c, temp_max_c)` ergibt True oder False pro Zeile, und der Mittelwert von Booleans ist der Anteil von True.'
		},
		{
			en: '`between` returns False for a `NaN` temperature, so a missing hour would count as out of range. Drop those rows first: `readings.dropna(subset=["temp_c"])`.',
			de: '`between` liefert False für eine `NaN`-Temperatur, eine fehlende Stunde würde also als außerhalb zählen. Entferne diese Zeilen zuerst: `readings.dropna(subset=["temp_c"])`.'
		},
		{
			en: '`share = m.groupby("planting_id")["in_range"].mean()`, then `share[share < 0.9]`',
			de: '`share = m.groupby("planting_id")["in_range"].mean()`, dann `share[share < 0.9]`'
		}
	],
	success: {
		en: 'Kepler has 165 hours (its logger was offline for 3), Plato 166 (two sensor dropouts), the others all 168. The dwarf tomatoes in Aristarchus were in range only a third of the time: ARI runs at 26 °C on average, and Micro Tom wants 26 at most. The potatoes in Tycho (0.5) and the lettuce in Plato (0.6) get too warm while the lights are on. Without `dropna`, Plato’s two missing hours count as out of range: its lettuce drops to 0.595 and its strawberries from 1.0 to 0.988.',
		de: 'Kepler hat 165 Stunden (sein Logger war 3 Stunden aus), Plato 166 (zwei Sensoraussetzer), die anderen je 168. Die Zwergtomaten in Aristarchus waren nur ein Drittel der Zeit im Bereich: ARI läuft im Schnitt bei 26 °C, und Micro Tom will höchstens 26. Die Kartoffeln in Tycho (0,5) und der Salat in Plato (0,6) werden zu warm, solange das Licht an ist. Ohne `dropna` zählen Platos zwei fehlende Stunden als außerhalb: Sein Salat fällt auf 0,595 und seine Erdbeeren von 1,0 auf 0,988.'
	}
};

// Step 5 ---------------------------------------------------------------------------------------

const setup5 = `import pandas as pd

${step1Work}

# Step 2: yield per module
${yieldLines}

# Step 4: share of hours in each crop's temperature range
readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
${inRangeLines}
climate = m.groupby(["planting_id", "module_id"])["in_range"].mean().reset_index(name="share")`;

const reportLines = `worst = climate.groupby("module_id")["share"].min().round(3).reset_index(name="worst_share")
report = yield_table.merge(worst, on="module_id")[["module_id", "name", "kg_per_m2", "worst_share"]]`;

const reportStep: Mission = {
	id: 'capstone-report',
	chapter: CAPSTONE,
	title: { en: 'Send the report', de: 'Den Bericht abschicken' },
	story: {
		en: `The editor holds your work so far: \`yield_table\` from step 2 and \`climate\` from step 4 (one row per planting with its \`module_id\` and \`share\`). Time to put the report together.

It opens with the trend: the kg harvested per week, with weeks ending on Sunday, and the running total next to it. The main table has one row per module: its kg per m² and how its worst-off planting fared in the climate check. The uplink to Earth takes CSV text, so send that table as CSV, best module first, without the row numbers.`,
		de: `Im Editor steht deine bisherige Arbeit: \`yield_table\` aus Schritt 2 und \`climate\` aus Schritt 4 (eine Zeile pro Pflanzung mit ihrer \`module_id\` und \`share\`). Zeit, den Bericht zusammenzusetzen.

Er beginnt mit dem Verlauf: die geernteten kg pro Woche, mit Wochen, die am Sonntag enden, und daneben die laufende Summe. Die Haupttabelle hat eine Zeile pro Modul: seine kg pro m² und wie seine am schlechtesten gestellte Pflanzung im Klimacheck abgeschnitten hat. Die Verbindung zur Erde nimmt CSV-Text, schick diese Tabelle also als CSV, das beste Modul zuerst, ohne die Zeilennummern.`
	},
	setup: setup5,
	start: `${setup5}\n\nclimate\n`,
	goals: [
		{
			id: 'weekly',
			label: {
				en: 'Per week (ending on Sunday): `kg`, the kg harvested, and `total`, the running total',
				de: 'Pro Woche (endet am Sonntag): `kg`, die geernteten kg, und `total`, die laufende Summe'
			},
			solution: `weekly = harvests.resample("W", on="harvested")["kg"].sum().to_frame()
weekly["total"] = weekly["kg"].cumsum()
weekly`
		},
		{
			id: 'report',
			label: {
				en: 'One row per module with `module_id`, `name`, `kg_per_m2` and `worst_share`, the lowest `share` of its plantings rounded to 3 decimals',
				de: 'Eine Zeile pro Modul mit `module_id`, `name`, `kg_per_m2` und `worst_share`, dem niedrigsten `share` seiner Pflanzungen, auf 3 Nachkommastellen gerundet'
			},
			solution: `${reportLines}
report`
		},
		{
			id: 'csv',
			label: {
				en: 'That table as CSV text in this column order, best `kg_per_m2` first, without the row numbers',
				de: 'Diese Tabelle als CSV-Text in dieser Spaltenreihenfolge, das beste `kg_per_m2` zuerst, ohne die Zeilennummern'
			},
			solution: `${reportLines}
report.sort_values("kg_per_m2", ascending=False).to_csv(index=False)`
		}
	],
	hints: [
		{
			en: '`harvests.resample("W", on="harvested")["kg"].sum()` adds up the kg per week; `"W"` weeks end on Sunday. `.cumsum()` on that gives the running total.',
			de: '`harvests.resample("W", on="harvested")["kg"].sum()` addiert die kg pro Woche; `"W"`-Wochen enden am Sonntag. `.cumsum()` darauf ergibt die laufende Summe.'
		},
		{
			en: 'The worst share per module: `climate.groupby("module_id")["share"].min()`. Make it a column with `reset_index(name="worst_share")` and merge it into `yield_table` on `module_id`.',
			de: 'Der schlechteste Anteil pro Modul: `climate.groupby("module_id")["share"].min()`. Mach mit `reset_index(name="worst_share")` eine Spalte daraus und merge sie über `module_id` in `yield_table`.'
		},
		{
			en: '`to_csv()` without a file name returns the text; `index=False` leaves out the row numbers. Sort before you write.',
			de: '`to_csv()` ohne Dateinamen gibt den Text zurück; `index=False` lässt die Zeilennummern weg. Sortiere vor dem Schreiben.'
		},
		{
			en: '`report.sort_values("kg_per_m2", ascending=False).to_csv(index=False)`',
			de: '`report.sort_values("kg_per_m2", ascending=False).to_csv(index=False)`'
		}
	],
	success: {
		en: 'The report is on its way: 146.6 kg in the first season, 79.7 of them in the week to 10 March. The last week ends on Sunday 17 March, three days after the data stops, so its 56.1 kg are only part of a week. And the table holds the headline: Aristarchus has the best yield per m² but the worst climate for one of its crops (0.333). Its Lunar Red tomatoes are fine; the dwarf ones would do better in a cooler module.',
		de: 'Der Bericht ist unterwegs: 146,6 kg in der ersten Saison, 79,7 davon in der Woche bis zum 10. März. Die letzte Woche endet am Sonntag, dem 17. März, drei Tage nach dem Ende der Daten, ihre 56,1 kg sind also nur ein Teil einer Woche. Und die Tabelle enthält die Schlagzeile: Aristarchus hat den besten Ertrag pro m², aber das schlechteste Klima für eine seiner Kulturen (0,333). Seinen Lunar-Red-Tomaten geht es gut; die Zwergtomaten wären in einem kühleren Modul besser aufgehoben.'
	}
};

export default [harvestTable, yieldStep, onSchedule, climateStep, reportStep];
