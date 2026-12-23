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

Eine berechnete Series nützt erst, wenn sie in der Tabelle steht. Dafür gibt es zwei Wege, und sie
unterscheiden sich in einem wichtigen Punkt: Verändert sich die ursprüngliche Tabelle?

Der erste Weg ist die einfache Zuweisung: `crops["span_c"] = crops["temp_max_c"] - crops["temp_min_c"]`.
Sie fügt die Spalte direkt in `crops` ein, an Ort und Stelle. Der zweite
ist <DocLink api="DataFrame.assign" />: `crops.assign(span_c=…)` lässt `crops` in Ruhe und liefert eine
neue Tabelle mit der zusätzlichen Spalte. Der Name der neuen Spalte ist das Schlüsselwort.

<StepPlayer code={frames.span} start="assign" />

Weil `assign` eine Tabelle zurückgibt, kannst du gleich die nächste Methode darauf aufrufen. Deshalb
eignet es sich für Ketten: ein Schritt nach dem anderen, ohne Zwischenvariablen. Braucht ein Schritt
die Tabelle **so, wie sie an dieser Stelle der Kette ist**, übergib eine Funktion: `lambda d: …`
bekommt die aktuelle Tabelle als `d`.

<StepPlayer code={frames.chain} start="assign" />

Das zweite `assign` benutzt `d["span_c"]`, eine Spalte, die in `crops` selbst gar nicht existiert.
Nur die Lambda sieht sie, weil sie das Ergebnis des ersten `assign` bekommt.

Lass alle drei Varianten in echtem pandas laufen:

<PythonPanel code={examples.assign} />

Die erste Zeile gibt `False` aus: Nach `crops.assign(…)` hat das Original kein `span_c`. Die Tabelle
`wide` hat es, mit 6.0, 6.0 und 7.0 für die ersten drei Pflanzen. Nach der einfachen Zuweisung gibt
die Prüfung `True` aus: Jetzt hat sich `crops` selbst verändert. Die Kette endet mit zwei neuen
Spalten, und nur Bloomsdale und Tycho Early, beide mit einer Spanne von 8.0, sind `wide`.

<TryThis>

- Baue die Kette auf einer frischen Tabelle und packe beide Spalten in einen einzigen Aufruf:
  `pd.read_csv("crops.csv").assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"], wide=lambda d: d["span_c"] > 7)`.
  Schlüsselwortargumente werden von links nach rechts ausgewertet, `wide` kann also `span_c` benutzen.
- Weise einen einzelnen Wert zu: `crops["unit"] = "C"` füllt jede Zeile damit.
- Gib `crops.columns.tolist()` vor und nach der einfachen Zuweisung aus und sieh, wo die neue Spalte
  landet: immer am Ende.
- Filtere zuerst und füge dann die Spalte hinzu: `crops.query("temp_min_c >= 18").assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"])`.
  Die Lambda-Funktion bekommt die 5 Kulturen, die die Abfrage passiert haben, mit ihren ursprünglichen
  Labels 0, 4, 5, 6 und 7. `query` hat schon eine neue Tabelle geliefert, `assign` fügt die Spalte also
  dieser Kopie hinzu, und das ursprüngliche `crops` bleibt unberührt.

</TryThis>

<SqlCompare pair={sql.span}>

`assign` ist `SELECT *` plus ein weiterer Ausdruck mit `AS`: alle Spalten und die neue am Ende.
Keins von beiden ändert die gespeicherte Tabelle. `assign` gibt einen neuen DataFrame zurück, und
ein `SELECT` liest nur.

</SqlCompare>

**Fazit:** `df["col"] = …` verändert die Tabelle, die du hast, `df.assign(col=…)` gibt dir eine neue.
Nimm `assign` mit `lambda d: …` in Ketten, damit jeder Schritt die Tabelle so sieht, wie sie an
dieser Stelle ist.
