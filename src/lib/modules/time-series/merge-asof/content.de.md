<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Wie warm war es im Modul, als geerntet wurde? Das Erntelog hat ein Datum, die stündlichen Messwerte haben
einen Zeitstempel, und beide stimmen fast nie genau überein. Ein gewöhnlicher Merge über die Zeit
fände nur dann einen Partner, wenn beide Seiten denselben Zeitpunkt tragen. Du willst stattdessen
die **letzte Messung zu oder vor** der Ernte.

Das macht <DocLink api="merge_asof" />: Für jede Zeile der linken Tabelle schaut es in die rechte und
nimmt die letzte Zeile, deren Schlüssel nicht später ist als der linke. Es ist ein Left Join, jede
linke Zeile bleibt also erhalten. Zwei Bedingungen:

- **Beide Seiten sind nach dem `on`-Schlüssel sortiert** (hier `left_on`/`right_on`, weil die Spalten
  verschieden heißen). pandas sortiert nicht für dich und wirft einen `ValueError`, wenn die Reihenfolge
  nicht stimmt.
- **`by=`** beschränkt die Suche auf Zeilen mit demselben Wert in einer weiteren Spalte. Eine Ernte in
  KEP soll nicht die Messung von ARI borgen, also übergibst du `by="module_id"`.

Das Erntelog kennt nur die `planting_id`; das Modul steht in `plantings`. Zuerst ergänzt also ein
gewöhnlicher <DocLink api="DataFrame.merge" /> die `module_id`, dann werden beide Tabellen nach Zeit
sortiert (<DocLink api="DataFrame.sort_values" />), und der As-of-Join folgt:

<PythonPanel code={examples.asof} />

Alle 15 Ernten sind noch da. Die Messungen reichen von 2041-03-08 bis 2041-03-14, und die 10 Ernten
innerhalb dieser Woche haben eine Messung ihres eigenen Moduls gefunden. `harvested` ist ein Datum und
bedeutet damit Mitternacht; der Treffer ist die 00:00-Messung dieses Tages: Ein exakter Treffer zählt
als "zu oder vor". Die 5 Ernten vor der Woche (Ernte 1 bis 5) haben gar keine frühere Messung, darum
ist `taken_at` `NaT` und `temp_c` `NaN`. Wie jeder Left Join behält auch der As-of-Join Zeilen ohne Partner.

Ohne `by` käme der Treffer von dem Modul, das in diesem Moment zuletzt geloggt hat: Alle fünf Module
schreiben jede Stunde eine Zeile, eine Ernte bekäme also oft die Messung eines anderen Moduls.

## Wie nah ist nah genug

Die Voreinstellung ist `direction="backward"` (die letzte Zeile zu oder vor der Zeit), exakte Treffer
erlaubt und keine Grenze für den Abstand. Drei Optionen ändern das, hier an den Ernten 1, 5, 6, 7 und 10:

<PythonPanel code={examples.options} />

`allow_exact_matches=False` macht "vor" streng: Ernte 6 (TYC, um 00:00 des ersten Tages) hat jetzt keine
frühere Messung mehr, und Ernte 7 bekommt 23:00 des Vortags. `direction="forward"` nimmt die erste Messung
zu oder nach der Ernte, und `tolerance=pd.Timedelta("2h")` (siehe <DocLink api="Timedelta" />) lehnt
Partner ab, die mehr als zwei Stunden entfernt sind. Die Ernten 1 und 5 würden sonst vorwärts mit der ersten
Messung der Woche verknüpft, Tage später; mit der Toleranz bekommen sie nichts. `direction="nearest"`
nimmt, was näher liegt.

<TryThis>

- Ergänze `direction="nearest"` und sieh dir Ernte 1 an: Der Treffer ist die allererste Messung von KEP,
  Tage nach der Ernte.
- Ergänze im Hauptbeispiel `tolerance=pd.Timedelta("2h")`. Die 10 Treffer in der Woche bleiben, die 5
  frühen Ernten waren schon `NaN`.
- Lass `by="module_id"` weg und vergleiche `module_id_x` (das Modul der Ernte) mit `module_id_y` (das
  Modul der Messung). Bei wie vielen der 10 Treffer unterscheiden sie sich?
- Ersetze `left.sort_values(["harvested", "harvest_id"])` durch `left.sort_values("kg")` und lies den
  Fehler.

</TryThis>

In SQL gibt es dafür kein einzelnes Schlüsselwort: Du brauchst einen `LATERAL`-Join, der die jüngste frühere
Zeile holt, oder eine Fensterfunktion über die zusammengeführten Zeilen.

**Fazit:** `pd.merge_asof(left, right, left_on=..., right_on=..., by=...)` verknüpft jede linke Zeile mit
der letzten rechten Zeile zu oder vor ihrer Zeit. Sortiere beide Seiten nach dem Zeitschlüssel, halte
Gruppen mit `by=` auseinander und rechne mit `NaN`, wo nichts Früheres existiert. `direction`,
`allow_exact_matches` und `tolerance` bestimmen, was als Treffer gilt.
