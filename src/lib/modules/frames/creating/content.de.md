<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Bisher kamen die Daten aus einer CSV-Datei. Du kannst eine Series oder einen DataFrame auch von Hand
bauen, praktisch für eine kleine Nachschlagetabelle, einen Test oder ein schnelles Experiment. Die
Crew hat gerade drei neue Saatschalen bekommen, also halten wir sie fest.

- Eine **Series** nimmt eine Liste. pandas nummeriert die Werte 0, 1, 2, …, außer du gibst mit
  `index=` ein Label pro Wert an. `name=` setzt den Namen.
- Ein **DataFrame** nimmt ein Dict aus Listen: Jeder Schlüssel ist ein Spaltenname, jede Liste die
  Werte dieser Spalte. Alle Listen müssen gleich lang sein, und jede Liste wird zu einer Series.
- Einen dtype gibst du nie an. pandas **leitet** ihn aus den Werten jeder Spalte **ab**.

<PythonPanel code={examples.trays} />

Die erste Ausgabe ist <DocLink api="Series" /> ohne Index: Labels 0, 1, 2 und dtype `int64`, weil alle
Werte ganze Zahlen sind. Die zweite gibt denselben Werten die Kulturen als Labels und einen Namen,
`seeds`. Dann macht <DocLink api="DataFrame" /> aus dem Dict eine Tabelle mit drei Zeilen und vier
Spalten, `(3, 4)`. An den <DocLink api="DataFrame.dtypes" /> siehst du, wie pandas entscheidet:

- `tray_id` und `seeds` enthalten nur ganze Zahlen: `int64`.
- `crop` enthält Text: `str`. (Das ist neu in pandas 3; ältere Versionen zeigten `object`.)
- `germ_rate` mischt Floats mit einem `None`. Der fehlende Wert wird zu `NaN`, und weil `NaN` ein
  Float ist, ist die ganze Spalte `float64`.

<TryThis>

- Ändere im Dict für `trays` die `60` bei `"seeds"` in `None`. Die Spalte wird `float64`, und der Wert erscheint als `NaN`:
  Eine einzige Lücke ändert den dtype einer ganzen Integer-Spalte.
- Ändere `"basil"` in `7`. Eine Spalte, die Text und Zahlen mischt, fällt auf `object` zurück.
- Ergänze eine Spalte `"extra": [1, 2]`. pandas lehnt das ab mit `ValueError: All arrays must be of
the same length`.
- Schlag eine Schale nach Kultur nach: `by_crop["basil"]` liefert `60`.

</TryThis>

**Fazit:** `pd.Series(liste, index=…, name=…)` und `pd.DataFrame({"col": liste, …})` bauen die beiden
Strukturen. pandas leitet pro Spalte einen dtype ab: Ganze Zahlen bleiben `int64`, ein Float oder ein
`None` unter ganzen Zahlen ergibt `float64`, Text ist `str`.
