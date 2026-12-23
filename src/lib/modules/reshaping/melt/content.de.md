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

Der Dienstplan ist für Menschen leicht zu lesen: eine Zeile pro Crew-Mitglied, eine Spalte pro
Wochentag, und die Zelle nennt das Modul, das die Person betreut (leer = frei). Zum Auswerten ist er
unpraktisch. "Wie viele Schichten bekommt jedes Modul?" hat keine einzelne Spalte zum Zählen, weil
die Modulkürzel auf sieben Spalten verteilt sind. Das ist eine **breite** Tabelle. Für die Analyse
braucht man eine **lange** mit einer Zeile pro Crew-Mitglied und Tag. <DocLink api="DataFrame.melt" />
macht das:

```python
rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")
```

- `id_vars` sind die Spalten, die unverändert bleiben und in jeder neuen Zeile wiederholt werden.
- Alle anderen Spalten werden "geschmolzen": ihre **Namen** kommen in eine neue Spalte
  (`var_name="day"`), ihre **Werte** in eine weitere (`value_name="module_id"`).

Geh es Schritt für Schritt durch und achte auf den Reshape-Schritt:

<StepPlayer code={frames.long} start="reshape" />

Das fällt auf:

- melt geht Spalte für Spalte vor: erst alle fünf `mon`-Zeilen, dann alle fünf `tue`-Zeilen und so
  weiter. Die Zeilen sind nicht nach Crew-Mitglied gruppiert.
- Das Ergebnis hat 35 Zeilen: 5 Crew-Zeilen mal 7 Tagesspalten. Aus 5 x 9 wurde 35 x 4.
- Die freien Tage sind nicht verschwunden. Es sind Zeilen mit `NaN` in `module_id`, genau 10.
- Der Index ist ein neuer `RangeIndex` von 0 bis 34; der alte Index bleibt nicht erhalten.
- Ohne `var_name` und `value_name` heißen die neuen Spalten `variable` und `value`. Benenne sie
  selbst; `day` und `module_id` sagen, was darin steht.

Zeilen mit `NaN` sind keine Schichten; entferne sie mit <DocLink api="DataFrame.dropna" />:

<StepPlayer code={frames.shifts} start="reshape" />

Übrig bleiben 25 Zeilen, eine pro echter Schicht. Ihr Index hat Lücken (0, 1, 3, 4, ...), weil
`dropna` die ursprünglichen Labels behält.

Sollen nur einige Spalten geschmolzen werden, nennst du sie mit `value_vars`. Jede Spalte, die in
keiner der beiden Listen steht, fällt dann weg:

```python
rota.melt(id_vars="crew_id", value_vars=["mon", "tue"])
```

Das ergibt 10 Zeilen (5 Crew-Zeilen mal 2 Tage) und die Spalten `crew_id`, `variable` und `value`.

Jetzt in echtem pandas:

<PythonPanel code={examples.week} />

Der Dienstplan hat die Form `(5, 9)`, die lange Tabelle `(35, 4)`, nach `dropna` bleiben `(25, 4)`.
In der langen Tabelle ist die Frage ein Aufruf von <DocLink api="Series.value_counts" />: Kepler
bekommt 6 Schichten, Tycho, Aristarchus und Plato je 5 und Copernicus 4.

<TryThis>

- Entferne `var_name` und `value_name` und sieh dir die Spaltennamen an. Sie lauten `variable` und
  `value`.
- Welcher Tag ist am stärksten besetzt? `shifts.groupby("day").size()` liefert an fünf Tagen 4 Schichten,
  am Samstag 3 und am Sonntag 2.
- Behalte die alten Labels: `rota.melt(..., ignore_index=False)` wiederholt den Index 0 bis 4 siebenmal,
  jede Crew-Zeile steht also einmal pro Tag unter ihrem eigenen Label. `long.loc[0]` gibt dann die ganze
  Woche dieser Person zurück.
- Wie viele der 25 Schichten sind `late`? Zähle mit `shifts["shift"].value_counts()`. Nur
  Crew-Mitglied 3 arbeitet spät, die Antwort ist also 5.

</TryThis>

## Tage in Wochenreihenfolge

Die Spalte `day` enthält Text, und Text sortiert alphabetisch: `fri` kommt zuerst, `mon` an dritter
Stelle. Für die Woche eines Crew-Mitglieds ist das die falsche Reihenfolge. Gib der Spalte eine
**geordnete** <DocLink api="Categorical" /> mit den Wochentagen in Kalenderreihenfolge, dann folgt das
Sortieren der Woche:

<PythonPanel code={examples.order} />

Das fällt auf:

- Kenji (Crew 2) arbeitet an fünf Tagen. Als Text sortiert lauten sie `mon, sat, thu, tue, wed`; als
  geordnete Kategorie `mon, tue, wed, thu, sat`.
- Der Dtype von `day` ist jetzt `category`. Die Werte sehen gleich aus, kennen aber ihre Reihenfolge,
  deshalb funktionieren Vergleiche wie `shifts["day"] >= "fri"`: 9 der 25 Schichten liegen auf Freitag
  oder später.
- `groupby("crew_id").size()` ist ein Aufruf auf der langen Tabelle: Jedes Crew-Mitglied hat genau 5 Schichten.

<SqlCompare pair={sql.melt}>

SQL hat kein `melt`. Der portable Weg ist ein `SELECT` pro Spalte, zusammengeklebt mit `UNION ALL`:
Jeder Zweig macht aus seiner Spalte einen Wert und schreibt den Spaltennamen als Literal dazu. Genau
das tut `melt`, und es zeigt, warum das lange Format sich lohnt: Bei sieben Tagesspalten schreibst
du sieben Zweige, bei 365 würdest du ein Skript schreiben. Ohne `ORDER BY` ist die Zeilenreihenfolge nicht
garantiert.

</SqlCompare>

**Fazit:** `melt` macht Spalten zu Zeilen: `id_vars` bleiben, die übrigen Spalten werden zu einer
Namensspalte (`var_name`) und einer Wertespalte (`value_name`), Spalte für Spalte. Leere Zellen
werden zu `NaN`-Zeilen, die du mit `dropna()` entfernst; `value_vars` schmilzt nur einige Spalten.
Lange Tabellen sind das, was `groupby` und `value_counts` brauchen.
