import type en from './en';

export default {
	'site.title': 'PandasLab101',
	'site.tagline': 'pandas zum Zuschauen und Ausprobieren',
	'site.intro':
		'Sieh Schritt für Schritt, was jeder pandas-Aufruf mit deiner Tabelle macht, und führe dann echtes pandas direkt im Browser aus. Jede Seite verlinkt die offizielle pandas-Dokumentation.',
	'nav.home': 'Start',
	'nav.menu': 'Menü',
	'nav.chapters': 'Kapitel',
	'nav.language': 'Sprache',
	'nav.prev': 'Zurück',
	'nav.next': 'Weiter',
	'nav.showModules': 'Module in {chapter}',
	'theme.toggle': 'Farbschema wechseln',
	'chapter.label': 'Kapitel {n}',
	'chapter.modules': 'Module',
	'chapter.comingSoon': 'Folgt bald',
	'chapter.count': '{n} Module',
	'chapter.countOne': '1 Modul',
	'module.tryThis': 'Probier es aus',
	'module.content': 'Interaktive Erklärung',
	'module.related': 'Verwandte Module',
	'sqlView.toggle': 'Das SQL-Gegenstück neben dem pandas-Code zeigen',
	'sqlView.heading': 'Dasselbe in SQL',
	'sqlView.show': 'Mit SQL vergleichen',
	'sqlView.hide': 'SQL ausblenden',
	'dialect.label': 'SQL-Dialekt',
	'sql.editorLabel': 'SQL-Editor',
	'sql.run': 'Ausführen',
	'sql.shortcut': 'Strg + Enter',
	'sql.running': 'Wird ausgeführt …',
	'sql.starting':
		'{engine} startet in deinem Browser. Beim ersten Mal dauert das ein paar Sekunden …',
	'sql.resetQuery': 'Abfrage zurücksetzen',
	'sql.resetDb': 'Datenbank zurücksetzen',
	'sql.fresh': 'Jeder Lauf beginnt mit den ursprünglichen Daten.',
	'sql.dbReset': 'Die Datenbank ist wieder im Ausgangszustand.',
	'sql.rows': '{n} Zeilen',
	'sql.rowsOne': '1 Zeile',
	'sql.affected': '{command}: {n} Zeilen geändert',
	'sql.affectedOne': '{command}: 1 Zeile geändert',
	'sql.done': '{command}: erledigt',
	'sql.noRows': 'Die Abfrage hat keine Zeilen geliefert.',
	'sql.error': '{engine} hat einen Fehler gemeldet',
	'sql.errorOf': '{engine} hat in Anweisung {n} einen Fehler gemeldet',
	'sql.txOpen':
		'Eine Transaktion ist noch offen. Ihre Änderungen sieht bis zum COMMIT nur diese Sitzung; ROLLBACK macht sie rückgängig.',
	'sql.txFailed':
		'Die Transaktion ist gescheitert. {engine} lehnt jede Anweisung ab, bis sie endet: mit ROLLBACK (auch ein COMMIT rollt zurück).',
	'sql.txFresh': ' Der nächste Lauf beginnt ohnehin wieder mit den ursprünglichen Daten.',
	'sql.truncated': 'Die ersten {shown} von {n} Zeilen werden angezeigt.',
	'sql.ranOn': 'Lief auf {engine} in {ms} ms',
	'sql.result': 'Ergebnis',
	'sql.resultOf': 'Ergebnis von Anweisung {n}',
	'sql.differs': 'Unterscheidet sich zwischen Dialekten',
	'sql.compare': 'Dialekte vergleichen',
	'sql.mysqlEquivalent':
		'MySQL läuft nicht im Browser. Du siehst die MySQL-Version; ausgeführt wurde das PostgreSQL-Gegenstück.',
	'sql.mysqlSame':
		'MySQL läuft nicht im Browser, deshalb lief das auf PostgreSQL. In MySQL lautet die Abfrage genauso.',
	'sql.mysqlEdited': 'MySQL läuft nicht im Browser, deshalb lief deine Abfrage auf PostgreSQL.',
	'nav.practice': 'Üben',
	'nav.missions': 'Missionen',
	'nav.sandbox': 'Sandbox',
	'nav.glossary': 'Glossar',
	'glossary.title': 'Glossar',
	'glossary.intro':
		'Die pandas-Begriffe dieser App in wenigen Sätzen, mit den Modulen, die sie erklären, und der pandas-Dokumentation.',
	'glossary.search': 'Begriffe durchsuchen',
	'glossary.index': 'Zum Buchstaben springen',
	'glossary.explained': 'Erklärt in',
	'glossary.docs': 'pandas-Dokumentation',
	'glossary.see': 'Siehe auch',
	'glossary.matches': '{n} Begriffe angezeigt',
	'glossary.matchesOne': '1 Begriff angezeigt',
	'glossary.none': 'Kein Begriff passt zu deiner Suche.',
	'home.glossary': 'Einen pandas-Begriff nachschlagen: was er bedeutet und wo er erklärt wird.',
	'notFound.title': 'Seite nicht gefunden',
	'notFound.back': 'Zurück zur Startseite',
	'home.missions':
		'Kleine Aufgaben im Selene-Gewächshaus auf dem Mond. Deine DataFrames werden mit den Zielen verglichen.',
	'home.sandbox': 'Alle Gewächshausdaten geladen und bereit: Probier aus, was du willst.',
	'missions.title': 'Missionen',
	'missions.chapterLink': 'Zuerst lernen: Kapitel {n}, {chapter}',
	'missions.goalCount': '{n} Ziele',
	'missions.progress': '{done} von {n} Zielen erreicht',
	'missions.complete': 'Geschafft',
	'missions.forChapter': 'Missionen zu diesem Kapitel',
	'missions.goals': 'Ziele',
	'missions.goalDone': 'erreicht',
	'missions.goalOpen': 'offen',
	'missions.howTo':
		'Dein Code läuft wie eine Notebook-Zelle. Die Ziele prüfen seinen letzten Ausdruck und jede Variable, die er zuweist. Jeder Code, der den richtigen DataFrame liefert, zählt.',
	'missions.editor': 'Dein Code',
	'missions.checking': 'Dein Ergebnis wird mit den Zielen verglichen …',
	'missions.reached': 'Ziel erreicht: {goal}',
	'missions.reachedMany': '{n} Ziele erreicht',
	'missions.success': 'Mission geschafft!',
	'missions.next': 'Nächste Mission: {title}',
	'missions.allDone': 'Zurück zu allen Missionen',
	'missions.hints': 'Tipps',
	'missions.hint': 'Tipp zeigen ({shown}/{n})',
	'missions.anotherHint': 'Noch ein Tipp ({shown}/{n})',
	'missions.solution': 'Lösung zeigen',
	'missions.hideSolution': 'Lösung verbergen',
	'missions.useCode': 'In den Editor',
	'missions.stepThrough': 'Deinen letzten Ausdruck Schritt für Schritt',
	'missions.hideSteps': 'Schritte ausblenden',
	'missions.stepsNote': 'Die Schritte deines letzten Ausdrucks, auf den ursprünglichen Tabellen.',
	'missions.restart': 'Mission neu starten',
	'missions.restartDone':
		'Die Mission beginnt von vorn: Ziele gelöscht, und dein nächster Lauf startet ohne Variablen.',
	'missions.feedbackError':
		'Dein Code hat einen Fehler ausgelöst, es gibt also noch nichts zu prüfen.',
	'missions.feedbackNoResult':
		'Dein Code hat kein Ergebnis, das sich prüfen lässt. Beende ihn mit einem Ausdruck (etwa `warm`) oder weise das Ergebnis einer Variablen zu.',
	'missions.feedbackScalar':
		'Ähnlichstes Ziel: „{goal}“. Es verlangt einen einzelnen Wert; dein Ergebnis ist eine Tabelle.',
	'missions.feedbackTable':
		'Ähnlichstes Ziel: „{goal}“. Es verlangt eine Tabelle; dein Ergebnis ist ein einzelner Wert.',
	'missions.feedbackColumns':
		'Ähnlichstes Ziel: „{goal}“. Es braucht {expected} Spalten (ein benannter Index zählt mit); dein Ergebnis hat {actual}.',
	'missions.feedbackNames': 'Ähnlichstes Ziel: „{goal}“. Es braucht die Spalten {names}.',
	'missions.feedbackRowCount':
		'Ähnlichstes Ziel: „{goal}“. Es braucht {expected} Zeilen; dein Ergebnis hat {actual}.',
	'missions.feedbackOrder':
		'Ähnlichstes Ziel: „{goal}“. Die Zeilen stimmen, aber nicht in der Reihenfolge, die das Ziel verlangt.',
	'missions.feedbackDtypes':
		'Ähnlichstes Ziel: „{goal}“. Die Spalte {column} sollte {expected} sein; deine ist {actual}.',
	'missions.feedbackRows':
		'Ähnlichstes Ziel: „{goal}“. Die Form passt, aber einige Werte weichen ab. Prüf deine Bedingungen.',
	'missions.feedbackNone': 'Dieses Ergebnis passt zu keinem offenen Ziel.',
	'capstone.title': 'Abschlussprojekt: der erste Erntebericht',
	'capstone.intro':
		'Eine Geschichte quer durch die Kapitel: Die Missionskontrolle will einen Bericht über die erste Saison, und du baust ihn in fünf Schritten, von den Rohtabellen bis zum CSV für die Funkverbindung. Jeder Schritt beginnt mit der Arbeit der Schritte davor, du kannst also überall einsteigen.',
	'capstone.step': 'Schritt {n} von {total}',
	'capstone.stepLabel': 'Schritt {n}',
	'missions.intro':
		'Kleine Aufgaben im Selene-Gewächshaus. Jede Mission sagt dir, was die Crew braucht; den pandas-Code schreibst du. Jeder Code, der den richtigen DataFrame liefert, zählt.',
	'sandbox.intro':
		'Alle Selene-Tabellen als CSV-Dateien, pandas ist startklar. Probier alles aus: Jeder Lauf beginnt mit den Originaldateien, und deine Variablen bleiben zwischen den Läufen erhalten, wie in einem Notebook.',
	'sandbox.editor': 'Dein Code',
	'sandbox.clearVariables': 'Variablen löschen',
	'sandbox.variablesCleared': 'Dein nächster Lauf startet ohne Variablen.',
	'sandbox.load': '{file} in den Editor laden',
	'sandbox.history': 'Verlauf',
	'sandbox.historyEmpty': 'Code, den du ausführst, erscheint hier.',
	'sandbox.clearHistory': 'Verlauf löschen',
	'sandbox.failed': 'Fehler',
	'sandbox.data': 'Die Daten',
	'sandbox.diagram': 'Tabellen des Selene-Gewächshauses und wie sie verknüpft sind',
	'sandbox.schemaHint':
		'Wähl eine Tabelle oder Datei, um zu sehen, was sie enthält, und ihre ersten Zeilen.',
	'sandbox.rawFiles': 'Rohdateien (so, wie sie ankommen, zum Bereinigen)',
	'sandbox.otherFiles': 'Andere Formate (JSON, Excel)',
	'sandbox.shape': '{rows} Zeilen × {cols} Spalten',
	'sandbox.head': 'Die ersten Zeilen von {file}',
	'frame.index': 'Index',
	'frame.verdict': 'Maske',
	'frame.read': 'gelesen',
	'frame.new': 'neu',
	'frame.sortAsc': 'Sortierschlüssel ↑',
	'frame.sortDesc': 'Sortierschlüssel ↓',
	'frame.empty': 'Keine Zeilen',
	'frame.dropped': 'nicht weitergegeben',
	'step.steps': 'Schritte',
	'step.result': 'Ergebnis',
	'step.prev': 'Vorheriger Schritt',
	'step.next': 'Nächster Schritt',
	'step.play': 'Abspielen',
	'step.pause': 'Pause',
	'step.edit': 'Bearbeiten',
	'step.done': 'Fertig',
	'step.reset': 'Zurücksetzen',
	'step.editorLabel': 'pandas-Ausdruck',
	'step.syntaxError': 'Python-Syntaxfehler',
	'step.unsupported':
		'Das lässt sich noch nicht Schritt für Schritt zeigen; im Python-Panel läuft es trotzdem.',
	'step.runtimeError': 'pandas meldet {type}',
	'step.explainSource':
		'{table}, wie pd.read_csv die Datei liest: {n} Zeilen und {c} Spalten. Der Index links beschriftet die Zeilen von 0 bis {last}.',
	'step.explainColumn':
		'Wählt die Spalte {name}: eine Series mit demselben Index, jeder Wert behält also sein Zeilenlabel.',
	'step.explainColumns':
		'Wählt {k} Spalten in der Reihenfolge deiner Liste: ein DataFrame mit demselben Index.',
	'step.explainCompare':
		'Vergleicht Zeile für Zeile und liefert eine Series aus True/False mit demselben Index: eine Maske. {t}-mal True, {f}-mal False.',
	'step.explainCompareNaN':
		'Ein fehlender Wert (NaN) ist nie gleich, größer oder kleiner: Diese Zeilen ergeben False (mit != True).',
	'step.explainArith': 'Rechnet Zeile für Zeile; ein fehlender Wert (NaN) ergibt NaN.',
	'step.explainAnd': '& ist True, wo beide Masken True sind: {t} Zeilen.',
	'step.explainOr': '| ist True, wo mindestens eine Maske True ist: {t} Zeilen.',
	'step.explainXor': '^ ist True, wo genau eine Maske True ist: {t} Zeilen.',
	'step.explainNot': '~ macht aus jedem True ein False und umgekehrt: jetzt {t}-mal True.',
	'step.explainNeg': 'Kehrt das Vorzeichen jedes Werts um.',
	'step.explainIsna': 'True, wo der Wert fehlt (NaN): {t} Zeilen.',
	'step.explainNotna': 'True, wo ein Wert vorhanden ist: {t} Zeilen.',
	'step.explainBetween': 'True, wo der Wert zwischen den beiden Grenzen liegt: {t} Zeilen.',
	'step.explainIsin': 'True, wo der Wert in der Liste vorkommt: {t} Zeilen.',
	'step.explainNotin': 'True, wo der Wert nicht in der Liste steht: {t} Zeilen.',
	'step.explainValueCounts':
		'value_counts() zählt, wie oft jeder Wert vorkommt: {k} verschiedene Werte. Zeilen gleicher Farbe werden zusammen gezählt.',
	'step.explainNormalize':
		'normalize=True teilt jede Anzahl durch die Gesamtzahl, die Anteile ergeben zusammen also 1.',
	'step.explainValueCountsNaN': 'Fehlende Werte (NaN) werden nicht gezählt (dropna=True).',
	'step.explainResultCounts':
		'Sie heißt {name}; ihr Index enthält die gezählten Werte und trägt den Namen der Spalte, {col}.',
	'step.explainFilter':
		'Behält die Zeilen, in denen die Maske True ist: {k} von {n}. Der Index behält die ursprünglichen Labels, so siehst du, welche Zeilen durchgekommen sind.',
	'step.explainLoc': '.loc wählt nach Label: {k} von {n} Zeilen.',
	'step.explainLocSlice': 'Ein Label-Slice schließt sein Ende ein.',
	'step.explainIloc': '.iloc wählt nach Position (0, 1, 2, …): {k} von {n} Zeilen.',
	'step.explainIlocSlice':
		'Ein Positions-Slice schließt sein Ende aus, wie bei einer Python-Liste.',
	'step.explainHead': 'Die ersten {k} Zeilen.',
	'step.explainTail': 'Die letzten {k} Zeilen.',
	'step.explainSort':
		'Sortiert die Zeilen nach {keys}. Die Index-Labels wandern mit ihren Zeilen, der Index ist also nicht mehr geordnet.',
	'step.explainSortNaN': 'Fehlende Werte (NaN) kommen ans Ende (na_position="last").',
	'step.explainSortNaNFirst': 'Fehlende Werte (NaN) kommen zuerst (na_position="first").',
	'step.explainSortTies':
		'Manche Zeilen haben gleiche Sortierschlüssel. pandas\' Standard-Sortierung kann sie anders anordnen als hier gezeigt; kind="stable" behält ihre ursprüngliche Reihenfolge.',
	'step.explainAssign':
		'Fügt {names} hinzu und gibt einen neuen DataFrame zurück. Der ursprüngliche DataFrame bleibt unverändert.',
	'step.explainAssignReplace': 'Eine Spalte, die es schon gibt, wird ersetzt.',
	'step.explainReduce':
		'.{op}() fasst die Spalte zu einem Wert zusammen: {v}. Fehlende Werte (NaN) werden übersprungen.',
	'step.explainCount': '.count() zählt die Werte, die nicht fehlen: {v}.',
	'step.explainResultFrame': 'Das Ergebnis: ein DataFrame mit {n} Zeilen und {c} Spalten.',
	'step.explainResultSeries': 'Das Ergebnis: eine Series mit {n} Werten, dtype {dtype}.',
	'step.explainResultScalar': 'Das Ergebnis: ein einzelner Wert, {v}.',
	'step.explainResultRow':
		'Das Ergebnis: eine Zeile als Series. Ihr Index enthält die Spaltennamen; der dtype {dtype} passt zu allen ihren Werten.',
	'frame.removed': 'entfernt',
	'frame.changed': 'gefüllt',
	'step.explainStrCase':
		'Ändert die Groß- und Kleinschreibung jedes Texts; ein fehlender Wert (NaN) bleibt NaN.',
	'step.explainStrStrip':
		'Entfernt Leerzeichen (oder die angegebenen Zeichen) am Anfang und Ende jedes Texts.',
	'step.explainStrLen':
		'Zählt die Zeichen jedes Texts. Ein fehlender Wert bleibt NaN, deshalb ist das Ergebnis float64.',
	'step.explainStrTest':
		'True, wo der Text passt: {t} Zeilen. Ein fehlender Wert (NaN) ergibt False.',
	'step.explainStrReplace':
		'Ersetzt das Muster in jedem Text; Texte ohne das Muster bleiben, wie sie sind.',
	'step.explainStrSlice':
		'Schneidet Zeichen nach Position aus jedem Text, wie beim Slicen eines Python-Strings.',
	'step.explainWhere':
		'Behält jeden Wert, wo die Bedingung True ist, und ersetzt ihn, wo sie False ist: {k} ersetzt.',
	'step.explainMask':
		'Das Gegenteil von where: ersetzt jeden Wert, wo die Bedingung True ist: {k} ersetzt.',
	'step.explainMapDict':
		'Schlägt jeden Wert im Dict nach. Ein Wert, der kein Schlüssel ist, wird NaN.',
	'step.explainApply':
		'Ruft die Funktion einmal pro Wert auf, in reinem Python. Das klappt mit allem, ist aber viel langsamer als eine vektorisierte Operation auf der ganzen Spalte.',
	'step.explainFillna': 'Setzt den Wert an die Stelle jedes NaN: {k} gefüllt.',
	'step.explainFfill':
		'Füllt jedes NaN mit dem letzten Wert darüber: {k} gefüllt. Eine Lücke ganz oben bleibt NaN.',
	'step.explainBfill':
		'Füllt jedes NaN mit dem nächsten Wert darunter: {k} gefüllt. Eine Lücke ganz unten bleibt NaN.',
	'step.explainFillFrame':
		'Füllt {k} fehlende Zellen (hervorgehoben). Spalten ohne Lücke behalten ihren dtype.',
	'step.explainAstype': 'Wandelt jeden Wert in den dtype {dtype} um.',
	'step.explainRound':
		'Rundet jeden Wert. Genau in der Mitte geht es zum geraden Nachbarn, 2.5 wird also 2.0.',
	'step.explainAbs': 'Entfernt das Vorzeichen jedes Werts.',
	'step.explainRank':
		'Gibt jedem Wert seinen Platz in der Reihenfolge. Gleiche Werte teilen sich einen Platz, wie method= es sagt; NaN bleibt NaN, außer na_option= platziert es.',
	'step.explainToNumeric':
		'Macht aus Text Zahlen. Mit errors="coerce" wird Text, der keine Zahl ist, zu NaN: {k} NaN im Ergebnis.',
	'step.explainCut':
		'Steckt jeden Wert in den Bin, dessen Intervall ihn enthält: (a, b] schließt b ein, a nicht, außer mit right=False. NaN und Werte außerhalb aller Bins werden NaN: {k} NaN im Ergebnis. Das Ergebnis ist eine Kategorie, ihre Bins in Reihenfolge.',
	'step.explainDuplicated':
		'True, wo die Zeile eine andere wiederholt: {t} Zeilen. Zeilen gleicher Farbe sind gleich.',
	'step.explainIsnaFrame': 'Ein True/False für jede Zelle: True, wo der Wert fehlt. {t} Zellen.',
	'step.explainNotnaFrame':
		'Ein True/False für jede Zelle: True, wo ein Wert vorhanden ist. {t} Zellen.',
	'step.explainDropna': 'Behält die Zeilen ohne fehlenden Wert: {k} von {n}.',
	'step.explainDropnaSubset': 'Nur die hervorgehobenen Spalten zählen.',
	'step.explainDropnaAll': 'how="all": Eine Zeile fällt nur weg, wenn alle ihre Werte fehlen.',
	'step.explainDedupe':
		'Zeilen gleicher Farbe sind gleich. Die erste jeder Gruppe bleibt, die Wiederholungen fallen weg: {k} von {n} Zeilen bleiben.',
	'step.explainDedupeSubset': 'Nur die hervorgehobenen Spalten werden verglichen.',
	'step.explainRename': 'Neue Spaltennamen: {names}. Die Werte bleiben, wie sie sind.',
	'step.explainDropColumns': 'Entfernt die Spalten {names}.',
	'step.explainDropRows':
		'Entfernt die Zeilen mit den angegebenen Labels: {k} von {n} Zeilen bleiben.',
	'step.explainNlargest':
		'Ordnet die Zeilen nach {keys}, größte zuerst, und behält die ersten {k}. Fehlende Werte (NaN) kommen nach allen anderen.',
	'step.explainNsmallest':
		'Ordnet die Zeilen nach {keys}, kleinste zuerst, und behält die ersten {k}. Fehlende Werte (NaN) kommen nach allen anderen.',
	'step.explainSortIndex': 'Sortiert die Zeilen nach ihren Index-Labels.',
	'step.explainResetIndex': 'Ein frischer Index 0, 1, 2, …; der alte Index wird zur Spalte {name}.',
	'step.explainResetIndexDrop':
		'Ein frischer Index 0, 1, 2, …; der alte Index wird verworfen (drop=True).',
	'step.explainReduceFrame':
		'.{op}() reduziert jede Spalte auf einen Wert: eine Series mit den Spaltennamen als Index.',
	'frame.groupKey': 'Gruppenschlüssel',
	'step.explainResetIndexLevels':
		'Ein frischer Index 0, 1, 2, …; jede Ebene des alten Index wird zu einer Spalte: {name}.',
	'step.explainGroup':
		'groupby teilt die Zeilen nach {keys} in {k} Gruppen; Zeilen einer Gruppe haben dieselbe Farbe. Berechnet wird noch nichts: das macht erst eine Methode wie .sum().',
	'step.explainGroupNaN':
		'Zeilen mit fehlendem Schlüssel (NaN) gehören zu keiner Gruppe (dropna=True).',
	'step.explainGroupColumns':
		'Wählt die Spalte, die pro Gruppe berechnet wird: {names}. Die Gruppen bleiben, wie sie sind.',
	'step.explainAggregate':
		'.{op}() läuft einmal pro Gruppe: Aus jeder Gruppe von Zeilen wird eine Zeile des Ergebnisses ({k} Zeilen).',
	'step.explainAggregateSize':
		'.size() zählt die Zeilen jeder Gruppe, auch Zeilen mit fehlenden Werten.',
	'step.explainAggregateCount':
		'.count() zählt die vorhandenen Werte pro Gruppe und Spalte; .size() würde die Zeilen zählen.',
	'step.explainAgg':
		'agg berechnet mehrere Ergebnisse pro Gruppe auf einmal, je eine Spalte: {names}.',
	'step.explainResultGroups':
		'Eine Zeile pro Gruppe. Der Gruppenschlüssel {keys} ist zum Index geworden, sortiert.',
	'step.explainResultGroupsMulti':
		'Eine Zeile pro Kombination der Schlüssel. Der Index hat eine Ebene pro Schlüssel ({keys}): ein MultiIndex.',
	'step.explainResultGroupsColumns':
		'Eine Zeile pro Gruppe. as_index=False behält die Schlüssel als normale Spalten, mit einem frischen Index 0, 1, 2, …',
	'step.explainTransform':
		'transform gibt jeder Zeile den Wert {op} ihrer Gruppe: so viele Zeilen wie die Tabelle ({n}), in derselben Reihenfolge und mit demselben Index.',
	'step.explainTransformNaN':
		'Eine Zeile mit fehlendem Schlüssel (NaN) gehört zu keiner Gruppe und bekommt NaN.',
	'step.explainGroupFilter':
		'Die Funktion läuft einmal pro Gruppe und entscheidet für alle ihre Zeilen: Die Zeilen der Gruppen mit True bleiben, {k} von {n}.',
	'step.explainAggLambda':
		'Die Lambda-Funktion läuft einmal pro Gruppe, mit den Werten der Gruppe als Series, und gibt einen Wert zurück: die Zeile der Gruppe im Ergebnis ({k} Zeilen).',
	'step.explainAggLambdaColumns':
		'Bei {c} Spalten läuft sie einmal pro Gruppe und Spalte: {calls} Aufrufe.',
	'step.explainGroupApply':
		'apply ruft die Funktion einmal pro Gruppe auf ({k} Aufrufe), jedes Mal mit den Zeilen der Gruppe: ein DataFrame ohne die Schlüsselspalte.',
	'step.explainGroupApplySeries':
		'apply ruft die Funktion einmal pro Gruppe auf ({k} Aufrufe), jedes Mal mit den Werten der Gruppe als Series.',
	'step.explainGroupApplyValue':
		'Jeder Aufruf gibt einen Wert zurück, also hat das Ergebnis eine Zeile pro Gruppe, mit den Schlüsseln als Index.',
	'step.explainGroupApplyColumns':
		'Jeder Aufruf gibt eine Series mit denselben Labels zurück: Sie werden zu Spalten, eine Zeile pro Gruppe.',
	'step.explainGroupApplyStack':
		'Jeder Aufruf gibt Zeilen zurück. pandas stapelt sie Gruppe für Gruppe und setzt den Gruppenschlüssel vor das eigene Label jeder Zeile: ein MultiIndex ({n} Zeilen).',
	'step.explainGroupApplyFlat':
		'group_keys=False: Die Zeilen behalten ihre eigenen Labels, Gruppe für Gruppe gestapelt ({n} Zeilen).',
	'step.explainGroupApplyRestore':
		'group_keys=False, und jeder Aufruf hat die Zeilen seiner Gruppe in ihrer Reihenfolge zurückgegeben: pandas stellt die Reihenfolge der Tabelle wieder her ({n} Zeilen).',
	'step.explainReadCsv': '{table}, wie pd.read_csv die Datei liest: {n} Zeilen und {c} Spalten.',
	'step.explainParseDates':
		'parse_dates liest {names} als Zeitpunkte (datetime64[us]) statt als Text.',
	'step.explainIndexCol':
		'index_col macht {name} zum Index: ein DatetimeIndex, jede Zeile ist also mit ihrer Zeit beschriftet.',
	'step.explainToDatetime':
		'pd.to_datetime liest jeden Text als Zeitpunkt: datetime64[us]. Ein fehlender Wert wird zu NaT (keine Zeit).',
	'step.explainDtField':
		'.dt greift in jeden Zeitpunkt und nimmt einen Teil davon: {part}, als ganze Zahlen (int32).',
	'step.explainDayName': '.dt.day_name() liefert den Namen jedes Wochentags, als Text.',
	'step.explainFloor':
		'.dt.floor rundet jede Zeit auf den Beginn ihres Intervalls ab: Zeiten im selben Intervall werden gleich.',
	'step.explainDtNormalize':
		'.dt.normalize() setzt jede Zeit auf Mitternacht und behält das Datum.',
	'step.explainTotalSeconds': '.dt.total_seconds() macht aus jeder Dauer eine Zahl von Sekunden.',
	'step.explainCompareDates':
		'Neben Zeitpunkten liest pandas auch den Text als Zeitpunkt; verglichen wird also die Zeit, nicht die Buchstaben.',
	'step.explainTimeArith':
		'Zeitpunkt minus Zeitpunkt ergibt eine Dauer (timedelta64[us]); Zeitpunkt plus Dauer ergibt wieder einen Zeitpunkt.',
	'step.explainShift':
		'shift({p}) schiebt jeden Wert {p} Zeile(n) nach unten; die erste Zeile hat nichts über sich und bekommt NaN.',
	'step.explainShiftUp':
		'shift({p}) schiebt jeden Wert {k} Zeile(n) nach oben; die letzte Zeile hat nichts unter sich und bekommt NaN.',
	'step.explainDiff':
		'diff({p}) zieht von jedem Wert den Wert {p} Zeile(n) darüber ab: die Änderung seitdem. Die erste Zeile bekommt NaN.',
	'step.explainDiffTime':
		'Zwischen zwei Zeitpunkten ist die Differenz eine Dauer (timedelta64[us]).',
	'step.explainCumsum':
		'Summiert von oben: Jede Zeile bekommt die Summe aus ihrem Wert und allen Werten darüber. NaN bleibt NaN und wird übersprungen.',
	'step.explainCummax':
		'Jede Zeile bekommt den bisher größten Wert, von der ersten Zeile bis zu ihr. NaN bleibt NaN und wird übersprungen.',
	'step.explainCummin':
		'Jede Zeile bekommt den bisher kleinsten Wert, von der ersten Zeile bis zu ihr. NaN bleibt NaN und wird übersprungen.',
	'step.explainGroupCum':
		'{op} arbeitet innerhalb jeder Gruppe: Der laufende Wert beginnt in der ersten Zeile jeder Gruppe neu (in Tabellenreihenfolge).',
	'step.explainIdx':
		'.{op}() gibt das Index-Label der ersten Zeile mit dem größten (idxmax) oder kleinsten (idxmin) Wert zurück: {v}. NaN wird übersprungen.',
	'step.explainExpanding':
		'expanding().{op}() berechnet {op} über ein Fenster, das immer in der ersten Zeile beginnt und Zeile für Zeile wächst.',
	'step.explainGroupShift':
		'shift arbeitet innerhalb jeder Gruppe: Ein Wert rückt in die nächste Zeile derselben Gruppe (in Tabellenreihenfolge); die erste Zeile jeder Gruppe bekommt NaN.',
	'step.explainGroupDiff':
		'diff arbeitet innerhalb jeder Gruppe: Jede Zeile wird mit der Zeile darüber in derselben Gruppe verglichen (in Tabellenreihenfolge); die erste Zeile jeder Gruppe bekommt NaN.',
	'step.explainResample':
		'resample("{rule}") teilt die Zeilen nach {key} in Zeitfenster von {rule}; Zeilen eines Fensters haben dieselbe Farbe. Jedes Fenster ist mit seinem Beginn beschriftet. Berechnet wird noch nichts.',
	'step.explainResampleEmpty':
		'{k} Fenster haben gar keine Zeilen. Sie bekommen trotzdem eine Zeile: NaN bei mean, min, max und first, 0 bei sum, count und size.',
	'step.explainResultResample':
		'Eine Zeile pro Fenster, beschriftet mit seinem Beginn: ein DatetimeIndex ohne Lücken.',
	'step.explainWindow':
		'rolling({w}).{op}() berechnet {op} über ein Fenster von {w} Zeilen, diese Zeile und die darüber, und rückt Zeile für Zeile nach unten.',
	'step.explainWindowCenter': 'center=True legt das Fenster um die Zeile herum statt darüber.',
	'step.explainWindowTime':
		'rolling({w}).{op}() nimmt jede Zeile der letzten {w} bis zu dieser Zeile, egal wie viele das sind: Wo Zeilen fehlen, enthält das Fenster weniger.',
	'step.explainWindowNaN':
		'Ein Fenster mit weniger Werten als min_periods ergibt NaN: hier {k} Zeile(n).',
	'step.explainEwm':
		'ewm(…).mean() gibt jeder Zeile einen gewichteten Mittelwert aus ihr und allen Zeilen darüber. alpha = {a}: Eine Zeile weiter zurück schrumpft das Gewicht um den Faktor 1 − alpha = {f}, daher zählen die jüngsten Zeilen am meisten. Die Spalte Gewicht zeigt die Gewichte im Mittelwert der gewählten Zeile.',
	'step.weight': 'Gewicht',
	'step.windowOf': 'Fenster der Zeile {label}',
	'step.windowPrev': 'Fenster der vorigen Zeile',
	'step.windowNext': 'Fenster der nächsten Zeile',
	'frame.joinKey': 'Schlüssel',
	'step.explainMatch':
		'Sucht den Schlüssel jeder Zeile ({keys}) in der anderen Tabelle: {matched} von {n} Zeilen finden einen Partner; die neue Spalte zählt die Partner.',
	'step.explainMatchLost':
		'Zeilen ohne Partner ({k}) gehen verloren: how="{how}" behält nur Zeilen, die passen.',
	'step.explainMatchKept':
		'how="{how}" behält Zeilen ohne Partner ({k}) und füllt die Spalten der anderen Tabelle mit NaN.',
	'step.explainMatchMany':
		'Eine Zeile mit mehreren Partnern erscheint im Ergebnis einmal pro Partner.',
	'step.explainMerge':
		'Das Ergebnis: {rows} Zeilen, jede eine Zeile der linken Tabelle neben ihrem Partner aus der rechten (neue Spalten). Zeilen mit demselben Schlüssel haben dieselbe Farbe; der Index ist neu, 0, 1, 2, …',
	'step.explainMergeRightOnly':
		'{k} Zeilen der rechten Tabelle hatten keinen Partner; ihre linken Spalten sind NaN.',
	'step.explainJoin':
		'join vergleicht den Schlüssel mit dem Index der anderen Tabelle: {rows} Zeilen. Das Ergebnis behält den Index der linken Tabelle.',
	'step.explainConcat':
		'Stapelt die Zeilen von {k} Tabellen untereinander; jede Farbe ist eine Tabelle. Eine Spalte, die eine Tabelle nicht hat, wird mit NaN gefüllt.',
	'step.explainConcatIndex': 'Die Index-Labels bleiben erhalten, sie können sich also wiederholen.',
	'step.explainConcatIgnore': 'ignore_index=True ergibt einen frischen Index 0, 1, 2, …',
	'step.explainSetIndex':
		'Die Spalte {names} wird zum Index: Ihre Werte beschriften jetzt die Zeilen, und sie ist keine Spalte mehr.',
	'step.explainMelt':
		'melt macht aus Spalten Zeilen (breit → lang): Jede Zeile der Tabelle wird zu einer Zeile pro geschmolzener Spalte ({k} Zeilen jetzt). {var} enthält den alten Spaltennamen, {value} seinen Wert; Zeilen derselben Farbe stammen aus derselben Spalte.',
	'step.explainPivot':
		'pivot verteilt die Werte auf eine Spalte pro Wert von {columns} und eine Zeile pro {index} (lang → breit). Die Labels sind sortiert; eine Kombination, die nicht vorkommt, ist NaN.',
	'step.explainPivotTable':
		'pivot_table gruppiert die Zeilen nach {index}{columns} und aggregiert die Werte mit {agg}: eine Zelle pro Kombination. Die Labels sind sortiert; eine Kombination ohne Zeilen ist NaN, außer fill_value füllt sie.',
	'step.explainUnstack':
		'unstack verschiebt die letzte Index-Ebene ({level}) in die Spalten (lang → breit). Eine Kombination, die nicht vorkommt, ist NaN, außer fill_value füllt sie.',
	'step.explainStack':
		'stack verschiebt die Spaltennamen als neue letzte Ebene in den Index (breit → lang): eine Zeile pro Zelle, NaN eingeschlossen.',
	'step.explainCrosstab':
		'crosstab zählt, wie oft jede Kombination vorkommt: eine Zeile pro {index}, eine Spalte pro {columns}, 0, wo ein Paar nie vorkommt.',
	'module.docs': 'pandas-Dokumentation',
	'docs.reference': 'API-Referenz',
	'docs.guide': 'User Guide',
	'docs.note': 'Die offizielle Dokumentation (auf Englisch) zur aktuellen pandas-Version.',
	'python.show': 'Python-Code',
	'python.copy': 'Kopieren',
	'python.copied': 'Kopiert!',
	'python.note':
		'Echtes pandas in deinem Browser (Pyodide). Die Selene-Dateien (CSV, JSON, Excel) liegen im Arbeitsverzeichnis, also läuft der Code unverändert auch auf deinem Rechner neben ihnen.',
	'python.reset': 'Code zurücksetzen',
	'python.shortcut': 'Strg + Enter',
	'python.editorLabel': 'Python-Code, bearbeitbar',
	'python.run': 'Im Browser ausführen',
	'python.runAgain': 'Erneut ausführen',
	'python.loading':
		'Python und pandas werden geladen – beim ersten Mal kann das eine Minute dauern …',
	'python.packages': 'Pakete werden geladen …',
	'python.running': 'Wird ausgeführt …',
	'python.output': 'Ausgabe',
	'python.figure': 'Diagramm {n}, gezeichnet von matplotlib',
	'python.error': 'Python hat einen Fehler gemeldet',
	'python.noOutput': 'Der Code lief durch, ohne etwas auszugeben.'
} satisfies Record<keyof typeof en, string>;
