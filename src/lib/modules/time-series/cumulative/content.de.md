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

Die Crew hat der Erde bis Mitte März 100 kg frische Lebensmittel versprochen. An welchem Tag haben
die Ernten das erreicht? Du brauchst eine **laufende Summe**: für jede Ernte die Summe aus ihren kg
und allen kg davor.

Das ist <DocLink api="Series.cumsum" />, die kumulierte Summe. Sie geht die Spalte von oben hinunter
und addiert jeden Wert zur bisherigen Summe. Die Ernten stehen in Datumsreihenfolge, also folgt die
laufende Summe dem Kalender.

<StepPlayer code={frames.total} start="compute" />

Die erste Zeile besteht nur aus ihren eigenen 9.6 kg; jede spätere Zeile ist die Zeile darüber plus ihr
eigener Wert. Ein `NaN` bliebe `NaN` und würde übersprungen, die Summe danach liefe also weiter. Für
eine laufende Summe nach Datum müssen die Zeilen zuerst nach Datum sortiert sein: `cumsum` addiert
in der Reihenfolge, die die Zeilen haben.

<PythonPanel code={examples.total} />

Mit Ernte 10 springt die Summe von 90.5 auf 103.1 kg. Um diese Zeile zu finden, ohne die Tabelle zu
lesen, vergleichst du die Summen mit 100 und fragst <DocLink api="Series.idxmax" /> nach dem Label
des größten Werts. In einer True/False-Spalte ist der größte Wert `True`, und `idxmax` gibt die
**erste** Zeile zurück, die ihn hat: Label 9, geerntet am 2041-03-11.

Der Trick hat eine Falle: Ist kein Wert `True`, ist der größte Wert `False`, und `idxmax` gibt die
erste Zeile zurück, Label 0, ohne jede Warnung. Prüf `over.any()`, bevor du dem Ergebnis traust.

<TryThis>

- Finde die schwerste Ernte: `harvests["kg"].idxmax()` gibt 5, die 41 kg von Ernte 6. Die
  Schwester <DocLink api="Series.idxmin" /> gibt das Label der leichtesten.
- Frag nach 200 kg statt 100: `(ledger["total_kg"] > 200).idxmax()` gibt 0, weil die Summe nie
  dorthin kommt (sie endet bei 146.6 kg).
- Laufende Summen pro Pflanzung: `harvests.groupby("planting_id")["kg"].cumsum()`. Die Summe
  beginnt in jeder Gruppe neu: Pflanzung 3 (Ernten 1, 4 und 11) läuft 9.6, 18.0, 26.4.

</TryThis>

## Der bisherige Rekord

Die Methode <DocLink api="Series.cummax" /> hält den **bisher größten Wert**: Jede Zeile bekommt das Maximum
aus sich und allem darüber, und <DocLink api="Series.cummin" /> macht dasselbe für den kleinsten.
Auf der Woche stündlicher Messungen von Aristarchus ist das der Temperaturrekord des Moduls, so wie
er aufgestellt wurde.

<PythonPanel code={examples.record} />

Der Rekord steht bei 26.9 °C, bis die Heizungsspitze um 03:00 am 2041-03-12 ihn auf 33.1 °C setzt,
und für den Rest der Woche schlägt ihn nichts. `idxmax` nennt die Zeit der Spitze, und der Rekord
ändert sich in 168 Stunden nur 6-mal.

`cummax` ist ein Sonderfall eines **wachsenden Fensters**: <DocLink api="Series.expanding" />
funktioniert wie `rolling`, aber das Fenster beginnt immer in der ersten Zeile und wächst jedes Mal
um eine Zeile. Also ist `ari.expanding().max()` gleich `ari.cummax()`, und `ari.expanding().mean()`
ist der laufende Durchschnitt, 26.21 °C am Ende der Woche.

<SqlCompare pair={sql.total}>

In SQL ist eine laufende Summe eine Fensterfunktion: `SUM(kg) OVER (ORDER BY harvest_id)` addiert
jede Zeile bis zur aktuellen in dieser Reihenfolge. Wie bei `cumsum` entscheidet die Reihenfolge,
was „bisher“ heißt; hier kommt sie aus dem `ORDER BY` in `OVER`, nicht aus der Reihenfolge der
Zeilen in der Tabelle.

</SqlCompare>

**Fazit:** `cumsum` gibt eine laufende Summe und `cummax`/`cummin` den bisherigen Rekord, in der
Reihenfolge der Zeilen, also erst sortieren. `idxmax` gibt das Label des ersten größten Werts, auf
einer True/False-Spalte das erste `True`, oder die erste Zeile, wenn es keines gibt.
