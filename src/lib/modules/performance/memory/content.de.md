<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Ein DataFrame lebt im Arbeitsspeicher, und eine Tabelle mit Millionen Zeilen kann ihn füllen. Bevor
du etwas verkleinerst, miss nach. <DocLink api="DataFrame.info" /> gibt eine Zusammenfassung aus, <DocLink api="DataFrame.memory_usage" /> die Bytes pro Spalte. Beide haben eine Falle: Standardmäßig
zählen sie eine Textspalte nur als einen Zeiger pro Zeile (8 Bytes auf einem 64-Bit-Rechner, 4 im
Python des Browsers) und ignorieren den Text selbst.
Erst `deep=True` schaut auf die echten Strings:

<PythonPanel code={examples.measure} />

- Jede `float64`-Spalte kostet 8 Bytes pro Zeile: 837 Zeilen × 8 = 6696 Bytes. Das gilt für
  `temp_c`, `humidity_pct` und `co2_ppm`, mit und ohne `deep`.
- Ohne `deep` wirken `module_id` und `taken_at` so billig wie eine Zahlenspalte: Gezählt werden nur
  ihre Zeiger. Mit `deep=True` kosten sie ein Mehrfaches, je einige zehn Kilobyte: Jede Zeile hält ihr
  eigenes kleines Textobjekt. (Die genauen Bytes hängen vom Python-Build ab, das Panel hier und Python
  auf deinem Rechner zeigen also verschiedene Zahlen.)
- Der `Index` ist ein `RangeIndex`, der nur Start, Stopp und Schrittweite speichert: deutlich unter
  200 Bytes, egal wie lang die Tabelle ist.
- `info(memory_usage="deep")` nennt die wahre Summe; das einfache `info()` nennt weniger als die
  Hälfte davon. Das ist die Unterzählung.

Die beiden Textspalten machen drei Viertel der Tabelle oder mehr aus, obwohl es in der Tabelle um die Zahlen
geht. Dort fängst du also an.

## Verkleinern, was du hast

Vier Hebel, vom sichersten zum verlustreichsten:

- **Der richtige Typ für Zeitstempel.** `taken_at` als Text kostet einige zehn Kilobyte. Nach
  <DocLink api="to_datetime" /> ist es `datetime64` mit 8 Bytes pro Zeile: 6696 Bytes.
- **`category` für wiederholten Text.** `module_id` hat fünf verschiedene Werte in 837 Zeilen. Eine
  Kategorie speichert jeden Wert einmal plus einen kleinen Ganzzahl-Code pro Zeile (das Modul zu
  Kategorien erklärt, wie).
- **`float32` für Kommazahlen.** Halb so viele Bytes, aber ein float32 hat nur etwa 7 gültige
  Stellen. <DocLink api="DataFrame.astype" /> verändert dabei auch die Werte, wie die letzte Zeile
  der Ausgabe unten zeigt. Nimm es dort, wo die Genauigkeit reicht, etwa bei Sensorwerten, die nie
  so genau waren.
- **Kleinere Ganzzahlen.** Siehe das nächste Panel.

<PythonPanel code={examples.shrink} />

Die Summe sinkt auf etwa 21 KB, ein Viertel oder weniger des Ausgangswerts. `temp_c` und `humidity_pct` brauchen jetzt je 3348
Bytes (837 × 4). Den Preis zeigt die letzte Zeile: Die 20.7 aus der Datei ist als float32 (als
Python-float ausgegeben) 20.700000762939453. Der Fehler liegt weit unter dem, was der Sensor misst,
bleibt aber ein Fehler, und `small["temp_c"].astype("float64") == 20.7` ist nicht mehr `True`. Prüfe, bevor du
umwandelst.

Eine Spalte mit ganzen Zahlen lässt sich ohne Verlust verkleinern. <DocLink api="to_numeric" /> mit
`downcast="integer"` wählt den kleinsten Ganzzahltyp, der alle Werte fasst. `co2_ppm` ist nur
`float64`, weil ein Messwert fehlt; ohne ihn sind die Werte ganze Zahlen:

<PythonPanel code={examples.downcast} />

`int16` fasst -32.768 bis 32.767, genug für CO2 in ppm, bei einem Viertel der Bytes. Mit einer
Lücke muss die Spalte ein Float bleiben (oder das nullbare `Int64` werden, das nicht so gut
schrumpft).

## Gleich weniger einlesen

Die billigste Spalte ist die, die du nie lädst. <DocLink api="read_csv" /> kann Spalten
überspringen (`usecols`), beim Lesen Typen setzen (`dtype`) und Zeitstempel parsen
(`parse_dates`), sodass die große Fassung der Tabelle gar nicht erst entsteht. Siehe auch <DocLink guide="enhancingperf" label="den pandas-Leitfaden zur Performance" />.

<PythonPanel code={examples.readLess} />

Die eingelesene Tabelle braucht etwa 15 KB, und ein `astype`-Schritt war nicht
nötig. Brauchst du alle Spalten, spart `dtype` trotzdem Speicher.

<TryThis>

- Ersetze im ersten Panel `readings.memory_usage(deep=True)` durch
  `readings["module_id"].memory_usage(deep=True)`. Welche Zahl kommt heraus? Sie ist genau um die Bytes des
  `Index` größer als `module_id` in der Tabelle, weil eine Series ihren Index mitzählt (`index=False` lässt ihn weg).
- Wandle im Shrink-Panel auch `co2_ppm` mit `astype("float32")` um. Die Summe sinkt um weitere 3348
  Bytes (837 × 4).
- Ändere `float32` in `float16`. `float(small["temp_c"].iloc[0])` gibt dann 20.703125 aus: wieder
  halb so viele Bytes, aber der Fehler ist sichtbar.

</TryThis>

**Fazit:** Prüfe `memory_usage(deep=True)` (oder `info(memory_usage="deep")`), denn ohne `deep` wird
Text unterzählt. Float64 kostet 8 Bytes pro Zeile, Text viel mehr. Parse Zeitstempel, nimm
`category` für wiederholten Text, `downcast="integer"` für ganze Zahlen und `float32` nur, wo die
Genauigkeit reicht. Am besten: Spalten mit `usecols` überspringen und die Typen schon in `read_csv`
setzen.
