<script>
	import Lesson from './Lesson.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Alle 10 Minuten schickt jedes Anbaumodul des Selene-Gewächshauses eine Zeile ins Sensorprotokoll:
Temperatur, Luftfeuchte und CO₂. Das Protokoll ist eine CSV-Datei, reiner Text mit einer Zeile pro
Messung und Kommas zwischen den Werten. Für pandas ist das alles zunächst nur Text.

<Lesson />

Die Funktion <DocLink api="read_csv" /> liest diesen Text und macht daraus einen **DataFrame**, eine
Tabelle mit benannten Spalten. Beim Lesen sieht es sich die Werte jeder Spalte an und wählt einen **dtype**, einen
Typ, der zu allen Werten dieser Spalte passt.

Geh den Schritt an der Tabelle durch. Die Spaltenköpfe zeigen den dtype, den `read_csv` gewählt hat,
und die Lücke in `co2_ppm` ist der Grund für den Gleitkomma-Typ:

<StepPlayer code={frames.readings} />

Jetzt in echtem pandas, mit einem Blick auf die ersten Zeilen und die Typen:

<PythonPanel code={examples.first} />

Sieh dir die Ausgabe an. <DocLink api="DataFrame.head" /> zeigt die ersten fünf Zeilen, und das
Attribut <DocLink api="DataFrame.dtypes" label="dtypes" /> zeigt den Typ, den pandas für jede Spalte
gewählt hat:

- `reading_id` enthält nur ganze Zahlen: `int64`.
- `module_id` und `taken_at` sind Text: `str`. Die Zeitstempel sind also **noch keine** Datumswerte.
  pandas liest Datumsangaben nur, wenn du darum bittest (Kapitel 9).
- `co2_ppm` enthält ganze Zahlen, trotzdem hat pandas `float64` daraus gemacht, und `head()` zeigt
  `832.0`. Einer Messung fehlt der CO₂-Wert, und der fehlende Wert `NaN` ist eine Gleitkommazahl. Eine
  Spalte mit einer Lücke kann nicht `int64` bleiben.

Das Attribut <DocLink api="DataFrame.shape" label="shape" /> sagt, wie groß die Tabelle ist:
30 Zeilen, 6 Spalten.

<TryThis>

- Ergänze `print(readings.tail())`, um die letzten fünf Zeilen zu sehen. Zu welchem Modul gehören sie?
- Gib `readings["co2_ppm"]` allein aus. In welcher Zeile ist die Lücke (sie zeigt `NaN`)?
- Lies die Datei mit `pd.read_csv("readings.csv", parse_dates=["taken_at"])`. Welchen dtype bekommt
  `taken_at` jetzt?
- Lies die Datei mit `dtype={"co2_ppm": "Int64"}`. Die Spalte behält ganze Zahlen, die Lücke wird als
  `<NA>` ausgegeben und aus `832.0` wird `832`. Das nächste Modul erklärt die Optionen von `read_csv`.

</TryThis>

## Eine andere Datei, andere Überraschungen

`read_csv` funktioniert bei jeder Datei gleich. Anders ist, was die Werte daraus machen. Probiere die
Tabelle `shipments`, Lieferungen von der Erde, acht Zeilen:

<PythonPanel code={examples.shipments} />

In den `dtypes` fallen drei Dinge auf:

- `perishable` ist `bool`. Die Datei enthält die Wörter `True` und `False`, und `read_csv` erkennt sie.
  Du kannst also mit der Spalte zählen: <DocLink api="Series.sum" /> addiert die `True`-Werte und liefert 2.
- `quantity` ist `float64`, obwohl die meisten Mengen ganze Zahlen sind. Die Datei schreibt jede Menge mit
  Dezimalpunkt (`40.0`, `3.5`), und eine Zahl mit Punkt wird als float gelesen, auch `40.0`.
- `eta` und `arrived` sind `str`, wieder keine Datumswerte. Drei Lieferungen sind noch nicht angekommen:
  ihr Feld `arrived` ist leer und wird als `NaN` gelesen. <DocLink api="Series.isna" /> markiert die Lücken,
  und die Summe dieser Maske zählt sie: 3.

Auch hier lohnt der Blick auf die Größe: `shipments.shape` ist `(8, 7)`. Acht Zeilen und sieben Spalten
lassen sich schnell mit dem vergleichen, was du von der Datei erwartest.

**Fazit:** `pd.read_csv` rät für jede Spalte einen dtype. Prüfe `dtypes` direkt nach dem Einlesen:
Zahlen, die zu Gleitkommazahlen wurden, und Datumswerte, die Text geblieben sind, sind die häufigsten
Überraschungen.
