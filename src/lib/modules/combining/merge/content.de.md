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

Wie viele Kilogramm hat jedes Anbaumodul geerntet? Das Ernteprotokoll kennt die `kg`, aber von jeder Ernte nur
die `planting_id`, nicht das Modul. Das Modul steht in `plantings`. Die Antwort ist auf zwei Tabellen
verteilt, und beide haben eine gemeinsame Spalte: `planting_id`.

Genau das macht <DocLink api="DataFrame.merge" />: Es verbindet sie. Für jede Zeile der linken Tabelle sucht es die Zeilen der
rechten Tabelle mit demselben Schlüssel und legt die Spalten nebeneinander.

```python
harvests.merge(plantings, on="planting_id")
```

Geh es Schritt für Schritt durch: die beiden Tabellen, der Schlüssel, der Abgleich, das Ergebnis.

<StepPlayer code={frames.harvests} start="match" />

Das fällt auf:

- Der Abgleich zählt die Partner jeder Ernte. Jede hat genau eine Pflanzung, denn viele Ernten gehören
  zu einer Pflanzung, aber eine Ernte gehört nur zu einer (ein **Many-to-one**-Merge). Das Ergebnis hat
  also so viele Zeilen wie `harvests`: 15, in der Reihenfolge der Ernten.
- Die Spalten sind die der linken Tabelle, danach die übrigen Spalten der rechten: `crop_id`,
  `module_id`, `sown`, `plants`. Der Schlüssel `planting_id` steht nur einmal da.
- Der Index ist neu, 0 bis 14. Der Index der Eingaben überlebt einen Merge nicht.
- Die Pflanzungen 9 und 10 haben noch keine Ernten und kommen in keiner Ergebniszeile vor. Standardmäßig
  behält `merge` nur Schlüssel, die auf beiden Seiten vorkommen. Wie sich das ändern lässt, zeigt das
  nächste Modul.

Jetzt die Frage, in echtem pandas:

<PythonPanel code={examples.per_module} />

Mit `module_id` neben `kg` beantworten <DocLink api="DataFrame.groupby" /> und
die Summe (<DocLink api="api.typing.SeriesGroupBy.sum" />) sie: Tychos Kartoffeln bringen 41.0 kg, Aristarchus 37.8 kg,
Plato nur 16.3 kg.

<TryThis>

- Als Funktion macht <DocLink api="merge" /> dasselbe: `pd.merge(harvests, plantings, on="planting_id")`.
- Lass `on=` weg. pandas nimmt dann die Spalten, die beide Tabellen gemeinsam haben, hier nur
  `planting_id`, und das Ergebnis ist identisch. Explizit ist sicherer: Eine neue gemeinsame Spalte
  würde den Join unbemerkt verändern.
- Häng einen zweiten Merge an, um die Art zu bekommen: Lade `crops` mit `pd.read_csv("crops.csv")` und
  verbinde über `crop_id`. Das Ergebnis hat weiterhin 15 Zeilen. Welche Art hat die meisten kg gebracht?

</TryThis>

## Schlüssel mit unterschiedlichen Namen

Oft heißt die Schlüsselspalte auf beiden Seiten anders. Das Crew-Protokoll speichert den Autor als Text
(`author`), `crew` nennt denselben Text `name`. Sag es <DocLink api="DataFrame.merge" /> mit `left_on` und
`right_on`:

<PythonPanel code={examples.names} />

Das fällt auf:

- Das Protokoll hat 6 Einträge und jeder Autor steht in `crew`, das Ergebnis hat also 6 Zeilen, in der
  Reihenfolge des Protokolls.
- Beide Schlüsselspalten bleiben: `author` und `name` enthalten denselben Text. Nur mit `on=` fasst pandas
  sie zu einer Spalte zusammen. Wirf eine davon weg, wenn du nicht beide brauchst.
- Priya Nair hat zwei Einträge geschrieben, und beide bekommen ihre Zeile aus `crew`: der Many-to-one-Fall
  von oben.

<SqlCompare pair={sql.harvests}>

`merge` ist `JOIN`, und `on=` ist die `ON`-Bedingung. Beide sind standardmäßig inner: Nur Zeilen mit
Partner auf beiden Seiten bleiben. SQL muss die gewünschten Spalten nennen, deshalb listet das `SELECT`
die Ernte-Spalten und die übrigen Pflanzungs-Spalten (den Schlüssel nur einmal, wie pandas). Ohne
`ORDER BY` verspricht SQL keine Zeilenreihenfolge; `merge` behält die Reihenfolge der linken Tabelle.

</SqlCompare>

**Fazit:** `left.merge(right, on="key")` hängt an jede Zeile von `left` die passende Zeile von `right`.
Das Ergebnis hat die linken Spalten, dann die übrigen rechten, den Schlüssel einmal und einen neuen
Index. Zeilen ohne Partner auf der anderen Seite fallen standardmäßig weg. Heißen die Schlüsselspalten verschieden, nimm
`left_on=` und `right_on=`.
