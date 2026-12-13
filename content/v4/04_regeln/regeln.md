# Tier 3 – Wenn-Dann-Regeln

Regelbasiert, keine KI.

| ID (intern) | Prio | Wenn | Dann | Bausteine | Bestätigung |
|---|---|---|---|---|---|
| R01 | 1 | Nutzer meldet bei einer Übung „Schmerz“ (Gelenk, stechend) und wählt eine Körperstelle. | Übung sofort gegen die nächste Alternative aus dem Rotationspool desselben Slots tauschen. Für diesen Slot 14 Tage keine Progression. Hinweis anzeigen. Bei zweiter Meldung derselben Körperstelle innerhalb von 14 Tagen: Slot pausieren und deutlicher Hinweis auf Arzt/Physio. | – | – |
| R02 | 2 | 3 geplante Einheiten in Folge verpasst ODER 5 bis 13 Tage keine Einheit. | Nächste 7 Tage: Satzzahl × 0,8 (abrunden, mindestens 2 bei main/sec), Gewichte unverändert, keine Progression in dieser Woche. | CB02 | – |
| R03 | 2 | 14 bis 27 Tage keine Einheit. | Comeback-Woche: 1 Satz weniger pro Übung, Gewichte −10 % (Körpergewicht: eine Stufe zurück), Ziel-RIR 3. Danach normaler Blockverlauf. | CB04 | – |
| R04 | 2 | 28 Tage oder länger keine Einheit. | Block auf Woche 1 zurücksetzen, Gewichte −20 % bzw. eine Stufe zurück, Onboarding-Check anbieten („Hat sich etwas an Zeit, Ausstattung oder Zielen geändert?“). | CB05 | – |
| R05 | 9 | Letzte Pause war ≥ 5 Tage und die erste Einheit danach ist abgeschlossen. | Textbaustein anzeigen. | CB06 | – |
| R06 | 3 | Aktuelle Blockwoche ist die Deload-Woche (Anfänger Woche 8, Fortgeschritten Woche 5). | Satzzahl × 0,5 (aufrunden, min. 1), gleiche Gewichte, Ziel-RIR 4, keine Progression in dieser Woche. | SG06 | – |
| R07 | 4 | Bei gleichem Gewicht fallen die Wiederholungen einer Übung in 2 Einheiten in Folge um ≥ 20 % ODER mindestens 2 Übungen einer Einheit brechen gleichzeitig ein. | Nächste 3 Einheiten: 1 Satz weniger pro Übung, keine Progression. Hinweis auf Schlaf und Essen. | SG03 | – |
| R08 | 5 | In derselben Woche stagnieren 3 oder mehr Übungen (keine Steigerung in Wiederholungen oder Gewicht seit 3 Einheiten). | Keine Übungswechsel. Stattdessen Hinweis auf Schlaf/Ernährung/Stress und Modul 15 freischalten. Regel R09 in dieser Woche unterdrücken. | SG02 | – |
| R09 | 5 | Eine Übung wurde 3 Einheiten in Folge nicht gesteigert (weder Wiederholungen noch Gewicht/Stufe). | Vorschlag: Übung gegen die nächste Alternative aus dem Rotationspool des Slots tauschen (mit Bestätigung). Bei Körpergewichtsübungen stattdessen Zwischenstufe: 2 Sek Pause im schwersten Punkt. | SG01, SG05 | ja |
| R10 | 6 | Alle Sätze einer Übung haben das obere Ende der Wiederholungsspanne erreicht (Profil Gym oder Home-Gym, schwerste Hantel noch nicht erreicht). | Nächste Einheit: Gewicht erhöhen (Unterkörper-Grundübung +2,5–5 kg, Oberkörper +1–2,5 kg, Isolation kleinste verfügbare Stufe), Wiederholungen zurück auf das untere Ende der Spanne. | – | – |
| R11 | 6 | Alle Sätze einer Stufen-Übung haben das obere Ende der Wiederholungsspanne erreicht und es gibt eine höhere Stufe. | Nächste Einheit: eine Stufe höher, Wiederholungen zurück auf das untere Ende. | – | – |
| R12 | 6 | Obere Wiederholungsgrenze erreicht UND schwerste Hantel bzw. letzte Stufe erreicht. | Intensitätstechnik in dieser Reihenfolge freischalten: 1) Tempo 3-1-1, 2) zusätzlich 2 Sek Pause im schwersten Punkt, 3) Wiederholungsspanne um 5 erhöhen (Obergrenze 30). | SG04 | – |
| R13 | 6 | Erste Einheit mit einer Stufen-Übung: erster Satz liegt unter dem unteren Ende (zu schwer) oder mehr als 5 Wiederholungen über dem oberen Ende (zu leicht). | Stufe automatisch um 1 nach unten bzw. oben korrigieren und Nutzer kurz informieren. | – | – |
| R14 | 6 | Nutzer meldet bei derselben Übung 2 Einheiten in Folge „zu leicht“ (geschätzte RIR ≥ 4). | Nächste Einheit: Gewicht eine Stufe hoch bzw. Stufe +1, auch wenn das obere Wiederholungsende noch nicht erreicht ist. | – | – |
| R15 | 4 | Nutzer meldet bei derselben Übung 2 Einheiten in Folge „zu schwer“ oder schafft das untere Wiederholungsende nicht. | Gewicht −5 bis −10 % bzw. eine Stufe zurück, Technik-Hinweis einblenden. | DH05 | – |
| R16 | 8 | Derselbe Wochentag wurde in 3 der letzten 4 Wochen verpasst. | Vorschlag: diesen Wochentag dauerhaft zum Ruhetag machen und die Einheit auf einen anderen Tag legen. Reihenfolge der Tagesprofile bleibt gleich. | – | ja |
| R17 | 7 | Geschätzte Dauer einer Einheit überschreitet das im Profil hinterlegte Zeitbudget. | 1) Antagonisten-Supersätze bilden (Drücken + Ziehen, Quadrizeps + Beinbeuger), 2) falls immer noch zu lang: Übungen mit Rolle „acc“ von hinten streichen, Rumpfübung zuletzt. Übungen mit Rolle „main“ und „sec“ bleiben immer erhalten. | – | – |
| R18 | 9 | Streak erreicht 3, 7, 14, 30, 40, 66 oder 100 Tage. | Passenden Meilenstein-Textbaustein anzeigen, Eintrag automatisch fürs Cookie Jar vorschlagen. | ST01, ST02, ST03, ST04, ST05, ST06, ST07 | – |
| R19 | 6 | Streak = 14 Tage UND mindestens die Hälfte der Übungen wurde in den letzten 14 Tagen gesteigert UND keine Schmerzmeldung in diesem Zeitraum. | Angebot (mit Bestätigung): +1 Satz bei der ersten Übung jeder Einheit für den Rest des Blocks, oder – nach mindestens einem abgeschlossenen Block – Wechsel auf Level „Fortgeschritten“. | – | ja |
| R20 | 9 | Mental-Aufgabe an 3 Tagen in Folge nicht erledigt (nur wenn Mental-Modul aktiviert ist). | Textbaustein anzeigen und für den nächsten Tag die Mini-Version der Aufgabe vorschlagen (max. 5 Minuten). | DH02 | – |
| R21 | 9 | Weniger als die Hälfte der geplanten Einheiten der Woche erledigt. | Wochenabschluss-Text anzeigen, zum Wochenstart Neustart-Text. | DH03, DH07 | – |
| R22 | 9 | Mitte der Woche (Tag 4 des Wochenmusters) und mindestens 2 Einheiten der Woche noch offen. | Textbaustein anzeigen. | DH01 | – |
| R23 | 9 | App seit 5 Tagen nicht geöffnet (nur wenn Benachrichtigungen erlaubt sind). | Eine Erinnerung senden, danach 14 Tage Ruhe. | DH04 | – |
| R24 | 9 | Weniger als die Hälfte der geplanten Sätze geloggt, Einheit aber beendet. | Einheit zählt als erledigt (Streak bleibt), für die nicht geloggten Übungen greift keine Progression. | DH06 | – |
| R25 | 8 | Seit 14 Tagen wurden keine Gewichte oder Wiederholungen eingetragen. | Hinweis anzeigen: Ohne Logs kann die automatische Progression nicht greifen. | – | – |
| R26 | 2 | 40-Tage-Challenge läuft und der freigeschaltete Tag wurde bis Ende des Kalendertags nicht abgeschlossen. | Soft-Modus (Standard): Streak zurück auf 0, der Tag bleibt offen und wird nachgeholt. Hardcore-Modus (nur wenn vorher aktiviert): Challenge startet wieder bei Tag 1. | CB01, CB07 | – |
| R27 | 3 | Tag 40 der Challenge abgeschlossen. | Abzeichen „40 Days Unbroken“ vergeben, Cookie-Jar-Eintrag vorschlagen, Übergang in den regulären 4-Tage-Plan anbieten (Gewichte und Stufen werden übernommen), Level und Trainingstage neu abfragen. | ST05 | – |
| R28 | 9 | Jede Woche zum Wochenende, sobald mindestens eine Woche Daten vorliegt. | Wochenbericht bauen: Kennzahlen + genau ein Textbaustein nach Priorität (Sicherheit > Comeback > Stagnation > Durchhänger > Meilenstein). | SG07 | – |

## Begründungen

**R01 – Schmerz gemeldet:** Schmerz in Gelenken ist ein Warnsignal, kein Trainingsreiz. Ausweichen statt durchziehen erhält die Trainierbarkeit.

**R02 – Pause 5–13 Tage / 3 verpasste Einheiten:** Nach so kurzer Pause ist kaum Kraft verloren. Das reduzierte Volumen dient dem Wiedereinstieg und weniger Muskelkater, nicht dem Muskelerhalt.

**R03 – Pause 14–27 Tage:** Nach zwei bis vier Wochen Pause sinkt vor allem die Belastungstoleranz, weniger die Muskelmasse. Reduzierter Wiedereinstieg senkt Verletzungs- und Abbruchrisiko.

**R04 – Pause ab 28 Tagen:** Nach über einem Monat ist ein sauberer Wiedereinstieg sinnvoller als das alte Pensum. Muskelgedächtnis bringt die Leistung schnell zurück.

**R06 – Deload fällig:** Geplante Entlastung gibt Gelenken, Sehnen und Nervensystem Zeit, nachzuziehen. Muskelmasse geht in einer Woche mit halbem Volumen nicht verloren.

**R07 – Leistungseinbruch:** Sinkende Leistung bei gleichem Gewicht ist meist ein Erholungsproblem, kein Motivationsproblem. Volumen senken statt Willen erhöhen.

**R08 – Stagnation: mehrere Übungen:** Wenn alles gleichzeitig steht, liegt es fast nie an der Übungsauswahl.

**R09 – Stagnation: einzelne Übung:** Ein neuer Reiz durch Variation ist wirksamer als ewig dieselbe stehende Übung.

**R10 – Doppelte Progression (Gewicht):** Leistungsbasierte Progression statt fester Zeitformel: Die Last steigt erst, wenn die Leistung es zeigt.

**R11 – Stufen-Progression (Körpergewicht):** Ohne Gewichte läuft Progression über schwerere Varianten (Hebel, Einbeinigkeit, Bewegungsweg).

**R12 – Kein Gewicht / keine Stufe mehr übrig:** Wiederholungsbereiche von etwa 5 bis 30 wirken ähnlich gut für Muskelaufbau, solange nah am Muskelversagen trainiert wird.

**R13 – Einstufung bei Körpergewichtsübung:** Die richtige Startstufe entscheidet, ob Körpergewichtstraining überhaupt im wirksamen Bereich landet.

**R14 – Feedback „zu leicht“:** Zu weit vom Muskelversagen entfernt zu trainieren kostet Wachstumsreiz.

**R15 – Feedback „zu schwer“:** Zu schwere Lasten verschlechtern Technik und erhöhen das Verletzungsrisiko, ohne mehr Wachstum zu bringen.

**R16 – Wochentag wird regelmäßig verpasst:** Ein Plan, der zum echten Wochenablauf passt, wird eher eingehalten als einer, der gegen ihn arbeitet.

**R17 – Zeitbudget zu knapp:** Grundübungen liefern den größten Teil des Reizes. Lieber kurz und vollständig als lang und ausgelassen.

**R18 – Streak-Meilenstein:** Sichtbare Erfolge stärken die Selbstwirksamkeit – die stärkste Quelle für Durchhaltevermögen.

**R19 – 14er-Streak: Steigerung prüfen:** Eine Streak zeigt Konsistenz, nicht Belastbarkeit. Mehr Volumen nur, wenn auch die Leistungsdaten mitziehen.

**R26 – Challenge: Tag verpasst:** Harte Resets erzeugen den Alles-oder-nichts-Effekt und damit Abbrüche. Deshalb ist der weiche Modus Standard und Härte eine freiwillige Entscheidung.

**R28 – Wochenauswertung:** Ein Feedback pro Woche wird gelesen. Fünf Hinweise gleichzeitig werden ignoriert.
