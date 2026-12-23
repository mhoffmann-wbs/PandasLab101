// Chapter 3 missions: new columns, text and mapping.
import type { Mission } from './types.ts';

const reportSetup = `import numpy as np
import pandas as pd

readings = pd.read_csv("readings.csv")`;

const earthReport: Mission = {
	id: 'columns-earth-report',
	chapter: 'columns',
	title: { en: 'Report for Earth', de: 'Bericht für die Erde' },
	story: {
		en:
			`Mission control on Earth wants the morning readings in its own units. They read temperatures in Fahrenheit, they want a plain "too warm" or "ok" flag next to every reading, and they report the CO₂ level in percent instead of ppm (10 000 ppm are 1 %).

Add these three things without changing the original ` +
			'`readings`' +
			` table.`,
		de:
			`Die Bodenstation auf der Erde will die Messungen von heute Morgen in ihren eigenen Einheiten. Sie liest Temperaturen in Fahrenheit, will neben jeder Messung eine schlichte Markierung „too warm“ oder „ok“ und gibt den CO₂-Gehalt in Prozent statt in ppm an (10 000 ppm sind 1 %).

Füge diese drei Dinge hinzu, ohne die ursprüngliche Tabelle ` +
			'`readings`' +
			` zu verändern.`
	},
	setup: reportSetup,
	start: `${reportSetup}\n\nreadings.head()\n`,
	goals: [
		{
			id: 'fahrenheit',
			label: {
				en: 'All columns of `readings` plus a new column `temp_f` with the temperature in Fahrenheit (°C × 9 / 5 + 32)',
				de: 'Alle Spalten von `readings` plus eine neue Spalte `temp_f` mit der Temperatur in Fahrenheit (°C × 9 / 5 + 32)'
			},
			solution: `readings.assign(temp_f=readings["temp_c"] * 9 / 5 + 32)`
		},
		{
			id: 'status',
			label: {
				en: 'All columns of `readings` plus a new column `status`: "too warm" where `temp_c` is above 26, otherwise "ok"',
				de: 'Alle Spalten von `readings` plus eine neue Spalte `status`: „too warm“, wo `temp_c` über 26 liegt, sonst „ok“'
			},
			solution: `readings.assign(status=np.where(readings["temp_c"] > 26, "too warm", "ok"))`
		},
		{
			id: 'co2_pct',
			label: {
				en: 'The CO₂ values as percent (`co2_ppm` divided by 10 000), one value per reading',
				de: 'Die CO₂-Werte in Prozent (`co2_ppm` geteilt durch 10 000), ein Wert pro Messung'
			},
			solution: `readings["co2_ppm"] / 10_000`
		}
	],
	hints: [
		{
			en: 'Arithmetic on a column works on every row at once: `readings["temp_c"] * 9 / 5 + 32`. `assign(name=values)` returns a copy with the new column.',
			de: 'Rechnen mit einer Spalte wirkt auf alle Zeilen auf einmal: `readings["temp_c"] * 9 / 5 + 32`. `assign(name=werte)` gibt eine Kopie mit der neuen Spalte zurück.'
		},
		{
			en: '`np.where(condition, value_if_true, value_if_false)` picks per row. Pass the comparison `readings["temp_c"] > 26` as the condition.',
			de: '`np.where(bedingung, wert_wenn_wahr, wert_wenn_falsch)` wählt pro Zeile. Gib den Vergleich `readings["temp_c"] > 26` als Bedingung mit.'
		},
		{
			en: 'The missing PLA temperature is NaN, and NaN > 26 is False, so that row ends up as "ok". The third goal is just a division of one column.',
			de: 'Die fehlende PLA-Temperatur ist NaN, und NaN > 26 ist False, diese Zeile landet also bei „ok“. Das dritte Ziel ist nur eine Division einer Spalte.'
		},
		{
			en: '`readings.assign(status=np.where(readings["temp_c"] > 26, "too warm", "ok"))`',
			de: '`readings.assign(status=np.where(readings["temp_c"] > 26, "too warm", "ok"))`'
		}
	],
	success: {
		en: 'Five readings are "too warm", all from ARI. The PLA reading at 06:20 has no temperature and still shows "ok": NaN > 26 is False, so a missing value never counts as warm. If you want to flag it, you need a separate check with `isna()`.',
		de: 'Fünf Messungen sind „too warm“, alle aus ARI. Die PLA-Messung um 06:20 hat keine Temperatur und zeigt trotzdem „ok“: NaN > 26 ist False, ein fehlender Wert zählt also nie als warm. Willst du ihn markieren, brauchst du eine eigene Prüfung mit `isna()`.'
	}
};

const badgeSetup = `import pandas as pd

crew = pd.read_csv("crew.csv")`;

const crewBadges: Mission = {
	id: 'columns-crew-badges',
	chapter: 'columns',
	title: { en: 'Crew badges', de: 'Crew-Abzeichen' },
	story: {
		en: `Ayla orders new door badges for the greenhouse. The printer wants the names in capital letters, a country code made of the first three letters of the home country (also in capitals), and a one-letter role code: C for commander, B for botanist, E for engineer and N for nutritionist.`,
		de: `Ayla bestellt neue Türschilder für das Gewächshaus. Der Drucker will die Namen in Großbuchstaben, ein Länderkürzel aus den ersten drei Buchstaben des Heimatlands (ebenfalls groß) und ein Rollenkürzel aus einem Buchstaben: C für commander, B für botanist, E für engineer und N für nutritionist.`
	},
	setup: badgeSetup,
	start: `${badgeSetup}\n\ncrew.head()\n`,
	goals: [
		{
			id: 'upper',
			label: {
				en: 'The names of the crew in capital letters, one value per crew member',
				de: 'Die Namen der Crew in Großbuchstaben, ein Wert pro Crewmitglied'
			},
			solution: `crew["name"].str.upper()`
		},
		{
			id: 'country',
			label: {
				en: 'The first three letters of each `home_country` in capitals (TÜR, JAP, …), one value per crew member',
				de: 'Die ersten drei Buchstaben jedes `home_country` in Großbuchstaben (TÜR, JAP, …), ein Wert pro Crewmitglied'
			},
			solution: `crew["home_country"].str[:3].str.upper()`
		},
		{
			id: 'role',
			label: {
				en: 'The one-letter role code per crew member: C, B, E or N, taken from `role`',
				de: 'Das Ein-Buchstaben-Rollenkürzel pro Crewmitglied: C, B, E oder N, abgeleitet aus `role`'
			},
			solution: `crew["role"].map({"commander": "C", "botanist": "B", "engineer": "E", "nutritionist": "N"})`
		}
	],
	hints: [
		{
			en: 'Text methods live under `.str`: `crew["name"].str.upper()`. They work on the whole column.',
			de: 'Textmethoden stehen unter `.str`: `crew["name"].str.upper()`. Sie wirken auf die ganze Spalte.'
		},
		{
			en: '`.str[:3]` slices every text like a Python string. You can chain another `.str` method after it.',
			de: '`.str[:3]` schneidet jeden Text wie einen Python-String. Danach kannst du eine weitere `.str`-Methode anhängen.'
		},
		{
			en: '`map()` takes a dict and swaps each value for the one it maps to: `{"commander": "C", ...}`. A value missing from the dict would become NaN.',
			de: '`map()` nimmt ein Dict und ersetzt jeden Wert durch den, auf den er verweist: `{"commander": "C", ...}`. Ein Wert, der im Dict fehlt, würde zu NaN.'
		},
		{
			en: '`crew["role"].map({"commander": "C", "botanist": "B", "engineer": "E", "nutritionist": "N"})`',
			de: '`crew["role"].map({"commander": "C", "botanist": "B", "engineer": "E", "nutritionist": "N"})`'
		}
	],
	success: {
		en: 'Ayla becomes TÜR, Kenji JAP, and the roles shrink to single letters. Slicing by letters is fine for a badge, but it is not a real country code: for that you would map the names with a dict, like the roles.',
		de: 'Ayla wird zu TÜR, Kenji zu JAP, und die Rollen schrumpfen auf einzelne Buchstaben. Für ein Türschild reicht das Schneiden nach Buchstaben, ein echtes Länderkürzel ist es aber nicht: Dafür würdest du die Namen mit einem Dict abbilden, wie die Rollen.'
	}
};

export default [earthReport, crewBadges];
