<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Selenes Logger schreiben Mondbasiszeit, und die Mondbasiszeit ist UTC. In der CSV steht das aber
nicht: Ein `taken_at` von `2041-03-08 00:00:00` sind nur Ziffern, und pandas liest es als
**naiven** Timestamp, Dtype `datetime64[us]`, ohne Zone. Das ist in Ordnung, bis das Betriebsteam auf
der Erde die Woche auf seiner eigenen Uhr sehen will. Dann sagst du zuerst, was die Zahlen bedeuten,
und konvertierst erst danach.

- Die Methode <DocLink api="Series.dt.tz_localize" /> hängt einer naiven Zeit eine Zone an, ohne die Ziffern zu
  ändern: „das ist UTC“. Der Dtype wird `datetime64[us, UTC]`.
- Die Methode <DocLink api="Series.dt.tz_convert" /> behält den Zeitpunkt und ändert die Uhr, auf der er gezeigt
  wird: von UTC nach `"America/Chicago"` oder `"Europe/Berlin"`. Das geht nur bei Zeiten, die schon
  eine Zone haben.

Nimm IANA-Zonennamen wie `America/Chicago`, keine Kürzel wie `CST`. Bei einer Spalte gehst du über
`.dt`; bei einem `DatetimeIndex` gibt es dieselben beiden Methoden ohne `.dt`
(<DocLink api="DatetimeIndex.tz_localize" /> und <DocLink api="DatetimeIndex.tz_convert" />).

<PythonPanel code={examples.localize} />

Die erste Messung, `2041-03-08 00:00` UTC, ist in Chicago `2041-03-07 18:00` (Versatz `-06:00`) und
in Berlin `01:00` (`+01:00`). Derselbe Zeitpunkt, drei Uhren. Nichts kam hinzu und nichts ging
verloren: 837 Messungen vorher, 837 nachher.

## Eine lokale Stunde gibt es nicht

Die Woche überschreitet die US-Umstellung auf Sommerzeit: Am zweiten Sonntag im März, dem
10.03.2041, springen die Uhren in Chicago von 02:00 auf 03:00. Um 08:00 UTC wechselt der Versatz von
`-06:00` zu `-05:00`. Berlin stellt erst Ende März um. Schau dir die Stunden rundherum an, einmal pro
Zeitstempel (<DocLink api="Series.drop_duplicates" />, denn jede Stunde hat fünf Modulzeilen):

<PythonPanel code={examples.dst} />

Chicago springt von `01:00-06:00` direkt zu `03:00-05:00`: Die Stunde 02:00 gibt es an diesem Tag
nicht, also trägt sie keine Messung, und der lokale Tag 2041-03-10 hat nur 23 Stunden. Berlin bleibt
währenddessen bei `+01:00`. Der Abstand der beiden Städte ist die Differenz ihrer Wanduhren (die
Zone mit `tz_localize(None)` entfernen, um sie zu subtrahieren): 7 Stunden in den ersten 56 Stunden
der Woche, 6 Stunden in den restlichen 112.

Darum rechnest du in UTC und konvertierst nur für die Anzeige. Ein Tagesmittel pro Chicagoer Tag
enthält einen 23-Stunden-Tag, und der erste und der letzte lokale Tag der Woche sind unvollständig
(6 und 19 Stunden).

Der Abstand bleibt nicht bei 6 Stunden. Berlin stellt am letzten Sonntag im März um. Frag pandas nach
12:00 UTC an jedem Tag vom 08.03. bis 02.04. (<DocLink api="date_range" /> mit `tz="UTC"`) und
behalte die Tage, an denen sich der Abstand gegenüber dem Vortag ändert
(<DocLink api="Series.shift" />):

<PythonPanel code={examples.gap} />

Der Abstand beträgt 7 Stunden, ab 2041-03-10 dann 6 Stunden und ab 2041-03-31 wieder 7 Stunden. Drei
Wochen lang liegen die beiden Städte auf der Erde eine Stunde näher beieinander als sonst.

## Naiv und zonenbewusst lassen sich nicht mischen

pandas rät nicht. Eine naive Spalte zu konvertieren löst einen `TypeError` aus, und ebenso der
Vergleich zonenbewusster Zeiten mit einem naiven `Timestamp`:

<PythonPanel code={examples.errors} />

Beim Vergleich gibst du der Grenze dieselbe Zone, `pd.Timestamp("2041-03-10 12:00", tz="UTC")`. Dann
liegen 532 der 837 Messungen nach diesem Zeitpunkt.

<TryThis>

- Konvertiere nach `"Europe/Berlin"` und gib `.dt.hour` der ersten Messung aus. Es ist 1, nicht 0.
- Lokalisiere stattdessen mit `"America/Chicago"` statt `"UTC"`. pandas löst einen `ValueError` aus:
  2041-03-10 02:00 ist dort eine nicht existierende Zeit. Lokalisieren heißt zu behaupten, „diese
  Ziffern sind Chicagoer Wanduhrzeit“, und die Ziffern der Woche enthalten die Stunde, die Chicago
  überspringt. UTC hat, wie jede Zone ohne Sommerzeit, keine Lücken.
- Zähle die Chicagoer Stunden vom 2041-03-10 und vom 2041-03-09. Welcher Tag hat 23?
- Konvertiere nach `"Asia/Kolkata"` (Versatz 5.5 Stunden, keine Sommerzeit) und prüfe, dass er sich
  in der Woche nie ändert.

</TryThis>

**Takeaway:** Ein Timestamp ohne Zone sind nur Ziffern. `tz_localize("UTC")` sagt, was sie bedeuten;
`tz_convert("America/Chicago")` zeigt denselben Zeitpunkt auf einer anderen Uhr. Die Sommerzeit
ändert den Versatz mitten in der Woche und nimmt eine lokale Stunde weg, und die Umstellungstage
unterscheiden sich je Region. Halte die Daten daher in UTC und konvertiere nur zur Anzeige.
