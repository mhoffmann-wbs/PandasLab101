<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Du willst zu jeder Pflanzung die Temperatur ihres Moduls, also führst du `plantings` und
`readings` über `module_id` zusammen. Das läuft ohne Fehler, aber `readings` hat sechs Zeilen pro
Modul. Jede Pflanzung findet jetzt sechs Partner und taucht sechsmal auf. Eine spätere `sum` über
diese Tabelle würde jede Pflanzung sechsfach zählen, und nichts warnt dich.

```python
plantings[["planting_id", "module_id"]].merge(readings[["module_id", "temp_c"]], on="module_id")
```

Geh es Schritt für Schritt durch. Der Match-Schritt zeigt, wie viele Partner jede Pflanzung findet.

<StepPlayer code={frames.explode} start="match" />

Ein Merge vervielfacht Zeilen, sobald ein Schlüssel auf der Seite, die du nachschlägst, doppelt
vorkommt. Die Regel: Ein Schlüssel, der links `a`-mal und rechts `b`-mal vorkommt, ergibt `a × b`
Zeilen. Hier kommt jedes Modul links ein- oder mehrmals und rechts 6-mal vor: aus 10 Pflanzungen
werden 60 Zeilen.

Lass pandas die erwartete Beziehung mit `validate=` in <DocLink api="DataFrame.merge" /> prüfen:

- `"one_to_one"` (oder `"1:1"`): die Schlüssel sind auf beiden Seiten eindeutig.
- `"one_to_many"` (`"1:m"`): links eindeutig, rechts sind Duplikate erlaubt.
- `"many_to_one"` (`"m:1"`): links sind Duplikate erlaubt, rechts eindeutig.

Bricht die Datenlage das Versprechen, löst pandas einen <DocLink api="errors.MergeError" /> aus,
statt still Zeilen zu vervielfachen. `validate` prüft nur und ändert das Ergebnis nie. Kombiniere
es mit der Gewohnheit, `len()` vor und nach dem Merge zu vergleichen.

<PythonPanel code={examples.check} />

Die Explosion macht aus 10 Zeilen 60. `plantings.merge(harvests, …, validate="one_to_one")`
scheitert mit `MergeError`: "Merge keys are not unique in right dataset; not a one-to-one merge",
denn eine Pflanzung hat mehrere Ernten. `"one_to_many"` geht durch und liefert 15 Zeilen. Umgekehrt
geht `harvests.merge(plantings, …, validate="many_to_one")` durch und behält alle 15 Zeilen von
`harvests`.

Die Lösung für die Temperatur-Geschichte: Reduziere `readings` zuerst auf eine Zeile pro Modul, mit <DocLink api="DataFrame.groupby" /> und <DocLink api="api.typing.SeriesGroupBy.mean" />, mache aus
dem Ergebnis mit <DocLink api="Series.reset_index" /> wieder eine Tabelle und führe dann
many-to-one zusammen. Das Ergebnis hat wieder 10 Zeilen, eine pro Pflanzung.

## An den Zahlen erkennen

Die Erntesumme ist die Zahl, die du bewachen solltest. Verbinde die 15 Ernten mit ihren Pflanzungen
(many-to-one), dann ergibt `kg` weiter 146.6. Verbinde jetzt über `module_id` mit `readings`, das sechs
Zeilen pro Modul hat, und jede Ernte steht sechsmal da:

<PythonPanel code={examples.total} />

Das fällt auf:

- Der Merge läuft ohne Fehler: aus 15 Zeilen werden 90, und die Summe ist 879.6 kg, sechsmal zu hoch.
  Kein `NaN`, keine Warnung. Nur eine Summe, die nicht zur Quelltabelle passt, verrät es.
- Sieh dir die Schlüssel vor dem Merge an. <DocLink api="Series.duplicated" /> mit `keep=False` markiert
  jede Zeile, deren Schlüssel mehrfach vorkommt, nicht nur die späteren. In `readings` sind alle 30 Zeilen
  markiert und `is_unique` ist `False`: kein Schlüssel, in dem man nachschlagen kann.
- `validate` und `indicator=True` passen zusammen. `validate` stoppt eine falsche Beziehung, und `_merge`
  bestätigt danach, dass jede Zeile ihren Partner gefunden hat.

<TryThis>

- Ändere den ersten Merge auf `validate="many_to_one"`. Welchen Fehler bekommst du, und auf welcher
  Seite stecken die Duplikate?
- Probiere `validate="1:m"` bei `plantings.merge(harvests, on="planting_id")`: die Kurzschreibweise
  verhält sich wie `"one_to_many"`.
- Lass in der Lösung `validate` weg und gib `len(fixed)` aus. Die Zahl ist gleich, aber nichts
  würde dich warnen, wenn `per_module` je ein Modul doppelt enthielte.

</TryThis>

**Fazit:** Doppelte Schlüssel vervielfachen Zeilen (`a × b` pro Schlüssel). Mit
`validate="one_to_one"`, `"one_to_many"` oder `"many_to_one"` wird aus einer stillen Explosion ein
`MergeError`. Vergleiche `len()` vor und nach dem Merge und aggregiere auf eine Zeile pro Schlüssel,
bevor du zusammenführst, wenn du nur eine Zusammenfassung brauchst.
