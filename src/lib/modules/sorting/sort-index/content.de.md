<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Filtern und Sortieren lassen die Index-Labels, wie sie waren. Das ist nützlich: Nach
`harvests.nlargest(3, "kg")` siehst du noch, dass diese Zeilen in der vollen Tabelle 5, 11 und 2
waren. Manchmal willst du aber eine saubere Tabelle mit frischem `0, 1, 2` oder die ursprüngliche
Reihenfolge zurück. Dafür gibt es zwei Methoden.

Die Methode <DocLink api="DataFrame.reset_index" /> wirft die alten Labels weg und nummeriert die Zeilen neu:

```python
harvests.nlargest(3, "kg").reset_index(drop=True)
```

<StepPlayer code={frames.fresh} start="reset_index" />

Ohne `drop=True` geht der alte Index nicht verloren, sondern wird zu einer Spalte namens `index`. Das
ist praktisch, wenn die alten Labels etwas bedeuten, und Ballast, wenn nicht.

Ihr Gegenstück <DocLink api="DataFrame.sort_index" /> geht den umgekehrten Weg: Es ordnet die Zeilen nach ihren
Index-Labels. Weil die Labels mit ihren Zeilen gewandert sind, stellt `sort_index()` nach einem
`sort_values` die ursprüngliche Reihenfolge wieder her.

Bei einem `value_counts`-Ergebnis enthält der Index die gezählten Werte, `sort_index` ordnet also
danach, hier alphabetisch. <DocLink api="Series.sort_index" /> ist die Series-Variante:

```python
crew["role"].value_counts().sort_index()
```

<StepPlayer code={frames.counts} start="sort" />

Beide Ideen in echtem pandas:

<PythonPanel code={examples.fresh} />

Die erste Tabelle hat den Index `0, 1, 2`. Die zweite hat dieselben Zeilen plus eine Spalte `index` mit
5, 11 und 2. In der dritten bringt `sort_index()` diese Zeilen in die Reihenfolge 2, 5, 11. Die letzte
Ausgabe listet die Rollen alphabetisch: botanist 2, commander 1, engineer 2, nutritionist 1.

<TryThis>

- Führe `harvests.sort_values("kg").sort_index()` aus. Bekommst du die ursprüngliche Reihenfolge
  zurück? Vergleiche mit `harvests`.
- Ergänze `ascending=False` bei `sort_index()` auf den Rollen-Zählungen. Welche Rolle steht vorn?
- Gib `harvests.sort_values("kg").head(3).reset_index(drop=True).index.tolist()` aus.
- Eine Vorschau aufs nächste Kapitel: `harvests.groupby("grade")["kg"].sum()` hat die Güteklassen als
  Index. Hänge `.reset_index()` an: Wie viele Spalten hat das Ergebnis, und wie heißen sie?

</TryThis>

## Auch die Spalten haben einen Index

Ein DataFrame hat zwei Achsen, und die Spalten sind Labels wie die Zeilen. `sort_index(axis=1)`
ordnet die Spalten nach ihren Namen. Das hilft bei einer Tabelle mit vielen Spalten: Du findest einen
Namen nach dem Alphabet statt dort, wo die Datei ihn zufällig hingelegt hat.

<PythonPanel code={examples.columns} />

Die Ernte-Spalten stehen als `grade`, `harvest_id`, `harvested`, `kg`, `planting_id` da:
alphabetisch, wo die Datei `harvest_id`, `planting_id`, `harvested`, `kg`, `grade` hat. Die Werte
wandern nicht; jede Spalte behält ihre eigenen Zeilen. Mit `ascending=False` dreht sich die
Reihenfolge um. Ohne `axis=1` sortiert `sort_index` immer die Zeilen.

**Fazit:** `sort_index` ordnet nach den Labels (und stellt nach einem `sort_values` die ursprüngliche
Reihenfolge wieder her), `reset_index(drop=True)` ersetzt sie durch ein frisches `0, 1, 2, …`. Ohne
`drop=True` wird der alte Index zur Spalte `index`. Mit `axis=1` sortiert dieselbe Methode die
Spalten nach ihrem Namen.
