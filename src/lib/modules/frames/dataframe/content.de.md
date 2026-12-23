<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Die Tabelle `modules` des Selene Greenhouse listet die fünf Anbaumodule: eine ID, einen Namen, eine
Zone, die Art des Lichts, die Fläche und das Eröffnungsdatum. In pandas ist so eine Tabelle ein
**DataFrame**. Stell ihn dir als mehrere Series nebeneinander vor:

- Jede Spalte ist eine Series mit eigenem **Namen** und eigenem **dtype**: `area_m2` enthält
  Dezimalzahlen, `name` Text.
- Alle Spalten teilen sich **einen Index**, die Zeilenlabels links. Er hält eine Zeile zusammen: Die
  Werte einer Zeile gehören zum selben Modul.
- Die Tabelle hat eine **Form** (shape), Zeilen mal Spalten, und eine Liste von **Spaltenlabels**.

Greif eine Spalte heraus, und aus der Tabelle wird eine Series. Greif eine Liste von Spalten heraus,
und es bleibt eine Tabelle.

<StepPlayer code={frames.zone} />

Zwei Klammerpaare, `modules[["name", "area_m2"]]`, verlangen eine Liste von Spalten, und das Ergebnis
ist wieder ein DataFrame:

<StepPlayer code={frames.pair} />

Jetzt befragst du echtes pandas zur Tabelle:

<PythonPanel code={examples.modules} />

Der Aufruf von <DocLink api="read_csv" /> baut den DataFrame aus `modules.csv`. Danach gibt das
Beispiel seine Teile aus:

- Das Attribut <DocLink api="DataFrame.dtypes" /> ist selbst eine Series, mit einem dtype pro Spalte: `area_m2`
  ist `float64`, die anderen fünf Spalten sind Text und erscheinen als `str`.
- Das Attribut <DocLink api="DataFrame.shape" /> ist `(5, 6)`: fünf Zeilen, sechs Spalten.
- Das Attribut <DocLink api="DataFrame.columns" /> ist ein eigener Index mit den Spaltennamen als Labels.
- Das Attribut <DocLink api="DataFrame.index" /> ist der Zeilenindex, die Labels 0 bis 4.
- Die letzte Ausgabe ist die Spalte `zone`: eine Series namens `zone`, die die Zeilenlabels 0 bis 4
  der Tabelle mitbringt.

<TryThis>

- Gib `modules["area_m2"].sum()` aus. <DocLink api="Series.sum" /> addiert eine Spalte: Die
  Gesamtfläche ist 154.0 m².
- Vergleiche `modules["name"].shape` mit `modules[["name"]].shape`. Eine Klammer liefert eine
  Series, `(5,)`. Zwei Klammern liefern einen DataFrame mit einer Spalte, `(5, 1)`.
- Gib `modules.dtypes["area_m2"]` aus. Eine Series aus dtypes lässt sich wie jede andere Series über
  den Spaltennamen ansprechen.

</TryThis>

## Eine Lücke ändert den dtype einer Spalte

Die Tabelle `crops` listet die Kulturen, die Selene anbaut, und wie viele Tage jede bis zur Ernte
braucht. Die Zahlen sind ganz, nur eine Kultur hat keine: Erdbeeren sind remontierend, das Feld ist
leer.

<PythonPanel code={examples.crops} />

`days_to_harvest` ist `float64`, nicht `int64`, und die anderen Zahlenspalten (`temp_min_c`,
`temp_max_c`) sind ohnehin Floats. Die Liste zeigt den Grund: Die ganzen Zahlen erscheinen als `75.0`,
`45.0`, … und die Erdbeere als `nan`. Eine Spalte hat einen dtype, und eine Spalte mit ganzen Zahlen
kann kein `NaN` aufnehmen, also nimmt pandas den dtype, der es kann. <DocLink api="Series.isna" />
markiert die fehlenden Werte, und `sum()` zählt sie: 1, die Erdbeere (Kultur 6). `crop_id` und die beiden
Textspalten behalten ihre dtypes, nur die Spalte mit der Lücke ändert sich. Wer direkt nach `read_csv`
die `dtypes` ansieht, bemerkt das.

**Fazit:** Ein DataFrame besteht aus Spalten mit gemeinsamem Index, und jede Spalte hat ihren eigenen
dtype. `df.shape`, `df.columns`, `df.index` und `df.dtypes` beschreiben ihn, `df["col"]` liefert eine
Series, die den Index behält, und `df[["a", "b"]]` einen kleineren DataFrame.
