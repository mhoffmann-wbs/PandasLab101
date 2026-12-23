// Chapter 7 missions: merge, concat, join.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

harvests = pd.read_csv("harvests.csv")
plantings = pd.read_csv("plantings.csv")
crops = pd.read_csv("crops.csv")`;

const speciesLedger: Mission = {
	id: 'combining-species-ledger',
	chapter: 'combining',
	title: { en: 'Species ledger', de: 'Artenbuch' },
	story: {
		en: 'Priya plans the menu for next week and needs to know what the greenhouse has grown so far. The harvest log only knows a `planting_id`; which crop that was is in `plantings`, and the name of the crop is in `crops`.\n\nFirst give her the harvest log with the species of every harvest. Then the total kg per species. Last, she asks which plantings have no harvest yet, so she knows what is still to come.',
		de: 'Priya plant das Menü der nächsten Woche und muss wissen, was das Gewächshaus bisher geerntet hat. Das Ernteprotokoll kennt nur eine `planting_id`; welche Kultur das war, steht in `plantings`, und der Name der Kultur in `crops`.\n\nGib ihr zuerst das Ernteprotokoll mit der Art jeder Ernte. Dann die gesamten kg pro Art. Zuletzt fragt sie, welche Pflanzungen noch keine Ernte haben, damit sie weiß, was noch kommt.'
	},
	setup,
	start: `${setup}\n\nharvests.head()\n`,
	goals: [
		{
			id: 'species',
			label: {
				en: 'Every harvest with the columns `harvest_id`, `species` and `kg`',
				de: 'Jede Ernte mit den Spalten `harvest_id`, `species` und `kg`'
			},
			solution: `harvests.merge(plantings, on="planting_id").merge(crops, on="crop_id")[["harvest_id", "species", "kg"]]`
		},
		{
			id: 'total',
			label: {
				en: 'The total `kg` per `species`',
				de: 'Die gesamten `kg` pro `species`'
			},
			solution: `full = harvests.merge(plantings, on="planting_id").merge(crops, on="crop_id")
full.groupby("species")["kg"].sum()`
		},
		{
			id: 'waiting',
			label: {
				en: 'The rows of `plantings` that have no harvest yet (only the columns of `plantings`)',
				de: 'Die Zeilen von `plantings`, die noch keine Ernte haben (nur die Spalten von `plantings`)'
			},
			solution: `plantings[~plantings["planting_id"].isin(harvests["planting_id"])]`
		}
	],
	hints: [
		{
			en: '`harvests.merge(plantings, on="planting_id")` attaches the planting to every harvest. A second `.merge(crops, on="crop_id")` attaches the crop.',
			de: '`harvests.merge(plantings, on="planting_id")` hängt an jede Ernte die Pflanzung. Ein zweites `.merge(crops, on="crop_id")` hängt die Kultur an.'
		},
		{
			en: 'With `species` next to `kg`, a `groupby("species")["kg"].sum()` answers the second question.',
			de: 'Mit `species` neben `kg` beantwortet `groupby("species")["kg"].sum()` die zweite Frage.'
		},
		{
			en: 'An inner merge drops plantings without a harvest. `how="left", indicator=True` keeps them and marks them `left_only`; `isin` finds them without a merge.',
			de: 'Ein Inner-Merge verliert Pflanzungen ohne Ernte. `how="left", indicator=True` behält sie und markiert sie als `left_only`; `isin` findet sie ohne Merge.'
		},
		{
			en: '`plantings[~plantings["planting_id"].isin(harvests["planting_id"])]`',
			de: '`plantings[~plantings["planting_id"].isin(harvests["planting_id"])]`'
		}
	],
	success: {
		en: 'Potatoes lead with 41.0 kg, ahead of lettuce and tomatoes; basil and strawberries are a garnish so far. Plantings 9 and 10 were sown in late February and March and have nothing to harvest yet.',
		de: 'Kartoffeln führen mit 41.0 kg vor Salat und Tomaten; Basilikum und Erdbeeren sind bisher eher Beilage. Die Pflanzungen 9 und 10 wurden Ende Februar und im März gesät und haben noch nichts zu ernten.'
	}
};

const rosterSetup = `import pandas as pd

crew = pd.read_csv("crew.csv")
rota = pd.read_csv("rota.csv")
plantings = pd.read_csv("plantings.csv")
modules = pd.read_csv("modules.csv")`;

const crewRoster: Mission = {
	id: 'combining-crew-roster',
	chapter: 'combining',
	title: { en: 'Crew roster', de: 'Crew-Einsatzplan' },
	story: {
		en: `Ayla prints the duty list for the door of the airlock. \`crew\` has everybody, \`rota\` says who tends which module and in which shift, but only for the people on the weekly rota.

First she wants **all six** crew members with their shift, so the people without a rota row must still appear. Then she wants to know where everybody works on Monday: \`rota\` has the module code in \`mon\`, and \`modules\` has the module name and zone behind the key \`module_id\`. The two keys have different names. Last, Kenji wants the total number of \`plants\` per \`zone\`.`,
		de: `Ayla druckt die Dienstliste für die Schleusentür. \`crew\` enthält alle, \`rota\` sagt, wer welches Modul in welcher Schicht betreut, aber nur für die Leute im Wochendienstplan.

Zuerst will sie **alle sechs** Crewmitglieder mit ihrer Schicht, die Leute ohne Dienstplan-Zeile müssen also trotzdem erscheinen. Dann will sie wissen, wo am Montag wer arbeitet: \`rota\` hat den Modulcode in \`mon\`, und \`modules\` hat Modulname und Zone hinter dem Schlüssel \`module_id\`. Die beiden Schlüssel heißen verschieden. Zuletzt will Kenji die Gesamtzahl der \`plants\` pro \`zone\`.`
	},
	setup: rosterSetup,
	start: `${rosterSetup}\n\ncrew\n`,
	goals: [
		{
			id: 'all_crew',
			label: {
				en: 'All 6 crew members with the columns `name` and `shift` (`shift` is empty for people without a rota row)',
				de: 'Alle 6 Crewmitglieder mit den Spalten `name` und `shift` (`shift` ist leer bei Leuten ohne Dienstplan-Zeile)'
			},
			solution: `crew.merge(rota, on="crew_id", how="left")[["name", "shift"]]`
		},
		{
			id: 'monday',
			label: {
				en: 'For each rota row with a module on Monday: the columns `crew_id`, `name` (of the module) and `zone`',
				de: 'Für jede Dienstplan-Zeile mit einem Modul am Montag: die Spalten `crew_id`, `name` (des Moduls) und `zone`'
			},
			solution: `rota.merge(modules, left_on="mon", right_on="module_id")[["crew_id", "name", "zone"]]`
		},
		{
			id: 'zone_plants',
			label: {
				en: 'The total `plants` per `zone`',
				de: 'Die gesamten `plants` pro `zone`'
			},
			solution: `plantings.merge(modules, on="module_id").groupby("zone")["plants"].sum()`
		}
	],
	hints: [
		{
			en: 'The default `merge` is an inner merge and drops rows without a partner. `how="left"` keeps every row of the left table, here `crew`.',
			de: 'Der Standard-`merge` ist ein Inner-Merge und verliert Zeilen ohne Partner. `how="left"` behält jede Zeile der linken Tabelle, hier `crew`.'
		},
		{
			en: 'When the key columns have different names, give both: `left_on="mon", right_on="module_id"`. Both key columns stay in the result.',
			de: 'Wenn die Schlüsselspalten verschieden heißen, gib beide an: `left_on="mon", right_on="module_id"`. Beide Schlüsselspalten bleiben im Ergebnis.'
		},
		{
			en: '`plantings` and `modules` share `module_id`. After the merge, `groupby("zone")["plants"].sum()` adds up per zone.',
			de: '`plantings` und `modules` teilen `module_id`. Nach dem Merge addiert `groupby("zone")["plants"].sum()` pro Zone.'
		},
		{
			en: '`crew.merge(rota, on="crew_id", how="left")[["name", "shift"]]` and `rota.merge(modules, left_on="mon", right_on="module_id")[["crew_id", "name", "zone"]]`',
			de: '`crew.merge(rota, on="crew_id", how="left")[["name", "shift"]]` und `rota.merge(modules, left_on="mon", right_on="module_id")[["crew_id", "name", "zone"]]`'
		}
	],
	success: {
		en: 'Ayla Demir, the commander, has `NaN` as her shift: she is not on the rota, and only the left merge keeps her. On Monday only four people have a module: Kenji, Lucía, Jonas and Priya (Wanjiru has the day off, so her `mon` is empty and finds no partner). The north zone holds 190 plants, the south 154 and the core 60.',
		de: 'Ayla Demir, die Kommandantin, hat `NaN` als Schicht: Sie steht nicht im Dienstplan, und nur der Left-Merge behält sie. Am Montag haben nur vier Leute ein Modul: Kenji, Lucía, Jonas und Priya (Wanjiru hat frei, ihr `mon` ist leer und findet keinen Partner). Die Nordzone hat 190 Pflanzen, die Südzone 154 und der Kern 60.'
	}
};
export default [speciesLedger, crewRoster];
