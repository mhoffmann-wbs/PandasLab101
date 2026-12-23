<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

In älteren pandas-Versionen war eine gefilterte Tabelle mal eine Kopie und mal nicht, und davon hing
ab, ob deine Änderung das Original erreichte. Dafür gab es die `SettingWithCopyWarning`. pandas 3
kennt nur noch eine einfache Regel, **Copy-on-Write** (siehe den <DocLink guide="copy_on_write" label="Leitfaden" />):
Jedes Objekt, das du aus einem anderen bekommst, sei es eine gefilterte Teilmenge, eine ausgewählte
Spalte oder das Ergebnis einer Methode, verhält sich wie eine eigene Kopie. Es zu ändern verändert
nie das Original, und das Original zu ändern verändert nie das abgeleitete Objekt.

pandas kopiert nicht im Voraus, das wäre langsam. Die beiden Objekte teilen sich den Speicher, bis
eines von ihnen beschrieben wird, und erst dann werden die Daten kopiert. Du bekommst die Sicherheit
einer Kopie und zahlst für die Kopie nur, wenn du schreibst.

Hole die ARI-Zeilen aus `readings` und überschreibe ihre Temperatur. Der `warnings`-Block zeichnet
jede Warnung auf, die pandas auslöst:

<PythonPanel code={examples.subset} />

- `ari` hat die sechs ARI-Zeilen und enthält in `temp_c` jetzt `0.0`.
- `readings` ist unverändert: Die ersten Werte sind weiter `21.8, 21.6, 21.7`, und es gibt keine Null.
- Es gab keine Warnung. In älterem pandas gab diese Zuweisung eine `SettingWithCopyWarning` aus, weil
  niemand wusste, ob `ari` eine Sicht auf `readings` war. Jetzt ist es das nie.

## Verkettete Zuweisung bewirkt nichts

Die alte Gewohnheit, zwei Zugriffe hintereinander zu schreiben und dem Ergebnis etwas zuzuweisen,
heißt verkettete Zuweisung (chained assignment). `readings[mask]["temp_c"] = 0.0` erzeugt zuerst mit
`readings[mask]` ein temporäres Objekt und schreibt dann in dieses. Mit Copy-on-Write ist das
temporäre Objekt eine Kopie, der Schreibvorgang geht also verloren. pandas bemerkt das und warnt mit
einem `ChainedAssignmentError`. Richtig ist ein einziges <DocLink api="DataFrame.loc" /> auf dem
Original, mit Zeilen und Spalte in einem Zug:

<PythonPanel code={examples.chained} />

- Die Liste der Warnungen ist `['ChainedAssignmentError']`: eine Warnung, und ihr Klassenname sagt,
  was schiefging.
- Nach der verketteten Zeile hat `readings` weiter `0` Nullen. Die Zuweisung hat nichts geändert.
- Nach `readings.loc[mask, "temp_c"] = 0.0` sind es `6` Nullen: die sechs ARI-Zeilen.

Willst du also das Original ändern, sag es in einem Schritt am Original. Willst du eine eigene
Tabelle ändern, hole sie vorher heraus, wie im vorigen Beispiel.

## Namen sind keine Kopien

Copy-on-Write betrifft Objekte, die pandas erzeugt. An der Funktionsweise von Python-Namen ändert es
nichts: `alias = readings` erzeugt keine neue Tabelle, sondern gibt derselben einen zweiten Namen.
Eine Änderung über den einen Namen ist über den anderen sichtbar. Willst du wirklich eine
unabhängige Tabelle, fordere sie mit <DocLink api="DataFrame.copy" /> an:

<PythonPanel code={examples.alias} />

- `alias is readings` ist `True`, also hat das Schreiben in `alias` `readings` verändert: `99.0` in
  Zeile 0.
- `copied` ist eine eigene Tabelle und hat weiter die ursprünglichen `21.8`.

`.copy()` ist für diesen Fall da und dafür, deine Absicht deutlich zu machen. Du brauchst es nicht,
um eine Warnung zum Schweigen zu bringen: Es gibt keine mehr, und du brauchst es nicht vor jeder
Zuweisung.

## Teilen bis zum Schreiben

Das Teilen lässt sich mit `numpy.shares_memory` beobachten. Eine einzelne Spalte aus einer Tabelle
zeigt auf dieselben Zahlen. Sobald du in sie schreibst, bekommt sie ihre eigenen:

<PythonPanel code={examples.memory} />

- Vor dem Schreiben `True`: `temps` und die Spalte in `readings` sind derselbe Speicher.
- Nach dem Schreiben `False`: Das Schreiben hat die Kopie dieser einen Spalte ausgelöst.
- `temps` hat in Zeile 0 `-1.0`, `readings` weiter `21.8`.

Deshalb kostet ein schnelles `readings[["temp_c"]]` oder `readings.reset_index(drop=True)` kaum
Speicher: Es wird nichts kopiert, bis jemand schreibt.

<TryThis>

- Ändere im ersten Beispiel `ari["temp_c"] = 0.0` zu `ari.loc[ari.index[0], "temp_c"] = 0.0`.
  Ändert sich `readings`? Erscheint eine Warnung?
- Ersetze im Alias-Beispiel `copied = readings.copy()` durch `copied = readings`. Was zeigt
  `copied.loc[0, "temp_c"]` jetzt?
- Nimm im verketteten Beispiel stattdessen `readings["temp_c"][readings["module_id"] == "ARI"] = 0.0`. Das ist auch verkettet:
  `readings` bleibt unverändert, und die Warnung ist dieselbe.

</TryThis>

**Fazit:** In pandas 3 ist ein abgeleitetes Objekt immer unabhängig, und pandas kopiert träge, nur
beim Schreiben. Ändere das Original mit einem einzigen `.loc[mask, column] = value`, nie mit zwei
Zugriffen hintereinander. Ein zweiter Name für eine Tabelle ist weiter dieselbe Tabelle: Nimm
`.copy()`, wenn du eine eigene willst.
