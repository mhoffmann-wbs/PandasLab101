<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Wenn `pd.read_csv` die Datei `readings.csv` liest, kommt die Spalte `taken_at` als **Text** an
(dtype `str`). Sie sieht nach Zeit aus und sortiert sogar richtig, weil ISO-Text die größte Einheit
zuerst nennt. Es sind aber nur Zeichen: Du kannst nicht nach der Stunde fragen und auch nicht zwei
davon subtrahieren, um eine Dauer zu bekommen.

Die Funktion <DocLink api="to_datetime" /> wandelt den Text in echte Zeitstempel um, dtype `datetime64[us]`.

```python
readings.assign(taken_at=pd.to_datetime(readings["taken_at"]))
```

Geh es Schritt für Schritt durch: die Textspalte, die umgewandelte Spalte, und dann die Tabelle mit
der ersetzten Spalte.

<StepPlayer code={frames.parse} start="compute" />

Die Werte sehen fast gleich aus, aber der dtype hat sich geändert, und das schaltet die `.dt`-Familie
frei, etwa <DocLink api="Series.dt.minute" />: Der `.dt`-Accessor liest Teile jedes Zeitstempels.

<StepPlayer code={frames.minute} />

Das fällt auf:

- `.dt.minute` ist 0, 10, 20, 30, 40 oder 50: Die Sensoren messen alle 10 Minuten. `.dt.hour` ist
  in jeder Zeile 6, und <DocLink api="Series.dt.day_name" /> liefert `Thursday`: Der 14.03.2041 war
  ein Donnerstag.
- Auf der Textspalte schlägt derselbe Aufruf fehl. `readings["taken_at"].dt.hour` wirft einen
  `AttributeError`: Den `.dt`-Accessor gibt es nur für Datumswerte.
- Du kannst auch beim Einlesen umwandeln: `pd.read_csv("readings.csv", parse_dates=["taken_at"])`
  liefert dieselbe `datetime64[us]`-Spalte in einem Schritt.
- Ein Vergleich mit Datumstext gilt der Zeit, nicht den Zeichen: pandas liest den Text als
  Zeitstempel.

<StepPlayer code={frames.late} />

Jetzt in echtem pandas, mit einer Dauer. Die Differenz zweier Datumswerte ist ein `timedelta64[us]`:
hier das Alter jeder Pflanzung am 14.03.2041, aus `sown` und einem
Zeitstempel, den <DocLink api="Timestamp" /> erzeugt.

<PythonPanel code={examples.parse} />

<PythonPanel code={examples.durations} />

Ein einfaches `>` auf der Textspalte würde 20 Zeilen zählen, denn `"2041-03-14 06:20:00"` ist länger
als `"2041-03-14 06:20"` und gilt daher als größer. Bei Datumswerten sind die Zeilen von 06:20 nicht
später als 06:20: 15 der 30 Messungen sind es. Die älteste Pflanzung, Nummer 5, wurde am 2040-11-28
gesät und ist 106 Tage alt; <DocLink api="Timedelta" /> ist der Typ der Differenz.

Datumswerte in gemischten Formaten lassen sich nicht so glatt umwandeln: `to_datetime` bricht beim
ersten Wert ab, den es nicht lesen kann. Wie du damit umgehst, steht im Modul zum Umwandeln von Text
in Zahlen und Datumswerte im Kapitel Cleaning.

<TryThis>

- Gib `readings["taken_at"].dt.hour` vor der `to_datetime`-Zeile aus und lies die Fehlermeldung.
- Gib nach dem Umwandeln `readings["taken_at"].max() - readings["taken_at"].min()` aus: Das
  Messfenster ist 50 Minuten lang.
- Nimm `.dt.dayofweek` statt `.dt.day_name()`: Donnerstag ist 3 (Montag ist 0).
- Ändere die Grenze auf `"2041-03-14 06:45"` und zähle die späteren Zeilen neu.

</TryThis>

**Fazit:** `pd.to_datetime(series)` (oder `parse_dates=[...]` in `read_csv`) macht aus Text
`datetime64[us]`. Danach liest `.dt` die Teile, Vergleiche mit Datumstext vergleichen Zeit, und eine
Differenz ergibt ein `timedelta64[us]`.
