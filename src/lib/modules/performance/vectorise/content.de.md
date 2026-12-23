<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Der meiste pandas-Code ist schnell, weil er nie in Python Zeile für Zeile durchläuft. Wenn du
`df["temp_c"] * 1.8 + 32` schreibst, übergibt pandas die ganze Spalte an kompilierten Code, der die
Rechnung für alle Zeilen in einem Rutsch erledigt. Eine Schleife über Zeilen macht das Gegenteil: Sie
führt den Python-Interpreter einmal pro Zeile aus, und jeder dieser Schritte kostet weit mehr als die
Rechnung selbst. Das meint der <DocLink guide="enhancingperf" label="Leitfaden zur Performance" /> mit
„vektorisiert“.

Hier dieselbe Aufgabe, die Temperatur in Fahrenheit für die 837 Zeilen von `readings_week.csv`, auf
drei Arten gelöst und mit `perf_counter()` gemessen:

1. Eine `for`-Schleife über <DocLink api="DataFrame.iterrows" />. Es baut für jede Zeile eine ganze
   `Series`, auf der dann der Schleifenkörper läuft.
2. Die Methode <DocLink api="DataFrame.apply" /> mit `axis=1`. Das sieht nach einem Aufruf aus, ruft aber intern
   deine Funktion einmal pro Zeile auf, ist also auch eine Schleife (vergleiche `columns/map-apply`,
   wo `apply` auf einer einzelnen Spalte arbeitet).
3. Ein Ausdruck auf der Spalte. In deinem Code steckt gar keine Schleife.

<PythonPanel code={examples.three} />

- Alle drei liefern dieselben Zahlen: Beide `equals`-Prüfungen geben `True`
  aus. <DocLink api="Series.equals" /> behandelt `NaN` an derselben Stelle als gleich. Das ist hier wichtig,
  denn zwei Zeilen haben eine Lücke in `temp_c`. In jeder Variante bleibt `NaN * 1.8 + 32` einfach
  `NaN`.
- Die Zeiten schwanken von Lauf zu Lauf und von Rechner zu Rechner, lies also nicht zu viel in die
  genauen Zahlen. Auf die Reihenfolge kommt es an: `iterrows` ist am langsamsten, `apply` ist
  schneller, aber weit von der vektorisierten Zeile entfernt, die mit großem Abstand die schnellste
  ist. Das Verhältnis in der letzten Zeile liegt meist weit über 10.
- Bei 837 Zeilen fühlt sich alles sofort an. Der Abstand entsteht pro Zeile: Bei einer Million Zeilen
  braucht die Schleife Sekunden bis Minuten, der Spaltenausdruck Millisekunden.

Eine Bedingung funktioniert genauso. Statt eines `if` in der Schleife vergleichst du die Spalte: Das
ergibt eine Spalte aus `True`/`False`, die du mit <DocLink api="Series.sum" /> zählen oder zum Auswählen
von Zeilen nutzen kannst. Für die Wahl zwischen zwei Werten ist `np.where(condition, a, b)` aus NumPy
das vektorisierte `if/else`.

<PythonPanel code={examples.flag} />

- `df["temp_c"] > 24` ist eine boolesche Spalte, und `too_warm.sum()` zählt die `True`-Werte: 280. Ein
  `NaN` ergibt beim Vergleich `False`, die Zeilen mit Lücke werden also nicht mitgezählt.
- Die Methode <DocLink api="DataFrame.itertuples" /> ist eine schnellere Schleife als `iterrows`, denn jede Zeile
  ist ein leichtes benanntes Tupel statt einer `Series`. Es zählt dieselben 280, bleibt aber eine
  Python-Schleife und liegt deshalb deutlich hinter dem Spaltenvergleich.

Schleifen sind nicht verboten. Bei ein paar Zeilen oder bei Logik, die sich wirklich nicht auf ganzen
Spalten ausdrücken lässt, sind `apply` oder eine Schleife in Ordnung. Greif aber zuerst zum
Spaltenausdruck.

<TryThis>

- Ändere die Formel in allen drei Varianten auf Kelvin (`temp_c + 273.15`). Bleiben die
  `equals`-Prüfungen `True`?
- Führe das erste Panel ein paarmal aus. Ändert sich die Reihenfolge der drei Zeiten je?
- Nimm `np.where(df["temp_c"] > 24, "warm", "ok")` (nach `import numpy as np`) und zähle die Werte
  mit `.value_counts()`. Wie viele `"ok"` gibt es, die `NaN`-Zeilen eingeschlossen?

</TryThis>

**Fazit:** Eine Schleife oder `apply(axis=1)` führt Python einmal pro Zeile aus, ein Ausdruck auf ganzen
Spalten kompilierten Code einmal pro Spalte. Gleiches Ergebnis, weit weniger Zeit. Nimm `itertuples`
statt `iterrows`, wenn du schleifen musst, und vergleiche Spalten mit `>`, `np.where` oder Masken, statt
ein `if` zu schreiben.
