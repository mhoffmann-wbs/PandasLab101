<script>
	import Lesson from './Lesson.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Alle 10 Minuten schickt jedes Anbaumodul des Selene-Gewächshauses eine Zeile ins Sensorprotokoll:
Temperatur, Luftfeuchte und CO₂. Das Protokoll ist eine CSV-Datei, reiner Text mit einer Zeile pro
Messung und Kommas zwischen den Werten. Für pandas ist das alles zunächst nur Text.

<Lesson />

Die Funktion <DocLink api="read_csv" /> liest diesen Text und macht daraus einen **DataFrame**, eine
Tabelle mit benannten Spalten. Beim Lesen sieht es sich die Werte jeder Spalte an und wählt einen **dtype**, einen
Typ, der zu allen Werten dieser Spalte passt.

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

**Fazit:** `pd.read_csv` rät für jede Spalte einen dtype. Prüfe `dtypes` direkt nach dem Einlesen:
Zahlen, die zu Gleitkommazahlen wurden, und Datumswerte, die Text geblieben sind, sind die häufigsten
Überraschungen.
