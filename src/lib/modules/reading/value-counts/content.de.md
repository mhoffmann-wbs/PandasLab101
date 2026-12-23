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

Jede Ernte in Selene bekommt eine Güteklasse: A, B oder C. Wie viele Ernten gibt es pro Güteklasse? Du
könntest dreimal filtern und die Zeilen zählen, oder du fragst pandas einmal:
die Methode <DocLink api="Series.value_counts" /> zählt, wie oft jeder verschiedene Wert einer Spalte vorkommt,
und sortiert das Ergebnis, den häufigsten zuerst.

<StepPlayer code={frames.grades} start="count" />

Das Ergebnis ist eine neue Series, und sie ist immer gleich aufgebaut:

- Der **Index** enthält die verschiedenen Werte, `A`, `B`, `C`, und heißt wie die Spalte (`grade`).
- Die **Werte** sind die Anzahlen. Die Series selbst heißt `count`.
- Die Reihenfolge richtet sich nach der Anzahl, die größte zuerst. Werte mit gleicher Anzahl bleiben
  in der Reihenfolge, in der sie zuerst in der Spalte auftauchen: pandas sortiert stabil.

Jetzt in echtem pandas, mit einem zweiten Aufruf, der die Lücken behält:

<PythonPanel code={examples.grades} />

Der erste Aufruf gibt `A` 7, `B` 5, `C` 2 aus: 14 Ernten, aber die Tabelle hat 15 Zeilen. Eine Ernte
ist noch nicht bewertet, und `value_counts` lässt fehlende Werte standardmäßig weg. Der zweite
Aufruf mit `dropna=False` ergänzt eine Zeile `NaN` mit der Anzahl 1. Damit sind alle 15 Zeilen
erklärt.

<TryThis>

- Ergänze `normalize=True`. Du bekommst Anteile statt Anzahlen: `A` ist 0.5, denn 7 der 14
  bewerteten Ernten haben ein A. Die Series heißt jetzt `proportion`. Kombinierst du es mit
  `dropna=False`, zählt die Lücke mit: `A` sinkt auf 0.466667 (7 von 15).
- Ergänze `ascending=True`, um mit der seltensten Güteklasse zu beginnen. `C` steht dann vorn.
- Probiere `value_counts()` auf `plantings["module_id"]`. Drei Module haben die Anzahl 2 (`ARI`,
  `KEP`, `PLA`). Sie stehen in der Reihenfolge ihrer ersten Zeile in der Tabelle, nicht
  alphabetisch.
- Die Methoden <DocLink api="Series.nunique" /> und <DocLink api="Series.unique" /> beantworten kleinere Fragen.
  `harvests["grade"].nunique()` ist 3, die Zahl der verschiedenen Güteklassen (wieder ohne den
  fehlenden Wert). `harvests["grade"].unique()` listet sie in der Reihenfolge des Auftretens auf,
  inklusive `nan`.
- Lies `crew.csv` ein und führe `crew["role"].value_counts()` aus. Vier Rollen für sechs Personen:
  `botanist` und `engineer` haben je 2, `commander` und `nutritionist` je 1. Zwei Zählwerte gehören
  also je zwei Werten, und jeder Gleichstand behält die Reihenfolge, in der die Rollen zuerst in
  `crew` auftauchen. Diese Reihenfolge kommt aus den Daten, nicht aus den Rollen: Willst du einen
  Gleichstand alphabetisch, sortiere das Ergebnis zusätzlich nach dem Index.

</TryThis>

## Wenn die Lücken die Antwort sind

Manchmal willst du gerade die fehlenden Werte zählen. Die Tabelle `shipments` hat ein Datum
`arrived`, und eine Lieferung ohne Datum ist noch unterwegs:

<PythonPanel code={examples.arrived} />

Die Tabelle hat 8 Lieferungen, aber das einfache `value_counts()` summiert sich nur auf 5. Die drei,
die noch nicht angekommen sind, fehlen stillschweigend. Mit `dropna=False` erscheinen sie als eigene
Zeile, `NaN` mit 3, und als größter Zählwert steht sie ganz oben: Mehr Lieferungen sind unterwegs, als an
einem einzelnen Tag angekommen sind. Der dritte Aufruf fügt `normalize=True` hinzu. Die Anteile
ergeben zusammen 1, und `NaN` ist 0.375: Drei von acht Lieferungen stehen noch aus. Ohne
`dropna=False` wären die Anteile auf die 5 angekommenen bezogen und würden das verdecken.

<SqlCompare pair={sql.grades}>

`value_counts()` ist `GROUP BY` plus `COUNT(*)`, sortiert nach der Anzahl. pandas lässt die Ernte
ohne Güteklasse standardmäßig weg (`dropna=True`). `GROUP BY` nicht: Es steckt alle `NULL`-Werte in
eine eigene Gruppe, ohne die `WHERE`-Zeile bekommst du also eine vierte Zeile mit leerer Güteklasse
und der Anzahl 1. In pandas werden die Güteklassen zum Index des Ergebnisses, in SQL sind sie eine
gewöhnliche Spalte.

</SqlCompare>

**Fazit:** `value_counts()` macht aus einer Spalte eine Häufigkeitstabelle: Werte im Index, Anzahlen
als Werte, der häufigste zuerst. Fehlende Werte fallen weg, außer du übergibst `dropna=False`.
Prüfe also, ob die Anzahlen zur Zeilenzahl passen.
