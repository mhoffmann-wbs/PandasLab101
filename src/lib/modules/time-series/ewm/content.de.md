<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

`rolling(5)` gibt den letzten fünf Zeilen dasselbe Gewicht und lässt alles Ältere auf einen Schlag
fallen. Ein **exponentiell gewichteter** Mittelwert hat keine harte Kante: Jede bisherige Zeile
zählt, die jüngste am meisten, und jeder Schritt zurück in der Zeit wiegt um denselben Faktor
weniger. <DocLink api="Series.ewm" /> legt diese Gewichte fest,
und <DocLink api="api.typing.ExponentialMovingWindow.mean" /> berechnet den Mittelwert.

```python
readings.query("module_id == 'TYC'")["temp_c"].ewm(span=3).mean()
```

`span=3` legt den Faktor fest: alpha = 2 / (span + 1) = 0.5, eine Zeile weiter zurück halbiert sich
also das Gewicht. Geh es Schritt für Schritt durch und wähl mit den Pfeilen unter der Tabelle eine
Zeile: Die Spalte Gewicht zeigt, wie stark jede Zeile im Mittelwert dieser Zeile zählt.

<StepPlayer code={frames.tyc} start="window" />

Zwei Dinge fallen auf:

- In Zeile 3 sind die Gewichte 0.533, 0.267, 0.133 und 0.067: Jedes ist halb so groß wie das darunter,
  und zusammen ergeben sie 1. Standardmäßig (`adjust=True`) teilt pandas durch die Summe der Gewichte,
  die die Zeilen wirklich haben, deshalb werden die ersten Zeilen nicht Richtung null gezogen.
- Keine Zeile ist `NaN`. `min_periods` ist standardmäßig 0, also bekommt schon Zeile 0 einen Wert:
  ihren eigenen, 21.8.

<PythonPanel code={examples.tyc} />

`rolling(3, min_periods=1)` und `ewm(span=3)` stimmen in Zeile 0 überein und bleiben nah beieinander.
In Zeile 3, wo die Temperatur auf 22.2 springt, folgt der gewichtete Mittelwert (21.96) schneller
als der gleitende (21.83), weil die jüngste Zeile allein mehr als die Hälfte wiegt.

## Ein Ausreißer im Fenster

Am 12. März um 03:00 sprang die Heizung in Aristarchus in der stündlichen Woche auf 33.1 °C. Sieh
dir an, was jeder Mittelwert in den Stunden danach daraus macht:

<PythonPanel code={examples.spike} />

- `rolling(5)` hält den Ausreißer genau fünf Zeilen lang: Von 03:00 bis 07:00 bleibt der Mittelwert
  bei 26.9 oder darüber. Um 08:00 fällt er um 1.28 °C auf 26.18, obwohl die Messung um 08:00 (26.7)
  unauffällig ist: Der Ausreißer ist gerade aus dem Fenster gefallen. Ein gleitendes Fenster springt
  zweimal, wenn ein Wert hineinkommt und wenn er es verlässt.
- `ewm(span=5)` reagiert um 03:00 stärker (28.07) und lässt den Ausreißer dann abklingen: 27.15 um
  04:00, 26.6 um 05:00. Er fällt nie auf einen Schlag heraus, also gibt es keinen zweiten Sprung.

Die Schritte zeigen die Gewichte dahinter. Hier steht der `loc`-Ausschnitt vor `ewm`, der Mittelwert
beginnt also um Mitternacht, und seine Werte weichen von denen im Panel ab, das die ganze Woche
hinter sich hat. Wähl die Zeile 03:00: Der Ausreißer wiegt in seinem eigenen Mittelwert 0.415. Um
09:00, sechs Stunden später, wiegt er noch 0.030.

<StepPlayer code={frames.spike} start="window" />

## span, alpha, com, halflife

Der Zerfall ist eine einzige Zahl, und du gibst sie auf genau eine von vier Arten an:

- `alpha=0.5`: der Faktor selbst. Jeder Schritt zurück multipliziert das Gewicht mit 1 − alpha.
- `span=3`: alpha = 2 / (span + 1). Die Zahl liest sich wie die Größe eines Fensters.
- `com=1`: der Schwerpunkt (center of mass), alpha = 1 / (1 + com).
- `halflife=1`: die Zahl der Zeilen, nach der sich ein Gewicht halbiert hat.

Alle vier Beispiele ergeben alpha = 0.5 und auf der Tycho-Reihe dieselben Mittelwerte. Gibst du
zwei davon an, wirft pandas einen `ValueError`.

## adjust=False: die rekursive Form

Viele Lehrbücher definieren den exponentiellen gleitenden Mittelwert Schritt für Schritt: Der neue
Mittelwert ist alpha × der neue Wert + (1 − alpha) × der vorige Mittelwert. Das ist `adjust=False`:

<PythonPanel code={examples.adjust} />

In Zeile 1 ergibt die rekursive Form 0.5 × 21.6 + 0.5 × 21.8 = 21.7. Der Standard ergibt 21.67: Er
gewichtet Zeile 1 mit 0.667 und Zeile 0 mit 0.333. Mit `adjust=False` steht Zeile 0 für alles, was
davor lag, und behält ihr größeres Gewicht. Die beiden Formen nähern sich mit jeder Zeile an: In
Zeile 5 unterscheiden sie sich um weniger als 0.01.

## Zeilen oder Zeit

Wie `rolling(3)` zählt `ewm` Zeilen. Der Logger in Kepler war am 11. März von 13:00 bis 15:00
offline, die Messung um 16:00 folgt also direkt auf die um 12:00. Mit `times=` und einer `halflife`
als Dauer wie `"2h"` zerfallen die Gewichte stattdessen mit der vergangenen Zeit:

<PythonPanel code={examples.times} />

Um 16:00 behandelt der zeilenbasierte Mittelwert 12:00 als eine Zeile zurück und ergibt 19.85. Der
zeitbasierte weiß, dass 12:00 vier Stunden zurückliegt, zwei Halbwertszeiten, deshalb zählen die
älteren Messungen dort weniger, und der Mittelwert, 19.75, liegt näher an der neuen Messung von 19.6.
Mit `times=` muss `halflife` eine Dauer sein; eine einfache Zahl wirft einen `ValueError`.

<TryThis>

- Glätte die Aristarchus-Reihe mit `ewm(span=10)` und mit `ewm(span=2)`. Wie hoch geht der Mittelwert
  um 03:00? (27.14 und 30.55: Ein kleinerer span reagiert stärker.)
- Prüf, dass `alpha=0.5`, `com=1` und `halflife=1` auf der Tycho-Reihe dieselben Mittelwerte ergeben
  wie `span=3`, z. B. mit `(tyc.ewm(span=3).mean() == tyc.ewm(com=1).mean()).all()`.
- Berechne `ari.ewm(span=5).mean() - ari.rolling(5).mean()`. Um 03:00 liegt der gewichtete
  Mittelwert 1.17 höher; um 08:00, nachdem der Ausreißer das Fenster verlassen hat, 0.5 höher.

</TryThis>

**Fazit:** `ewm(…).mean()` gewichtet jede bisherige Zeile, die jüngste am meisten, mit Gewichten, die
pro Zeile um 1 − alpha schrumpfen. Es folgt Änderungen schnell, und ein Ausreißer klingt ab, statt
aus einem Fenster herauszufallen. Den Zerfall legst du mit genau einem von `span`, `alpha`, `com`
oder `halflife` fest; `adjust=False` ist die rekursive Lehrbuchform, und `times=` mit einer
`halflife` wie `"2h"` lässt die Gewichte mit der Zeit statt mit den Zeilen zerfallen.
