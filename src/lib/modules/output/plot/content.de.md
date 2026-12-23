<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Bevor du einen Bericht schreibst, willst du die Daten sehen. pandas hat dafür ein Diagramm in einer
Zeile eingebaut: <DocLink api="DataFrame.plot" /> zeichnet einen DataFrame oder eine Series mit
matplotlib. Es ist für einen schnellen Blick gedacht, nicht für eine fertige Abbildung (den Rest
deckt der <DocLink guide="visualization" label="Visualisierungs-Leitfaden" /> ab). Zwei Regeln reichen
weit:

- **Der Index wird zur x-Achse und jede Spalte zu einer Datenreihe.** Du formst also zuerst um und
  zeichnest dann. Eine Tabelle mit Zeitstempel-Index und einer Spalte pro Modul ergibt eine Linie
  pro Modul.
- **Die Diagrammart ist eine Methode:** `df.plot.line()`, `df.plot.bar()`, `df.plot.barh()`,
  `Series.plot.hist()`. Ein einfaches `df.plot()` ist ein Liniendiagramm. Argumente wie `title=`,
  `ylabel=` und `figsize=` gehen an matplotlib weiter.

`.plot` braucht installiertes matplotlib, und die Panels unten haben es. Die Diagramme erscheinen
nach dem Ausführen unter dem Code. In einem Skript auf deinem Rechner würdest du
`import matplotlib.pyplot as plt` ergänzen und am Ende `plt.show()` aufrufen.

## Liniendiagramm: eine Linie pro Modul

Die Wochenmessung hat eine Zeile pro Modul und Stunde. <DocLink api="DataFrame.pivot_table" />
macht daraus 168 Zeilen (eine pro Stunde) und fünf Spalten (eine pro Modul), und `.plot()` zeichnet
sie:

<PythonPanel code={examples.line} />

Zwei Dinge fallen im Diagramm auf, beide stehen in den Daten. ARI ist das wärmste Modul (Mittelwert
26.2 °C gegenüber 19.5 °C bei KEP), und seine Linie hat eine einzelne Spitze auf 33.1 °C: den
Heizungsfehler am 2041-03-12 um 03:00. Die Linie von KEP bricht kurz ab: Der Logger war drei
Stunden offline, also sind drei Werte `NaN`, und ein Liniendiagramm verbindet über `NaN` hinweg
nicht. PLA hat ebenfalls zwei einzelne fehlende Stunden, zu kurz, um sie in einer Woche als Lücke zu
sehen.

## Balkendiagramm: Summen pro Gruppe

Für ein Balkendiagramm stehen die Gruppen im Index. Die Ernte-Tabelle hat keine Modul-Spalte, also
holst du die Pflanzungen per <DocLink api="DataFrame.merge" /> dazu und summierst
mit <DocLink api="DataFrame.groupby" /> und <DocLink api="api.typing.DataFrameGroupBy.sum" />. Das
Ergebnis ist eine Series mit einem Wert pro Modul, und `.plot.bar()` zeichnet je einen Balken:

<PythonPanel code={examples.bar} />

Das Sortieren vor dem Zeichnen bestimmt die Reihenfolge der Balken: TYC ist mit 41.0 kg der höchste,
PLA mit 16.3 kg der niedrigste. Die fünf Balken ergeben zusammen 146.6 kg.

## Histogramm: wie verteilen sich die Werte?

Ein Histogramm braucht kein Umformen, es nimmt eine Spalte und zählt, wie viele Werte in jeden
Behälter (Bin) fallen. <DocLink api="Series.plot.hist" /> nimmt die Anzahl der Bins:

<PythonPanel code={examples.hist} />

Die meisten der 835 Temperaturen liegen zwischen 19 und 26 °C, in einigen Hügeln mit einer Senke
dazwischen. Die Heizungsspitze von 33.1 °C ist der einsame Balken weit rechts, mit leeren Bins
zwischen ihm und dem Rest.

<TryThis>

- Zeichne im ersten Panel nur ein Modul: `temps["KEP"].plot()`. Die Lücke von drei Stunden ist
  weiterhin da.
- Ändere `.plot.bar(...)` in `.plot.barh(...)` für waagerechte Balken, die bei langen Beschriftungen
  besser lesbar sind. Oder schreibe `kind="bar"` in einen einfachen `.plot(...)`-Aufruf: Es ist
  dasselbe Diagramm.
- Setze im Histogramm `bins=30`. Die Balken werden schmaler, und es sind 30 Balken.
- Füge dem Liniendiagramm `figsize=(8, 3)` hinzu, für eine flache Abbildung.

</TryThis>

**Fazit:** `.plot` ist für den schnellen Blick: Forme die Daten so um, dass der Index die x-Achse
ist und jede Spalte eine Datenreihe, und rufe dann `.plot()`, `.plot.bar()` oder `.plot.hist()` auf.
Beschrifte mit `title=` und `ylabel=`. Soll ein Diagramm geschliffen werden, machst du in matplotlib
selbst weiter.
