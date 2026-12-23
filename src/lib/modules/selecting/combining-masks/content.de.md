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

Warm allein ist kein Problem. Warm und trocken zugleich schon: Die Pflanzen verlieren dann schnell
Wasser. Eine Maske kann das nicht ausdrücken, aber zwei Masken lassen sich Zeile für Zeile mit drei
Operatoren zu einer verbinden:

- `a & b` ist **und**: `True` nur dort, wo beide Masken `True` sind.
- `a | b` ist **oder**: `True`, wo mindestens eine Maske `True` ist.
- `~a` ist **nicht**: macht aus jedem `True` ein `False` und umgekehrt.

Geh den Filter für „wärmer als 22 °C und unter 70 % Luftfeuchtigkeit“ Schritt für Schritt durch.
Die zwei Vergleiche liefern zwei Masken, `&` führt sie zusammen, und die zusammengeführte Maske
filtert die Tabelle.

<StepPlayer code={frames.both} start="compute" />

Eine Zeile kommt nur durch, wenn beide Masken `True` sagen. Messung 8 (Copernicus um 06:10) ist
warm, aber mit 71.4 % zu feucht, die zweite Maske hält sie auf. Und der Index springt wieder: Die
Zeilenlabels sind die der ursprünglichen Tabelle.

Dieselbe Idee in echtem pandas, mit jeder Maske in einer Variablen:

<PythonPanel code={examples.combine} />

Die Tabelle zeigt die 8 Zeilen, die warm und trocken sind. Die letzte Zeile zählt die anderen
Kombinationen: 29 Zeilen sind warm **oder** trocken, und `~warm` behält 15 Zeilen, die nicht warmen.
Das ist eine mehr als bei `readings["temp_c"] <= 22` (14). Die Plato-Zeile ohne Temperatur ist
nicht warm, deshalb behält `~` sie. Ein Vergleich kann „kühl“ nicht von „unbekannt“ unterscheiden,
und die Verneinung auch nicht.

**Warum die Klammern?** `&` und `|` binden stärker als `>` und `<`. Ohne Klammern liest Python
`readings["temp_c"] > 22 & readings["humidity_pct"] < 70` als
`readings["temp_c"] > (22 & readings["humidity_pct"]) < 70`, und pandas wirft einen `TypeError`:
Ein bitweises „und“ zwischen einer Zahl und einer Spalte aus Fließkommazahlen geht nicht. Wenn du
die Masken in Variablen schreibst oder jeden Vergleich einzeln klammerst, tritt das Problem nicht
auf: `(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)`.

**Warum nicht `and` / `or`?** Sie wollen genau ein `True` oder `False`, und eine Series mit 30
Werten ist keins. pandas lehnt mit `ValueError: The truth value of a Series is ambiguous` ab.
Dasselbe gilt für `not`. Nimm `&`, `|`, `~`, sobald eine Series im Spiel ist.

<TryThis>

- Füge eine dritte Bedingung hinzu: `readings[warm & dry & (readings["co2_ppm"] > 900)]`. Welche
  Zeilen bleiben übrig? Warum brauchst du Klammern um den letzten Vergleich, um die Variablen aber
  nicht?
- Zähle die Zeilen mit <DocLink api="Series.sum" />: `(warm & dry).sum()`.
- Wähle Copernicus oder Aristarchus mit `|`:
  `readings[(readings["module_id"] == "COP") | (readings["module_id"] == "ARI")]`. Wie viele Zeilen?
- Lass die Klammern in `readings["temp_c"] > 22 & readings["humidity_pct"] < 70` weg und lies den
  Fehler. Ersetze dann `&` durch `and`: ein anderer Fehler.

</TryThis>

## Ein Modul, ein Ausreißer

Masken aus verschiedenen Spalten beantworten oft eine Frage zu einem Modul: Die Heizung von
Aristarchus (`ARI`) steht im Verdacht, einen Ausreißer zu haben. Aristarchus läuft bei etwa 26 °C,
ein Wert über 30 °C ist also nicht normal. „Modul ARI **und** über 30 °C“ ist eine Maske für das
Modul und eine für den Wert, verbunden mit `&`.

Ein vierter Operator ist `^`, das **ausschließende Oder**: `True`, wo genau eine der beiden Masken
`True` ist. Warm xor trocken lässt die Zeilen übrig, die warm, aber feucht oder kühl, aber trocken
sind.

<PythonPanel code={examples.glitch} />

Die erste Tabelle hat genau eine Zeile: Aristarchus um 06:50 mit 31.8 °C, Label 23, nach fünf
Messungen zwischen 25.6 und 26.8 °C. Die zweite Ausgabe zeigt drei Zahlen: 21 Zeilen für `^`, 8 für
`&` und 29 für `|`. Die Zahlen gehen auf, denn `|` ist „genau eine“ plus „beide“: 21 + 8 = 29.

Die letzte Zeile ist die Falle von oben, mit den Masken in Variablen.
`warm & readings["humidity_pct"] < 70` wird als `(warm & readings["humidity_pct"]) < 70` gelesen.
pandas löst hier keinen Fehler aus: Es macht aus der Luftfeuchte `True` und `False`, und der
Vergleich dieser Maske mit 70 ist überall `True`. Der Filter behält alle 30 Zeilen. Liefert ein
Filter mehr, als du erwartest, prüf zuerst die Klammern.

<TryThis>

- Welche Messungen liefert `readings[ari | spike]`? Vergleiche die Anzahl mit der `&`-Version.
- Ersetze `^` durch `!=` zwischen den beiden Masken: `warm != dry`. Ist es dieselbe Maske?

</TryThis>

Viele Werte mit `|` aufzuzählen wird lang. Das nächste Modul zeigt einen kürzeren Weg für den Fall
„einer dieser Werte“.

<SqlCompare pair={sql.notWarm}>

`&`, `|` und `~` sind `AND`, `OR` und `NOT`, und SQL braucht keine zusätzlichen Klammern: Seine
Vergleiche binden stärker als `AND`. Pass aber beim `NOT` auf. pandas beantwortet `NaN > 22` mit
`False`, `~` macht daraus `True`, und Platos Aussetzer ist unter den 15 Zeilen. In SQL ist
`NULL > 22` unbekannt, und `NOT` unbekannt bleibt unbekannt, also liefert `WHERE NOT (temp_c > 22)`
allein nur 14 Zeilen. Das `OR temp_c IS NULL` holt die fehlende Zeile zurück.

</SqlCompare>

**Fazit:** Verbinde Masken mit `&`, `|` und `~` und setz jeden Vergleich in eigene Klammern, denn
`&` und `|` binden stärker als Vergleiche. `and`, `or` und `not` lösen bei einer Series einen
`ValueError` aus.
