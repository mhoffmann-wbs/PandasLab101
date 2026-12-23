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

Die Küche will nur die fünf größten Ernten. Du könntest alles sortieren und die Spitze abschneiden:
`harvests.sort_values("kg", ascending=False).head(5)`. <DocLink api="DataFrame.nlargest" /> sagt in
einem Aufruf, was du meinst, und ist bei großen Tabellen schneller, weil es den Rest nicht ordnen
muss.

```python
harvests.nlargest(5, "kg")
```

Das erste Argument ist die Anzahl der Zeilen, das zweite die Spalte, nach der gereiht wird. Geh es
Schritt für Schritt durch:

<StepPlayer code={frames.top} start="nlargest" />

Die Zeilen kommen größte zuerst und behalten ihre Index-Labels (5, 11, 2, 9, 0). Das Gegenstück
`nsmallest` (<DocLink api="DataFrame.nsmallest" />) liefert die kleinsten Zeilen, und
`Series.nlargest` (<DocLink api="Series.nlargest" />) dasselbe für eine einzelne Spalte.

<PythonPanel code={examples.top} />

Die zweite Ausgabe bestätigt, dass `nlargest` und der lange Weg dieselbe Tabelle liefern. Die dritte
zeigt `nsmallest(3, "kg")`: die Ernten 2, 9 und 14.

Zwei Details sind wichtig:

- **`NaN` kommt zuletzt.** Eine Zeile ohne Wert in der Rangspalte kommt nach allen Zeilen mit Wert.
  Sie taucht nur am Ende auf, wenn du mehr Zeilen verlangst, als es Werte gibt.
- **Gleichstand an der Schnittkante.** Die Ernten 4 und 11 wiegen beide 8.4 kg. `nlargest(5, "kg")`
  hört vor ihnen auf, aber `nlargest(6, "kg")` schneidet mitten durch den Gleichstand. Das Argument
  `keep` entscheidet: `"first"` (Standard) nimmt die frühere Zeile, 4; `"last"` die spätere, 11;
  `"all"` behält beide, du bekommst also 7 statt 6 Zeilen.

Die Rangspalte muss numerisch sein (oder ein Datum). Eine Textspalte löst einen `TypeError` aus.

<TryThis>

- Führe `harvests.nlargest(6, "kg")` aus und ergänze dann `keep="last"` und `keep="all"`. Welche
  Ernte ist jeweils die sechste, und wie viele Zeilen bekommst du?
- Gib eine Liste von Spalten an: `harvests.nlargest(6, ["kg", "harvest_id"])`. Die zweite Spalte löst
  den Gleichstand auf, in derselben Richtung wie die erste, es gewinnt also die größere `harvest_id`.
  Welche Ernte ist jetzt die sechste? Mit `keep="all"` bekommst du 6 Zeilen: Es bleibt kein
  Gleichstand übrig.
- Probiere `harvests.nlargest(3, "grade")`. Was sagt pandas?
- Lade mit `readings = pd.read_csv("readings.csv")` die Sensormessungen und nimm `readings.nsmallest(3, "temp_c")` darauf. Zeile 26 hat keine Temperatur:
  taucht sie auf? Probiere dann `readings.nlargest(29, "temp_c")` und `readings.nlargest(30, "temp_c")`: Wo steht
  Zeile 26?

</TryThis>

<SqlCompare pair={sql.top}>

`nlargest(5, "kg")` ist `ORDER BY kg DESC LIMIT 5`. Der zweite Schlüssel, `harvest_id`,
entscheidet Gleichstände so wie `nlargest` standardmäßig (`keep="first"`): Die Zeile, die zuerst
kommt, gewinnt. Ohne ihn darf die Datenbank irgendeine der gleichauf liegenden Zeilen nehmen.

</SqlCompare>

**Fazit:** `nlargest(n, spalte)` und `nsmallest(n, spalte)` sind „sortieren, dann `head(n)`“ in einem
Aufruf. `NaN` kommt nie in die Spitze, und `keep` entscheidet, was passiert, wenn ein Gleichstand über die
Schnittkante reicht.
