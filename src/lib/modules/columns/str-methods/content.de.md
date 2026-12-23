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

Die Crew schreibt zu jedem Ereignis einen kurzen Logeintrag. Du willst nur die Einträge über
Aristarchus (`ARI`). Ein einfaches `==` trifft nur einen ganzen Wert, du suchst aber ein Stück Text
darin.

Python-Strings haben dafür Methoden: `"ARI heater spiked".lower()`, `.startswith(…)`. Eine Series ist
aber kein String, `entry.lower()` gibt es also nicht. Der Accessor <DocLink api="Series.str" /> ist
die Brücke: `entry.str.lower()` ruft die Stringmethode für **jeden Wert** auf und liefert eine
Series. `.str.contains("ARI")` fragt jeden Eintrag, ob er den Text enthält, und liefert damit eine
boolesche Maske, und eine Maske filtert Zeilen.

<StepPlayer code={frames.contains} start="compute" />

Zwei Einträge erwähnen `ARI`: den Heizungsausschlag um 06:52 und den Reset um 07:05. Das Log kommt aus
`crew_log.csv`, eine Zeile pro Eintrag.

Viele `.str`-Methoden heißen wie in Python: <DocLink api="Series.str.lower" />, <DocLink api="Series.str.len" />,
`strip`, `startswith`, `replace`. Auch Slicing geht:
`.str[:3]` behält von jedem Eintrag die ersten drei Zeichen.

<StepPlayer code={frames.slice} start="compute" />

Die ersten fünf Einträge beginnen mit einem Modulcode, der letzte aber mit `Harvested`, also ergibt
`.str[:3]` dort `Har`. Ein Slice nimmt Zeichen nach Position, egal ob sie ein Code sind oder nicht.

<PythonPanel code={examples.contains} />

Die zweite Tabelle zeigt Slice und Länge jedes Eintrags (37, 39, 27, 34, 34, 33). Der
letzte Block zeigt zweierlei an den Sorten: `.str.lower()` liefert `lunar red`, `butterhead`,
`regolith gold`, und die Prüfung auf `"("` findet nur die letzte, "Micro Tom (dwarf)".

Diese Prüfung braucht `regex=False`. <DocLink api="Series.str.contains" /> liest sein Muster
standardmäßig als **regulären Ausdruck**, und in einem regulären Ausdruck öffnet `(` eine Gruppe.
Ohne `regex=False` löst `crops["variety"].str.contains("(")` einen Fehler aus, weil die Gruppe nie
geschlossen wird. Gib `regex=False` an, wenn du nach normalem Text mit Sonderzeichen wie `(`, `.`
oder `+` suchst.

Fehlende Werte sind kein Problem: `.str`-Methoden lassen `NaN` stehen, wo kein Text ist. Bei
`contains` und `startswith` ist das Ergebnis für einen fehlenden Wert `False`, die Maske filtert also
weiter. `len` eines fehlenden Werts ist `NaN`.

## Zahlen aus Text holen

Die Einträge enthalten auch Zahlen. <DocLink api="Series.str.extract" /> liefert den Teil jedes Eintrags,
auf den ein regulärer Ausdruck passt, und der Teil in Klammern (eine **Gruppe**) ist das, was du
zurückbekommst. `r"(\d+\.\d) C"` sucht Ziffern, einen Punkt, eine Ziffer, ein Leerzeichen und ein `C`
und liefert die Zahl ohne die Einheit. `expand=False` gibt eine Series statt einer Tabelle mit einer
Spalte zurück.

<PythonPanel code={examples.extract} />

Die Einträge 0, 3 und 4 enthalten eine Temperatur: 21.8, 31.8 und 26.5. Die anderen drei haben keinen
Treffer und ergeben `NaN`. Auch der Ernte-Eintrag hat eine Zahl, 5.8, aber darauf folgt `kg` und nicht
`C`.

Die extrahierten Werte sind noch Text (`str`). <DocLink api="to_numeric" /> macht daraus `float64`, und
erst dann kannst du sie vergleichen: `temp > 30` findet den ARI-Ausreißer, eingetragen von Wanjiru
Kamau.

<TryThis>

- Suche nach `"ari"` in Kleinbuchstaben. Es gibt keinen Treffer, denn `contains` unterscheidet
  Groß- und Kleinschreibung. Mit `case=False` findest du `ARI`.
- Ersetze den Code durch einen Namen: `crew_log["entry"].str.replace("ARI", "Aristarchus")`.
- Hol den Vornamen jeder Autorin und jedes Autors mit
  `crew_log["author"].str.split(" ").str[0]`. <DocLink api="Series.str.split" /> liefert pro Wert eine Liste, und `.str[0]` nimmt deren ersten
  Eintrag.
- Filtere mit einer Maske die Einträge, die `kg` erwähnen: Welcher ist es?

</TryThis>

<SqlCompare pair={sql.variety}>

Viele `.str`-Methoden haben eine SQL-Funktion mit derselben Idee: `str.lower()` ist `LOWER()`,
`str.len()` ist `LENGTH()`, `str.replace()` ist `REPLACE()`. Namen und Details unterscheiden sich
aber zwischen den Datenbanken.

</SqlCompare>

<SqlCompare pair={sql.contains}>

Für `str.contains` hat SQL `LIKE`, mit `%` für „beliebiger Text“. Bei Groß- und Kleinschreibung
gehen die Dialekte auseinander. `str.contains("tom")` achtet genau auf die Schreibung und findet
hier nichts; `case=False` findet die `Micro Tom (dwarf)`. In PostgreSQL achtet auch `LIKE` genau auf
die Schreibung, `ILIKE` ignoriert sie. In SQLite und MySQL ignoriert schon das einfache `LIKE` die
Schreibung. Reguläre Ausdrücke kennt `LIKE` nicht: `contains("ARI|KEP")` braucht zwei
`LIKE`-Bedingungen, verbunden mit `OR`.

</SqlCompare>

**Fazit:** `.str` führt eine Stringmethode für jeden Wert einer Spalte aus. `contains` liefert eine
boolesche Maske, `NaN` bleibt fehlend, und das Muster von `contains` ist ein regulärer Ausdruck,
solange du nicht `regex=False` angibst. Siehe auch den Guide <DocLink guide="text" />.
