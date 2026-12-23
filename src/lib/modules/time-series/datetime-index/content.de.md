<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Bisher war die Zeit nur eine Spalte. Du kannst sie mit einer Maske filtern, aber „alles am 11. März“
oder „von Mittag bis 17 Uhr“ braucht dann jedes Mal einen Vergleich mit zwei Enden. Sind die
Zeitstempel der **Index**, schreibst du die Zeit als Text, und pandas findet die Zeilen. Genau
diesen Index brauchen auch `resample` und `rolling` mit Zeitfenstern in den nächsten Modulen.

Lade die stündliche Woche mit `parse_dates` und `index_col`: Die Spalte wird in Zeitstempel
umgewandelt und wird zum Index, einem <DocLink api="DatetimeIndex" />. Die Datei enthält alle fünf
Module zu jeder Stunde, derselbe Zeitstempel steht also fünfmal darin. Damit jeder Zeitstempel nur
einmal vorkommt, nimmst du zuerst Kepler mit <DocLink api="DataFrame.query" />.

```python
pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
```

<StepPlayer code={frames.index} start="source" />

Die Woche hat 837 Zeilen statt 840: Keplers Logger war am 11. März von 13:00 bis 15:00 offline,
Kepler hat also 165 statt 168 Zeilen. Dann nimmt <DocLink api="DataFrame.loc" /> Datumstext. Ein
**ganzer Tag** ist einfach das Datum:

```python
kep.loc["2041-03-11"]
```

<StepPlayer code={frames.day} start="loc" />

Ein **Ausschnitt** läuft von einem Text zum anderen und enthält, anders als ein Ausschnitt nach
Positionen, beide Enden. Der Stopp `"2041-03-11 17"` heißt „bis zum Ende der Stunde 17“, die Zeile
von 17:00 ist also dabei:

```python
kep.loc["2041-03-11 12":"2041-03-11 17"]
```

<StepPlayer code={frames.slice} start="loc" />

Drei Dinge fallen auf:

- Der 11. März hat 21 Zeilen statt 24. Die Lücke wird nicht aufgefüllt: Die fehlenden Stunden
  sind einfach nicht da, im Tag wie im Ausschnitt. Der Ausschnitt von 12 bis 17 hat drei Zeilen
  (12:00, 16:00, 17:00).
- Der Text darf so grob oder fein sein, wie du willst: `"2041-03-11"` ist ein Tag,
  `"2041-03-11 12"` eine Stunde. Stündliche Daten haben eine Zeile pro Stunde, ein Stundentext
  nennt also genau ein Label, und `.loc` gibt diese **Zeile als Series** zurück. Ein gröberer Text
  wie der Tag ist ein Zeitraum und liefert eine Tabelle.
- `.loc["2041-03-11 13"]` löst einen `KeyError` aus: Der Text ist so fein wie die Daten, muss also
  ein vorhandenes Label sein, und 13:00 liegt in der Lücke.

Jetzt in echtem pandas:

<PythonPanel code={examples.select} />

Das Schneiden per Text setzt einen **sortierten** Index voraus. Die ganze Tabelle ist nach Zeit
geordnet, also kannst du auch sie schneiden: `week.loc["2041-03-11 12":"2041-03-11 13"]` liefert
die Messungen aller Module zu diesen Stunden. Auf einer durchgemischten Kopie löst derselbe
Ausschnitt bei Kepler einen `KeyError` aus („non-monotonic“); ruf vorher `sort_index()` auf.

<TryThis>

- Wähle zwei Tage mit `kep.loc["2041-03-11":"2041-03-12"]`: 21 + 24 Zeilen.
- Wähle den ganzen Monat mit `kep.loc["2041-03"]`: alle Zeilen, denn die Daten sind eine Woche.
- Wähle eine Spalte nach dem Zeilentext: `kep.loc["2041-03-11", "temp_c"].max()`. Zu welcher
  Stunde war das?
- Schreib `kep.loc["2041-03-11 12":"2041-03-11 12"]` und vergleiche mit
  `kep.loc["2041-03-11 12"]`: eine Tabelle mit einer Zeile statt einer Series.
- Führe `week.loc["2041-03-11 12"]` auf der ganzen Tabelle aus. Warum ist es jetzt eine Tabelle
  mit fünf Zeilen?

</TryThis>

**Fazit:** Mit einem `DatetimeIndex` nimmt `.loc` Datumstext: einen Tag, eine Stunde oder einen
Ausschnitt mit beiden Enden. Lücken bleiben Lücken, und ein Text so fein wie die Daten ist ein
exaktes Label. Halte den Index für Ausschnitte sortiert.
