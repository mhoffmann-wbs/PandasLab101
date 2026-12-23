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

`plantings` kennt ein Modul nur über sein Kürzel: `ARI`, `KEP`, `PLA`. Wie heißt das Modul, in
welcher Zone liegt es, welches Licht hat es? Das steht in `modules`, einer **Nachschlagetabelle**
mit genau einer Zeile pro `module_id`. Machst du `module_id` zum Index dieser Tabelle, verhält sie
sich wie ein Wörterbuch: Schlüssel rein, Zeile raus. <DocLink api="DataFrame.join" /> erledigt
dieses Nachschlagen dann für alle Pflanzungen auf einmal.

```python
plantings.join(modules.set_index("module_id"), on="module_id")
```

Zuerst verschiebt <DocLink api="DataFrame.set_index" /> die Spalte `module_id` in den Index. Dann
nimmt `join` die in `on=` genannte Spalte der Pflanzungen und schlägt jeden Wert in diesem Index
nach.

<StepPlayer code={frames.lookup} start="merge" />

Darauf kommt es an:

- Nach `set_index("module_id")` ist der Schlüssel der **Index** mit dem Namen `module_id`. Er ist
  keine Spalte mehr, die Nachschlagetabelle hat nur noch `name`, `zone`, `light`, `area_m2`, `opened`.
- `join` ist standardmäßig ein **Left Join** (`how="left"`). Alle 10 Pflanzungen bleiben erhalten.
  Fehlt der Schlüssel einer Pflanzung in der Nachschlagetabelle, stünde `NaN` in den neuen Spalten;
  hier wird jeder gefunden.
- Das Ergebnis behält den **Index der linken Tabelle**, 0 bis 9, und ihre Spalten: erst die der
  Pflanzungen, dann die der Nachschlagetabelle. `merge` baut dagegen immer einen neuen Index auf.
- `join` ist eine Abkürzung für ein Merge über den Index: Hier entspricht es
  `plantings.merge(modules, on="module_id", how="left")`, siehe <DocLink api="DataFrame.merge" />.

Jetzt in echtem pandas:

<PythonPanel code={examples.lookup} />

Die erste Ausgabe ist die Nachschlagetabelle: `module_id` steht links der Spalten als Index, nicht
als Spalte. Die zweite sind die verbundenen Pflanzungen. Die Pflanzungen 4 und 8 bekamen beide
`Plato`, `core`, `light pipe`: Eine Zeile der Nachschlagetabelle bedient jede Pflanzung dieses Moduls.

<TryThis>

- Index auf Index: `crew.set_index("crew_id").join(rota.set_index("crew_id"))` (beide Tabellen mit
  `pd.read_csv` laden). Ohne `on=` gleicht `join` Index mit Index ab. Die Kommandantin (crew 1) hat
  keine Zeile in `rota`, also sind `shift` und alle Wochentage `NaN`.
- Verbinde die Crew mit der Nachschlagetabelle: `crew.join(modules.set_index("module_id"))`. pandas
  wirft einen `ValueError`: columns overlap but no suffix specified. Beide Tabellen haben eine Spalte
  `name`. Mit `lsuffix="_crew"` heißt die der Crew `name_crew`; `rsuffix` benennt die rechte um.
- Sag, was du erwartest: `plantings.join(modules.set_index("module_id"), on="module_id", validate="m:1")`
  läuft durch, wie bei `merge`. Dreh es um mit
  `modules.set_index("module_id").join(plantings.set_index("module_id"), validate="1:1")`, und du bekommst
  einen `MergeError`, weil ein Modul mehrere Pflanzungen hat.
- Behalte nur einige Pflanzungen, zum Beispiel `plantings[plantings["plants"] > 40]`, und verbinde
  erneut. Das Ergebnis behält die ursprünglichen Index-Labels dieser Zeilen. Mit `merge` beginnt der
  Index dagegen bei 0.

</TryThis>

## Mehrere Nachschlagetabellen auf einmal

`join` nimmt auch eine **Liste** von Tabellen und hängt alle an die linke an. Sie werden über den Index
abgeglichen, gib also jedem Teil zuerst denselben Index. Hier bekommt `modules` zwei Zusammenfassungen pro
Modul: die geernteten Kilogramm und die Zahl der Pflanzungen, beide
mit <DocLink api="api.typing.DataFrameGroupBy.agg" /> und benannter Aggregation gebaut:

<PythonPanel code={examples.many} />

Das fällt auf:

- Ein Aufruf, drei Tabellen: Das Ergebnis hat 5 Zeilen (eine pro Modul) und die Spalten `name`, `zone`, `kg`,
  `plantings`. Der linke Index, `module_id`, bleibt.
- Eine Liste geht nur Index auf Index. Für ein Nachschlagen über eine Spalte, wie im ersten Beispiel, nimm
  `on=` mit jeweils einer Tabelle.
- Die Liste benutzt für alle Joins dasselbe `how=`. Beim Standard `"left"` bleiben alle Module.

<TryThis>

- Behalte in der `kg`-Tabelle nur die Module mit mehr als 20 kg (`kg[kg["kg"] > 20]`) und übergib `how="inner"`
  an `join`: Plato fällt weg, 4 Zeilen bleiben. Mit `how="outer"` bleiben alle 5, Plato mit `NaN` in `kg`,
  und der Index kommt sortiert heraus.

</TryThis>

<SqlCompare pair={sql.lookup}>

`join` mit einer Nachschlagetabelle ist ein `LEFT JOIN` über den Primärschlüssel der
Nachschlagetabelle: `m.module_id` wird mit `p.module_id` verglichen. SQL hat keinen Index, in den
sich der Schlüssel verschieben ließe. `module_id` ist auf beiden Seiten eine gewöhnliche Spalte, und
die Join-Bedingung nennt sie. Weil beide Spalten `module_id` heißen, bekäme man den Schlüssel
doppelt; die Abfrage wählt deshalb die Spalten der Nachschlagetabelle namentlich aus.

</SqlCompare>

**Fazit:** `set_index(key)` macht aus einer Nachschlagetabelle ein Wörterbuch, und
`left.join(lookup, on=key)` hängt ihre Spalten an jede Zeile von `left`. Es ist ein Left Join, der den
linken Index behält; nicht gefundene Schlüssel ergeben `NaN`. Spalten mit gleichem Namen brauchen
`lsuffix` oder `rsuffix`. Es ist ein Merge über den Index; stehen auf beiden Seiten gewöhnliche
Spalten, greifst du besser zu `merge`.
