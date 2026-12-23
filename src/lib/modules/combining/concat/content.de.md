<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import sql from './sql.ts';
</script>

Die beiden Module der Südzone, Aristarchus (ARI) und Kepler (KEP), schicken ihre Sensorlogs als
getrennte Dateien. Beide haben dieselben Spalten, also bedeutet "in eine Tabelle bringen" nur
eines: eine auf die andere stapeln. Genau das macht <DocLink api="concat" />. Es ist kein
Abgleich über einen Schlüssel (das ist `merge`, das nächste Modul): `concat` stapelt, `merge`
gleicht ab.

```python
pd.concat([readings[readings["module_id"] == "ARI"], readings[readings["module_id"] == "KEP"]])
```

Die beiden Logs sind hier die ARI- und KEP-Zeilen von `readings`. Geh es Schritt für Schritt durch:
jede Eingabe mit ihrem Filter, dann das gestapelte Ergebnis, die Zeilen nach Herkunftstabelle
eingefärbt.

<StepPlayer code={frames.south} start="concat" />

Drei Dinge fallen auf:

- 12 Zeilen: zuerst Aristarchus' sechs, dann Keplers sechs. `concat` nimmt eine **Liste** von
  Tabellen und setzt sie in dieser Reihenfolge zusammen.
- Die Index-Labels bleiben **erhalten**. ARI hatte die Labels 18 bis 23, KEP 12 bis 17, das
  Ergebnis liest sich also 18 … 23, 12 … 17: nicht in Reihenfolge, und bei anderen Eingaben könnte
  ein Label doppelt vorkommen. Mit `ignore_index=True` werden die Zeilen neu von 0 bis 11
  durchnummeriert.
- Spalten werden **nach Namen** vereinigt, nicht nach Position. Hier haben beide Tabellen alle
  sechs Spalten, es fehlt also nichts.

Jetzt eine realistische Variante. Zwei späte Messwerte für 2041-03-14 07:00 kommen als kleine neue
Tabelle an, und du hängst sie an `readings` an:

<PythonPanel code={examples.late} />

Hier baut <DocLink api="DataFrame" /> die kleine Tabelle aus einem Dictionary von Spalten. `readings`
hat 30 Zeilen und `late` 2; das Ergebnis hat 32. Ohne `ignore_index=True` behielten die neuen
Zeilen ihre Labels 0 und 1, die `readings` schon belegt. Mit der Option bekommen sie 30 und 31,
die Labels bleiben eindeutig. `co2_ppm` ist eine Float-Spalte (ein Messwert fehlt), deshalb werden
auch die neuen ganzen Zahlen als Floats gespeichert.

<TryThis>

- Entferne `ignore_index=True` aus dem Aufruf und gib `both.tail(3)` aus. Welche Labels haben die
  späten Zeilen jetzt?
- Stapele zwei Tabellen mit unterschiedlichen Spalten:
  `pd.concat([plantings.head(2), harvests.head(2)])` (lade sie mit `pd.read_csv("plantings.csv")`
  und `pd.read_csv("harvests.csv")`). Das Ergebnis hat 9 Spalten, die Vereinigung beider. Wo einer
  Tabelle eine Spalte fehlt, füllt pandas `NaN` ein. Ganzzahl-Spalten, die ein `NaN` bekommen
  (`crop_id`, `plants`, `harvest_id`), werden zu `float64`, weil eine `int64`-Spalte es nicht
  aufnehmen kann.
- Welche Spalte haben beide Tabellen gemeinsam, sodass sie keine Lücken hat und `int64` bleibt?
  Welche Labels hat das Ergebnis?

</TryThis>

<SqlCompare pair={sql.south}>

`concat` ist das `UNION ALL` von SQL: alle Zeilen der ersten Abfrage, dann alle der zweiten. Ein
einfaches `UNION` würde zusätzlich doppelte Zeilen entfernen, was `concat` nie tut. SQL verlangt
außerdem, dass beide Abfragen passende Spaltenlisten in derselben Reihenfolge haben; pandas ordnet
die Spalten nach Namen zu und füllt Lücken mit `NaN`. SQL hat keinen Index, es gibt also keine
Labels zu behalten oder neu zu nummerieren.

</SqlCompare>

**Fazit:** `pd.concat([a, b])` stapelt Tabellen übereinander. Es ordnet Spalten nach Namen zu,
füllt fehlende mit `NaN` und behält die Index-Labels, außer du übergibst `ignore_index=True`. Nimm
es für Teile derselben Art von Daten; um Zeilen über einen Schlüssel zuzuordnen, nimm `merge`.
