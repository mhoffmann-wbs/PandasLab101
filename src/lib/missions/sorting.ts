// Chapter 5 missions: sorting and ranking.
import type { Mission } from './types.ts';

const setup = `import pandas as pd

harvests = pd.read_csv("harvests.csv")`;

const harvestPodium: Mission = {
	id: 'sorting-harvest-podium',
	chapter: 'sorting',
	title: { en: 'Harvest podium', de: 'Ernte-Podium' },
	story: {
		en:
			`Kenji wants a small contest for the end of the week: which harvests were the heaviest? First list the three heaviest harvests. Then sort the whole ledger by grade, A to C, with the heaviest harvest first within each grade. Last add a column ` +
			'`place`' +
			` that ranks every harvest by weight, 1 for the heaviest. Harvests with the same weight share the better place.`,
		de:
			`Kenji will zum Wochenende einen kleinen Wettbewerb: Welche Ernten waren die schwersten? Liste zuerst die drei schwersten Ernten auf. Sortiere dann das ganze Erntebuch nach Güteklasse, A bis C, und innerhalb jeder Güteklasse die schwerste Ernte zuerst. Füge zuletzt eine Spalte ` +
			'`place`' +
			` hinzu, die jede Ernte nach Gewicht einordnet, 1 für die schwerste. Ernten mit gleichem Gewicht teilen sich den besseren Platz.`
	},
	setup,
	start: `${setup}\n\nharvests.head()\n`,
	goals: [
		{
			id: 'top3',
			label: {
				en: 'The three harvests with the highest `kg` (all columns), the heaviest first',
				de: 'Die drei Ernten mit dem höchsten `kg` (alle Spalten), die schwerste zuerst'
			},
			solution: `harvests.nlargest(3, "kg")`
		},
		{
			id: 'by_grade',
			label: {
				en: 'All harvests (all columns) sorted by `grade` from A to C, and within each grade by `kg` from heaviest to lightest; the harvest without a grade comes last',
				de: 'Alle Ernten (alle Spalten) nach `grade` von A bis C sortiert, innerhalb jeder Güteklasse nach `kg` vom schwersten zum leichtesten; die Ernte ohne Güteklasse steht ganz am Ende'
			},
			solution: `harvests.sort_values(["grade", "kg"], ascending=[True, False])`
		},
		{
			id: 'place',
			label: {
				en: 'All columns of `harvests` plus a new column `place`: 1 for the heaviest harvest; harvests with equal weight share the better place (the two 8.4 kg harvests both get 6)',
				de: 'Alle Spalten von `harvests` plus eine neue Spalte `place`: 1 für die schwerste Ernte; Ernten mit gleichem Gewicht teilen sich den besseren Platz (die zwei Ernten mit 8.4 kg bekommen beide die 6)'
			},
			solution: `harvests.assign(place=harvests["kg"].rank(ascending=False, method="min"))`
		}
	],
	hints: [
		{
			en: 'There is a method for "the n largest rows by a column": `nlargest(n, column)`.',
			de: 'Es gibt eine Methode für „die n größten Zeilen nach einer Spalte“: `nlargest(n, spalte)`.'
		},
		{
			en: '`sort_values` takes a list of columns and a list of `ascending` flags, one per column. Missing values go last by default.',
			de: '`sort_values` nimmt eine Liste von Spalten und eine Liste von `ascending`-Flags, eines pro Spalte. Fehlende Werte stehen standardmäßig am Ende.'
		},
		{
			en: '`rank()` gives each value its place. `ascending=False` makes the largest value place 1, and `method="min"` gives tied values the lowest (best) place of their group.',
			de: '`rank()` gibt jedem Wert seinen Platz. Mit `ascending=False` bekommt der größte Wert Platz 1, und `method="min"` gibt gleichen Werten den niedrigsten (besten) Platz ihrer Gruppe.'
		},
		{
			en: '`harvests.assign(place=harvests["kg"].rank(ascending=False, method="min"))`',
			de: '`harvests.assign(place=harvests["kg"].rank(ascending=False, method="min"))`'
		}
	],
	success: {
		en: 'The podium is 41.0 kg (the Tycho potatoes), 22.5 kg and 14.8 kg. With `method="min"` the two 8.4 kg harvests both take place 6 and the next one is 8; other methods such as "average" or "first" would split the tie differently.',
		de: 'Das Podium bilden 41.0 kg (die Kartoffeln aus Tycho), 22.5 kg und 14.8 kg. Mit `method="min"` belegen die zwei Ernten mit 8.4 kg beide Platz 6, und die nächste hat Platz 8; andere Methoden wie „average“ oder „first“ würden den Gleichstand anders auflösen.'
	}
};

export default [harvestPodium];
