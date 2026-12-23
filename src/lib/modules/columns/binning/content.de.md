<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import sql from './sql.ts';
</script>

Die Crew will nicht jede Temperatur lesen. Sie will wissen, ob ein Modul **kühl** (bis 20 °C),
**ideal** (bis 25 °C) oder **heiß** ist. Zahlen so in Bereiche einzuteilen heißt **Binning**, die
Bereiche heißen Klassen oder Bins. Mit `apply` und einer `if`/`elif`-Kette ginge das Wert für Wert,
aber pandas hat eine Funktion dafür.

Du gibst <DocLink api="cut" label="pd.cut" /> die **Grenzen** der Bins, `[15, 20, 25, 35]`, und ein Label pro Bin.
Drei Bins brauchen vier Grenzen, die Liste der Labels ist also immer eins kürzer als die der Grenzen.
Die Labels bleiben englisch wie alle Daten: `cool`, `ideal`, `hot`.

<StepPlayer code={frames.bands} start="compute" />

Jeder Bin ist ein Intervall, das **seine rechte Grenze einschließt, die linke nicht**: `(15, 20]`,
`(20, 25]`, `(25, 35]`. Eine Messung von genau 20.0 zählt als `cool`, Keplers 20.1 ist schon
`ideal`. Platos Messung um 06:20 hat keine Temperatur, ihr Bin ist deshalb auch `NaN`, ebenso jeder
Wert außerhalb aller Bins, unter 15 oder über 35.

<PythonPanel code={examples.bands} />

Der erste Block zeigt Keplers Messungen, die zwischen `cool` und `ideal` wechseln, dann zwei der
`hot`-Messungen von Aristarchus. Der dtype ist `category`: eine Spalte, die eine kleine, feste Menge
von Werten speichert (wie, erklärt Kapitel 10). Die Zeile `Categories (3, str): ['cool' < 'ideal' < 'hot']`
sagt dir, dass die Kategorien eine **Reihenfolge** haben, die der Bins, nicht die des Alphabets.
Deshalb listet `value_counts(sort=False)` sie als cool, ideal, hot: 4, 17 und 8 Messungen. Zusammen
sind das 29; die 30. Messung ist die ohne Temperatur.

Ohne `labels` nimmt pandas die Intervalle selbst als Labels, wie der letzte Block zeigt: Die ersten
Messungen liegen in `(20, 25]`.

<TryThis>

- Teile die Modulflächen ein: `pd.cut(modules["area_m2"], bins=[0, 25, 40, 50])`. Kepler hat genau
  25.0 m², und das landet in `(0, 25]`. Mit `right=False` werden die Bins zu `[0, 25)`, `[25, 40)`,
  `[40, 50)`: Jetzt liegt Kepler im mittleren Bin.
- Mach die Bins enger: `bins=[20, 25, 30]`. Jetzt sind 6 Messungen `NaN`: die 4 kühlen, die 31.8 °C
  des Heizungsfehlers und die Messung ohne Temperatur.
- Ersetze die Labels durch `labels=False`. Dann bekommst du die Nummern der Bins, 0, 1, 2, und
  `float64`, wegen des `NaN`.

</TryThis>

## Gleich breit oder gleich voll

Statt einer Liste kannst du eine Zahl übergeben: `pd.cut(harvests["kg"], 3)` teilt die Spanne von
der leichtesten bis zur schwersten Ernte in drei **gleich breite** Bins. Die
Schwesterfunktion <DocLink api="qcut" label="pd.qcut" /> wählt die Grenzen so, dass jeder Bin **gleich viele Werte** enthält: Ihre
Grenzen sind Quantile.

<PythonPanel code={examples.qcut} />

Bei gleicher Breite landen 12 der 15 Ernten im ersten Bin, 2 im zweiten und 1 im letzten. Die Ernte
mit 41 kg dehnt die Spanne so weit, dass jeder Bin mehr als 13 kg breit ist. `qcut` legt 5 Ernten
in jeden Bin, mit Grenzen bei 5.3 und 8.8 kg. In beiden Ergebnissen liegt die erste Grenze knapp
unter dem kleinsten Wert (1.2 kg): pandas verschiebt sie ein wenig, damit die kleinste Ernte im
ersten Bin liegt, der seine linke Grenze ja ausschließt.

<TryThis>

- Gib den `qcut`-Bins Namen: `pd.qcut(harvests["kg"], 3, labels=["small", "medium", "large"])`.

</TryThis>

<SqlCompare pair={sql.bands}>

In SQL ist Binning ein `CASE` mit einem `WHEN` pro Bin. Mit `temp_c > 15 AND temp_c <= 20` gehört
die rechte Grenze dazu, wie bei `pd.cut`. Eine Temperatur, die zu keinem Zweig passt, und ein `NULL`
bekommen `NULL`, wie pandas `NaN` gibt.

</SqlCompare>

**Fazit:** `pd.cut` sortiert Zahlen in Bins zwischen den Grenzen, die du angibst, und jeder Bin
schließt seine rechte Grenze ein. Das Ergebnis ist eine geordnete `category`. Nimm `pd.qcut`, wenn
du Bins mit gleich vielen Werten statt gleicher Breite willst.
