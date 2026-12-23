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

Ein Maskenausdruck wiederholt den Tabellennamen bei jeder Spalte: `readings[(readings["temp_c"] > 25) &
(readings["humidity_pct"] < 70)]`. Mit <DocLink api="DataFrame.query" /> schreibst du die Bedingung
stattdessen als String, und darin **stehen die Spaltennamen für sich**:
`readings.query("temp_c > 25 and humidity_pct < 70")`.

Der String ist eine kleine Ausdruckssprache, die pandas gegen die Spalten auswertet. Geh es
Schritt für Schritt durch. Die zwei Vergleiche werden im String gezeichnet, dann verknüpft die
Logik sie.

<StepPlayer code={frames.hotDry} start="compute" />

Du bekommst dieselbe Tabelle wie mit der Maskenversion: dieselben Zeilen, die ursprünglichen
Index-Labels. `query` ist eine Kurzschreibweise fürs Filtern, kein anderes Ergebnis.

In echtem pandas:

<PythonPanel code={examples.query} />

Zwei Zeilen sind heiß und trocken: die Labels 9 und 10, Copernicus um 06:30 und 06:40. Die zweite
Ausgabe vergleicht zwei Schreibweisen von „nicht wärmer als 22 °C“ und zeigt eine Falle, die auch bei
Masken gilt. `not temp_c > 22` behält 15 Zeilen, `temp_c <= 22` nur 14. Die fehlende Temperatur in
der Plato-Zeile macht `temp_c > 22` zu `False`, und `not` macht daraus `True`, die Zeile kommt also
mit. Willst du fehlende Werte ausschließen, sag es ausdrücklich, etwa mit einer eigenen Maske
`temp_c.notna()`.

Was anders ist als beim Maskenausdruck:

- **Wörter funktionieren.** `and`, `or` und `not` sind im String erlaubt. Weil pandas den ganzen
  String liest und nicht Python, gibt es das Problem „truth value of a Series“ nicht.
- **`&` und `|` binden wie `and` und `or`.** `"temp_c > 25 & humidity_pct < 70"` braucht keine
  zusätzlichen Klammern, anders als ein normaler Maskenausdruck.
- **Listen bedeuten `isin`.** `module_id in ["KEP", "PLA"]` ist dasselbe wie
  `module_id.isin(["KEP", "PLA"])` (<DocLink api="Series.isin" />), und `==` mit einer Liste
  bedeutet das Gleiche. `not in` und `!=` mit einer Liste kehren es um.
- **Verkettete Vergleiche funktionieren.** `20 < temp_c < 21.5` ist die Bereichsprüfung, ohne `&`.
- **Anführungszeichen.** Die Abfrage ist ein einziger String, Textwerte brauchen also die andere
  Sorte Anführungszeichen: `'module_id == "KEP"'`.
- **Ein Name, der keine Spalte ist,** löst einen `UndefinedVariableError` aus, ein Tippfehler wie
  `temp > 22` fällt sofort auf.

`query` sieht auch Variablen deines Programms: Schreib `@limit` in den String, und pandas liest die
Python-Variable `limit`. Der Step-Player kann das nicht zeichnen, probier es im Panel aus.

<TryThis>

- Ersetze `and` durch `&`: `readings.query("temp_c > 25 & humidity_pct < 70")`. Ist das Ergebnis
  gleich?
- Wähle zwei Module mit `readings.query('module_id in ["KEP", "PLA"]')`. Wie viele Zeilen?
- Nimm einen Bereich: `readings.query("20 < temp_c < 21.5")`. Welche Labels kommen zurück?
- Setze zuerst `limit = 25` und führe dann `readings.query("temp_c > @limit")` aus. Wie viele
  Zeilen?
- Probiere `readings.query("temp > 22")` und lies den Fehler.

</TryThis>

## Schwellen in Variablen

Eine zweite Tabelle zeigt, wofür `@` gut ist. Jede Kultur verträgt einen Temperaturbereich, in
`crops`: `temp_min_c` und `temp_max_c`. Die Botanikerinnen und Botaniker planen einen Tag, der
zwischen 20 und 25 °C schwankt. Eine Kultur passt, wenn ihr Minimum höchstens 20 und ihr Maximum
mindestens 25 beträgt, die ganze Schwankung also innerhalb dessen liegt, was sie verträgt. Hältst
du die beiden Zahlen in Variablen, bleibt der Query-String gleich, wenn sich der Plan ändert:

<PythonPanel code={examples.crops} />

Vier Kulturen passen: Sojabohne, Erdbeere, Basilikum und die Zwergtomate (Labels 4 bis 7). Die
letzte Zeile ist `True`: Die Version mit `@low` und `@high` liefert dieselbe Tabelle wie die, bei
der die Zahlen im String stehen. Der String ändert sich nicht, wenn du `low` und `high` änderst,
nur die beiden Zahlen darüber.

<TryThis>

- Setze `low, high = 18, 22` und führe die Query erneut aus. Welche Kulturen bleiben übrig?

</TryThis>

<SqlCompare pair={sql.hotDry}>

Der String, den du `query` gibst, liest sich fast wie eine `WHERE`-Klausel: Spaltennamen ohne
`readings[...]` und `and` statt `&`. Beide liefern die zwei Kopernikus-Messungen von 06:30 und
06:40. Ein Unterschied beim Schreiben: SQL vergleicht mit einem einfachen `=`, `query` mit `==`, wie
in Python.

</SqlCompare>

**Fazit:** `df.query("...")` filtert mit einem String, in dem Spalten direkt genannt werden und
`and`, `or`, `not`, `in` und verkettete Vergleiche funktionieren. Du bekommst dieselben Zeilen wie
mit einer Maske, einschließlich der Art, wie `NaN` bei Vergleichen durchfällt und bei `not`
durchkommt.
