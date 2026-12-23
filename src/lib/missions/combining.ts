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
		de: 'Kartoffeln führen mit 41,0 kg vor Salat und Tomaten; Basilikum und Erdbeeren sind bisher eher Beilage. Die Pflanzungen 9 und 10 wurden Ende Februar und im März gesät und haben noch nichts zu ernten.'
	}
};

export default [speciesLedger];
