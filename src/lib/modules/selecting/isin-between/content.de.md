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

Kepler und Plato sind die beiden Module, die über Lichtleiter statt LEDs beleuchtet werden. Mit dem,
was du bisher kennst, würdest du `(readings["module_id"] == "KEP") | (readings["module_id"] == "PLA")`
schreiben. Das funktioniert, wächst aber mit jedem Wert, den du ergänzt. Zwei Methoden decken die
zwei häufigsten Fragen dieser Art ab: „Ist der Wert einer von diesen?“ und „Liegt der Wert in
diesem Bereich?“

Die Methode <DocLink api="Series.isin" /> bekommt eine Liste und liefert `True`, wo der Wert darin vorkommt:
`readings["module_id"].isin(["KEP", "PLA"])`. Das ist dieselbe Maske wie die Kette aus `==`, mit
`|` verbunden, in einem Aufruf.

<StepPlayer code={frames.isin} start="compute" />

Der Vergleichsschritt zeigt die ganze Liste als eine Operation, und der Filter behält die 12
Zeilen von Kepler (Labels 12 bis 17) und Plato (24 bis 29).

Die Methode <DocLink api="Series.between" /> prüft einen Bereich: `readings["temp_c"].between(21.8, 22.2)`
entspricht `(temp_c >= 21.8) & (temp_c <= 22.2)`. Beide Grenzen sind standardmäßig
**eingeschlossen**.

<StepPlayer code={frames.between} start="compute" />

Platos Zeile mit der fehlenden Temperatur ist nicht dabei: Eine Bereichsprüfung auf `NaN` liefert
`False`, wie jeder Vergleich.

Jetzt beides in echtem pandas:

<PythonPanel code={examples.pick} />

Die erste Zahl ist die Anzahl der Zeilen von Kepler oder Plato: 12. Danach die ersten drei davon.
Die zweite Tabelle hat 4 Zeilen: Tychos 21,8, 22,2 und 22,2 °C sowie Platos 21,9 °C. Die Messungen mit
genau 21,8 und 22,2 sind dabei, weil die Grenzen zählen.

Das Schlüsselwort `inclusive` ändert das. `"both"` ist der Standard, `"left"` und `"right"`
schließen nur eine Grenze ein, `"neither"` keine. Mit `inclusive="neither"` bleibt aus demselben
Bereich nur die eine Messung mit 21,9 °C.

<TryThis>

- Wähle die Messungen von Copernicus und Aristarchus: `readings["module_id"].isin(["COP", "ARI"])`.
  Wie viele Zeilen?
- Verneine eine Maske mit `~`: `readings[~readings["module_id"].isin(["KEP", "PLA"])]` behält die
  anderen drei Module (18 Zeilen).
- Probiere `inclusive="neither"`, `"left"` und `"right"` im `between`-Aufruf und zähl die Zeilen
  mit <DocLink api="Series.sum" />, etwa `mild.sum()`. `"left"` behält 2 Zeilen, `"right"` 3.
- Kombiniere beides: `readings["module_id"].isin(["KEP", "PLA"]) & readings["temp_c"].between(20, 22)`
  kommt ohne zusätzliche Klammern aus, weil jede Seite ein Methodenaufruf ist. Welche Labels bleiben?
- Übergib einen einfachen String, `readings["module_id"].isin("KEP")`, und lies den `TypeError`:
  `isin` will eine Liste.
- Lade `harvests = pd.read_csv("harvests.csv")` und probiere `harvests[~harvests["kg"].between(1, 15)]`.
  Welche zwei Ernten liegen außerhalb des Bereichs?

</TryThis>

## Nach NaN suchen

Oben hast du gesehen, dass eine Bereichsprüfung auf `NaN` `False` liefert und ein Vergleich mit `==` nie ein
`NaN` findet. `isin` ist die Ausnahme. Steht `NaN` **in der Liste**, trifft es die fehlenden Werte:
`readings["temp_c"].isin([float("nan")])`. Während `==` sagt „unbekannt ist nie gleich“, fragt
`isin`: „Steht dieser Wert in meiner Liste?“, und `NaN` ist ein Wert, den du in die Liste schreiben
kannst.

<PythonPanel code={examples.nan} />

Der Vergleich mit `==` findet 0 Zeilen. Die `isin`-Maske findet 1: Platos Messung um 06:20,
Label 26. Für ein schlichtes „fehlt es?“ ist <DocLink api="Series.isna" /> die klarere Wahl, aber
`isin` ist praktisch, wenn die Liste echte Werte und `NaN` mischt, etwa `isin([20.8, float("nan")])`.

<SqlCompare pair={sql.mild}>

`isin` ist `IN` mit einer Liste, `between` ist `BETWEEN … AND …`. Beide schließen ihre Grenzen
ein, wie pandas' Standard `inclusive="both"`: Die Messungen mit genau 21,8 und 22,2 °C sind im
Ergebnis.

</SqlCompare>

**Fazit:** `isin([...])` ersetzt eine Kette aus `==` mit `|`, und `between(a, b)` ersetzt ein Paar
aus `>=` und `<=` mit `&`. Beide liefern eine boolesche Maske, beide sind für `NaN` `False`, und
`between` schließt beide Grenzen ein, solange du nicht `inclusive=` setzt.
