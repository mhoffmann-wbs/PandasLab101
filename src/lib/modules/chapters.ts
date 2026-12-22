import type { Localized } from '#lib/i18n/langs.ts';

export interface Chapter {
	id: string;
	number: number;
	title: Localized;
	summary: Localized;
}

/** Chapter order here is the order in navigation and on the start page. Numbered from 0. */
export const chapters: Chapter[] = [
	{
		id: 'frames',
		number: 0,
		title: { en: 'Series & DataFrames', de: 'Series & DataFrames' },
		summary: {
			en: 'The two building blocks of pandas: a labelled column and a table of them.',
			de: 'Die zwei Bausteine von pandas: eine beschriftete Spalte und eine Tabelle daraus.'
		}
	},
	{
		id: 'reading',
		number: 1,
		title: { en: 'Reading & inspecting', de: 'Einlesen & Inspizieren' },
		summary: {
			en: 'Load a CSV file and get to know it: first rows, types, summary statistics.',
			de: 'Eine CSV-Datei laden und kennenlernen: erste Zeilen, Typen, Kennzahlen.'
		}
	},
	{
		id: 'selecting',
		number: 2,
		title: { en: 'Selecting rows & columns', de: 'Zeilen & Spalten auswählen' },
		summary: {
			en: 'Pick columns, filter rows with boolean masks, and use loc and iloc.',
			de: 'Spalten auswählen, Zeilen mit booleschen Masken filtern, loc und iloc nutzen.'
		}
	},
	{
		id: 'columns',
		number: 3,
		title: { en: 'Computing columns', de: 'Spalten berechnen' },
		summary: {
			en: 'New columns from old ones: vectorised maths, text methods and apply.',
			de: 'Neue Spalten aus alten: vektorisierte Rechnungen, Textmethoden und apply.'
		}
	},
	{
		id: 'cleaning',
		number: 4,
		title: { en: 'Missing data & cleaning', de: 'Fehlende Daten & Bereinigung' },
		summary: {
			en: 'Find and handle NaN, fix types, and remove duplicates.',
			de: 'NaN finden und behandeln, Typen korrigieren und Duplikate entfernen.'
		}
	},
	{
		id: 'sorting',
		number: 5,
		title: { en: 'Sorting & ranking', de: 'Sortieren & Rangfolgen' },
		summary: {
			en: 'Put rows in order, find the top n, and rank values.',
			de: 'Zeilen ordnen, die besten n finden und Werte in eine Rangfolge bringen.'
		}
	},
	{
		id: 'groupby',
		number: 6,
		title: { en: 'Grouping', de: 'Gruppieren' },
		summary: {
			en: 'Split, apply, combine: one number per group, or per row within its group.',
			de: 'Aufteilen, anwenden, zusammenführen: eine Zahl pro Gruppe oder pro Zeile in ihrer Gruppe.'
		}
	},
	{
		id: 'combining',
		number: 7,
		title: { en: 'Combining tables', de: 'Tabellen kombinieren' },
		summary: {
			en: 'merge on keys, stack with concat, and check that no rows get lost.',
			de: 'Mit merge über Schlüssel verbinden, mit concat stapeln und prüfen, dass keine Zeilen verloren gehen.'
		}
	},
	{
		id: 'reshaping',
		number: 8,
		title: { en: 'Reshaping', de: 'Umformen' },
		summary: {
			en: 'Wide and long: pivot_table, melt, stack and unstack.',
			de: 'Breit und lang: pivot_table, melt, stack und unstack.'
		}
	},
	{
		id: 'time-series',
		number: 9,
		title: { en: 'Time series', de: 'Zeitreihen' },
		summary: {
			en: 'Parse dates, resample sensor data, and smooth it with rolling windows.',
			de: 'Datumswerte einlesen, Sensordaten neu takten und mit rollenden Fenstern glätten.'
		}
	},
	{
		id: 'performance',
		number: 10,
		title: { en: 'Copies & performance', de: 'Kopien & Performance' },
		summary: {
			en: 'Copy-on-Write, vectorising instead of looping, and categorical types.',
			de: 'Copy-on-Write, vektorisieren statt Schleifen, und kategoriale Typen.'
		}
	},
	{
		id: 'output',
		number: 11,
		title: { en: 'Output & plotting', de: 'Ausgabe & Diagramme' },
		summary: {
			en: 'Write results to files and draw quick charts with .plot.',
			de: 'Ergebnisse in Dateien schreiben und schnelle Diagramme mit .plot zeichnen.'
		}
	}
];
