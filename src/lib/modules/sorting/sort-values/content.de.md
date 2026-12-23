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

Das Erntelog listet die Ernten in der Reihenfolge, in der sie eingetragen wurden. Die Küche will sie
nach Qualität: die beste Güteklasse zuerst, und innerhalb einer Güteklasse die größte Ernte zuerst. Das
sind zwei Sortierschlüssel, und <DocLink api="DataFrame.sort_values" /> nimmt sie als Liste.

```python
harvests.sort_values(["grade", "kg"], ascending=[True, False])
```

Der erste Schlüssel, `grade`, bestimmt die Reihenfolge. Erst wenn zwei Zeilen dieselbe Güteklasse haben,
darf der zweite Schlüssel, `kg`, mitreden. Jeder Schlüssel hat seine eigene Richtung:
`ascending=[True, False]` heißt Güteklasse A bis C, aber kg von groß nach klein. Gibst du nur ein
einzelnes `True` oder `False` an, gilt es für alle Schlüssel.

Geh es Schritt für Schritt durch: die Tabelle, dann die Sortierung mit den markierten Schlüsseln.

<StepPlayer code={frames.byGrade} start="sort" />

Das fällt in der sortierten Tabelle auf:

- Der Index wandert mit seinen Zeilen. Zeile 9 (Ernte 10, die größte der Güteklasse A) steht jetzt oben
  und heißt immer noch 9. Sortieren nummeriert nie neu.
- Ernte 14 hat noch keine Güteklasse, `grade` ist also `NaN`. Fehlende Werte landen am **Ende**, egal in
  welche Richtung. Mit `na_position="first"` stehen sie stattdessen oben.

Jetzt in echtem pandas:

<PythonPanel code={examples.byGrade} />

Du bekommst alle 15 Zeilen: sieben der Güteklasse A, fünf der Güteklasse B, zwei der Güteklasse C und ganz unten
die Ernte ohne Güteklasse. Innerhalb jeder Güteklasse fällt `kg` von oben nach unten.

Noch etwas zu Gleichständen. Bei einem einzelnen Schlüssel wie `kg` liegen die beiden Ernten mit
8.4 kg (4 und 11) gleichauf. Der Standardalgorithmus von pandas ist nicht stabil, er darf gleiche
Zeilen also in beliebiger Reihenfolge ausgeben, und die kann sich von Rechner zu Rechner
unterscheiden. Der Step-Player markiert solche Gleichstände. Sollen gleiche Zeilen ihre
ursprüngliche Reihenfolge behalten, gib `kind="stable"` an.

<TryThis>

- Ergänze `na_position="first"`. Welche Zeile steht jetzt oben?
- Gib `ascending=False` einmal ohne Liste an. Welche Ernte kommt zuerst, und wo landet die Ernte ohne
  Güteklasse?
- Sortiere nur nach `kg` mit `ascending=False, kind="stable"`. Welche der beiden Ernten mit 8.4 kg,
  4 oder 11, kommt zuerst? Warum?

</TryThis>

## Nach etwas Berechnetem sortieren

Die Crew-Liste soll nach Nachnamen laufen. In `name` steht aber „Vorname Nachname“, ein einfaches
Sortieren geht also nach dem Vornamen. Das Argument `key` von `sort_values` nimmt eine Funktion: Sie
bekommt die Sortierspalte als Series und gibt die Werte zurück, nach denen pandas stattdessen
sortieren soll. Hier das letzte Wort jedes Namens, mit <DocLink api="Series.str.split" />:

<PythonPanel code={examples.bySurname} />

Die IDs kommen in der Reihenfolge 5, 1, 3, 4, 6, 2: Becker, Demir, Ferreira, Kamau, Nair, Watanabe.
Die Spalte `name` enthält weiter die vollen Namen; der Schlüssel bestimmt nur die Reihenfolge und wird
danach verworfen. Die Funktion muss eine Series zurückgeben, die so lang ist wie die Spalte, die sie
bekommen hat. Bei einer Liste von Schlüsseln wird sie für jede Schlüsselspalte einzeln aufgerufen.

<TryThis>

- Ergänze `ascending=False` bei der Sortierung nach Nachnamen. Wer steht vorn?
- Sortiere `crew["home_country"]` nach Länge: `key=lambda s: s.str.len()`, mit `kind="stable"`. Japan,
  Kenya und India haben alle fünf Buchstaben: in welcher Reihenfolge kommen sie?

</TryThis>

<SqlCompare pair={sql.byGrade}>

Mehrere Schlüssel mit eigener Richtung sind `ORDER BY grade, kg DESC`. Der Haken ist die Ernte
ohne Güteklasse: pandas stellt `NaN` in beiden Richtungen ans Ende, die Datenbanken sind sich aber
nicht einig, wohin `NULL` kommt. `NULLS LAST` legt es in PostgreSQL und SQLite fest; MySQL kennt das
nicht, dort sortiert zuerst `grade IS NULL` (falsch vor wahr).

</SqlCompare>

**Fazit:** `sort_values` nimmt eine Liste von Schlüsseln; der erste entscheidet, die folgenden lösen
Gleichstände auf. Gib jedem Schlüssel sein eigenes `ascending`. `NaN` kommt ans Ende (oder mit
`na_position` an den Anfang), der Index wandert mit den Zeilen, und `kind="stable"` lässt gleiche
Zeilen in ihrer ursprünglichen Reihenfolge. Mit `key=` sortierst du nach etwas, das aus der Spalte
berechnet wird, etwa dem Nachnamen, während die Werte unverändert bleiben.
