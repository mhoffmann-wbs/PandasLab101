<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Die Erde will wissen, wie viele Kilogramm die letzte Lieferung gewogen hat. Die Antwort steht in
`earth_manifest.csv`, hinter allen Stolperstellen, die dieses Kapitel kennengelernt hat: seltsame
Spaltennamen, Artikelnamen mit überzähligen Leerzeichen und Großbuchstaben, eine doppelte Zeile und
Mengen als Text. Für jede kennst du eine Lösung. Als einzelne Zeilen braucht jede Lösung eine neue
Variable (`m1`, `m2`, `m3`, …), und bald weißt du nicht mehr, welche sauber ist.

Schreib die Schritte stattdessen als **eine Kette**. Jede Methode hier gibt einen neuen DataFrame
zurück und lässt den alten in Ruhe, also kannst du die nächste Methode direkt auf dem Ergebnis
aufrufen. Setz die ganze Kette in Klammern: Dann darfst du sie in Python auf einen Schritt pro Zeile
umbrechen.

<StepPlayer code={frames.chain} start="rename" />

Lies sie von oben nach unten: Spalten umbenennen, Artikelnamen aufräumen, die doppelte Hefe-Zeile
entfernen, aus `"25 kg"` die Zahl 25 machen und weglassen, was nicht in kg ist. Die beiden
`assign`-Aufrufe nehmen ein **Lambda**: `lambda d: d["item"]…` bekommt den Frame **so, wie er an
dieser Stelle der Kette ist**. Das brauchst du, weil es die Spalte `item` erst nach `rename` gibt; die
ursprüngliche Tabelle hat keine solche Spalte.

<PythonPanel code={examples.chain} />

Drei der sieben Zeilen bleiben übrig, und sie wiegen 31.5 kg. Schau aber, was herausgefallen ist:
Die Saatgutpackung hat `80g`, in Gramm, ohne Leerzeichen. `str.replace(" kg", "")` lässt sie
unberührt, also macht `to_numeric` daraus `NaN` und `dropna` entfernt sie. Eine Kette ist kurz, tut
aber genau, was sie sagt: Zähl die Zeilen, bevor du der Summe traust.

<TryThis>

- Kommentier die `dropna`-Zeile aus (setz `#` davor). Jetzt bleiben 6 Zeilen, und du siehst das
  `NaN` der Saatgutpackung, der Handschuhe und der Teststreifen.
- Ersetz das erste Lambda durch die ursprüngliche Tabelle: `.assign(item=manifest["item"].str.strip().str.lower())`.
  Du bekommst einen `KeyError`: `manifest` ist die Tabelle vor `rename`, und ihre Spalte heißt
  noch `Item`. Das Lambda sieht immer den Frame seines eigenen Schritts.
- Schieb `.drop_duplicates(subset=["item", "qty"])` vor das `assign`, das die Namen kleinschreibt.
  Jetzt überleben beide Hefe-Zeilen, weil `yeast` und `Yeast` noch verschieden sind, und die Summe
  wird 32.0 kg.

</TryThis>

## Eigene Schritte mit pipe

Nicht jeder Schritt ist eine pandas-Methode. Für einen eigenen Schritt schreibst du eine Funktion,
die einen DataFrame nimmt und einen zurückgibt, und rufst sie in der Kette
mit <DocLink api="DataFrame.pipe" /> auf: `df.pipe(f)` ist dasselbe wie `f(df)`, und
`df.pipe(f, "qty")` ist `f(df, "qty")`. Die Kette liest sich weiter von oben nach unten statt von
innen nach außen.

<PythonPanel code={examples.pipe} />

Die beiden Funktionen sagen, wofür die Schritte da sind, `tidy_items` und `in_kg`, und du kannst sie
für das nächste Manifest wiederverwenden. Das Ergebnis sind dieselben 31.5 kg, und die letzte Zeile
druckt `True`: Die `pipe`-Kette ist gleich dem verschachtelten Aufruf
`in_kg(tidy_items(manifest), "qty")`, den du rückwärts lesen musst.

**Fazit:** Eine Kette von Methoden in Klammern liest sich wie ein Rezept und braucht keine
Zwischenvariablen. Darin nimmst du ein Lambda, um den Frame so zu meinen, wie er an diesem Schritt
ist, und `pipe`, um eigene Funktionen in die Kette zu setzen.
