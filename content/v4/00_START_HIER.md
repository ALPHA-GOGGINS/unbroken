# unbroken – Content-Paket v4

**Stand:** 13.12.2026 · **Zielgruppe:** ab 16 · **Sprachen:** Deutsch und Englisch · **Ersetzt:** v1, v2, v3 vollständig

Alle Inhalte für Tier 1–3, zweisprachig, mit fertigen Anzeige-Texten. Jede Datei wurde maschinell geprüft, der Bericht liegt in `07_validierung/pruefbericht.md` (27 Prüfungen, 0 Fehler).

---

## Zuerst lesen

**`00_WICHTIG_IDS_NICHT_ANZEIGEN.md`** – IDs wie `P6`, `HPUSH`, `U1`, `R07` sind reine Datenfelder. Im UI wird immer das Feld `anzeige` verwendet, nie die ID. Die Regel steht dort mit einer Zuordnungstabelle.

---

## Ordner

| Ordner | Inhalt |
|---|---|
| `01_wissenschaft/` | Begründung aller Trainingsentscheidungen (DE + EN), Volumen-Check als Tabelle und JSON, Quellenliste mit PubMed-IDs |
| `02_trainingsplaene/daten/` | Übungsdatenbank (146 Übungen), Slots, Splits, Level-Parameter, Equipment-Profile – alles zweisprachig |
| `02_trainingsplaene/fertige_plaene/` | **30 fertige Pläne als JSON**: 3 Profile × 2 Level × 5 Tagesvarianten |
| `02_trainingsplaene/uebersicht_lesbar/` | Dieselben Pläne als Markdown, je einmal DE und EN – Vorlage für den PDF-Export |
| `02_trainingsplaene/challenge_40_tage/` | 40-Tage-Challenge mit 40 Mental-Aufgaben und Meilensteinen |
| `03_mental_module/` | 14 Texte à 300–500 Wörter, je DE und EN, einzeln als .md und gesammelt als JSON |
| `04_regeln/` | 28 Wenn-Dann-Regeln, maschinenlesbar und als Tabelle, plus Datenmodell fürs Logging |
| `05_textbausteine/` | 28 Bausteine in 4 Kategorien, je 2 Tonlagen × 2 Sprachen = 112 Texte |
| `06_ui_texte/` | Ton-Varianten und alle wiederkehrenden Oberflächen-Begriffe inklusive Disclaimer-Texte |
| `07_validierung/` | Prüfbericht |

---

## Sprachumschaltung

Jedes nutzerseitige Textfeld ist ein Objekt mit genau zwei Schlüsseln:

```json
{ "de": "Bankdrücken (Langhantel)", "en": "Barbell Bench Press" }
```

Die Website hat bereits einen DE/EN-Umschalter – dieselbe Einstellung wählt hier den Schlüssel. Es gibt keine Datei, die nur in einer Sprache existiert.

---

## Einbau: Reihenfolge ohne Rückfragen

**1. Plan anzeigen.** Onboarding liefert `level` (anfaenger/fortgeschritten), `tage_pro_woche` (3–7), `equipment` (gym/homegym/bodyweight):

```
lade 02_trainingsplaene/fertige_plaene/{equipment}/{level}_{tage}tage.json
→ wochenmuster[]      für die Wochenansicht
→ sequenz[]           für den Kalender und die Freischaltung
→ trainingstage[vorlage].uebungen[]   für die Einheit
```

Mehr ist für die erste lauffähige Version nicht nötig. Kein Resolver, keine Berechnung.

**2. Tag-für-Tag-Freischaltung** über `sequenz`. Regeln dafür in `04_regeln/benoetigte_tracking_daten.md`.

**3. Logging** – Datenmodell ebenfalls dort.

**4. Regeln, Textbausteine, Ton** (`04_`, `05_`, `06_`).

**5. Mental-Module und Challenge** (`03_`, `02_.../challenge_40_tage/`).

**6. Später: Equipment-Resolver** über `daten/slots.json`, damit auch Nutzer ohne Klimmzugstange oder ohne Bank saubere Pläne bekommen:

```
für jeden Slot des Tages:
    kandidaten = slot.profile[equipment].alt            (nur wenn variante == "alt")
              +  slot.profile[equipment].fortgeschritten (nur wenn level == fortgeschritten und rolle == main)
              +  slot.profile[equipment].standard
              +  slot.profile.bodyweight.standard        (letzte Rückfallebene)
    nimm den ersten Kandidaten, dessen "benoetigt" komplett in der Ausstattung des Nutzers steckt
```

---

## Felder einer Übung im Plan

| Feld | Zweck | Anzeigen? |
|---|---|---|
| `uebung_id`, `slot`, `rolle` | interne Referenzen | nein |
| `anzeige.uebung` | Übungsname | ja |
| `anzeige.slot` | Bewegungsmuster, z. B. „Horizontales Drücken" | optional |
| `anzeige.rolle` | „Grundübung" / „Zusatzübung" | optional |
| `anzeige.muskeln` | „Brust (mit Trizeps, vordere Schulter)" | optional |
| `anzeige.saetze_wdh` | fertiger String „3 × 8-10" | ja |
| `anzeige.stufe` | „Stufe 2 von 5" (nur Körpergewicht) | ja |
| `saetze`, `wdh`, `einheit`, `pro_seite` | Rohwerte fürs Logging | nein |
| `pause.anzeige` / `pause.sekunden` | Pausentext / Timer | ja / intern |
| `hinweis` | Technik-Hinweis | ja |
| `technik` | Zusatzvorgabe, z. B. Tempo 3-1-1 | ja, wenn nicht null |
| `benoetigt[].anzeige` | benötigte Ausstattung | optional |
| `stufen[]`, `start_stufe` | Progressionskette Körpergewicht | in der Detailansicht |

---

## Profilfelder, die noch angelegt werden müssen

`zeitbudget_min` · `ton` (standard/knallhart) · `sprache` (de/en) · `mental_modul` (an/aus) · `challenge_hardcore` (an/aus) · `equipment_checkliste[]` (erst für Schritt 6) · pro Übung `ist_max_gewicht` (für Regel R12)

---

## Was sich gegenüber v3 geändert hat

| Änderung | Grund |
|---|---|
| Alles zweisprachig DE/EN | Die Website hat einen Sprachumschalter, Inhalte gab es nur auf Deutsch |
| Fertige `anzeige`-Felder statt roher IDs | „P6" sagt keinem Nutzer etwas; das UI soll nichts zusammenbauen müssen |
| Fertige Strings für Sätze × Wdh., Stufe, Pause, Muskelgruppe | weniger Logik im Frontend, weniger Fehlerquellen |
| `_hinweis_ids` in jeder JSON-Datei | die Regel steht dort, wo sie gebraucht wird |
| Quellenliste mit PubMed-IDs und Prüfdatum | drei Kernquellen wurden gegen PubMed abgeglichen |
| Disclaimer-Texte in `06_ui_texte/ui_labels.json` | fehlten bisher ganz, werden vor der Open Beta gebraucht |
| Automatischer Prüfbericht | jeder Rebuild prüft sich selbst (27 Prüfungen) |
| Übungs-IDs aus v2/v3 unverändert | bereits gebaute Teile müssen nicht angefasst werden |

---

## Umfrage → Umsetzung

| Umfrageergebnis | Was im Produkt daraus wird |
|---|---|
| Motivation (27 %) und Impulskontrolle (27 %) als größte Hindernisse | Mental-Module 2, 6, 8, 11; Regeln, die bei Durchhängern reagieren |
| Umfeld bremst | Modul 10, Community in Tier 2 |
| Rückschläge nach guten Phasen | Modul 13, Comeback-Regeln R02–R05, Soft-Modus als Standard |
| Weiß nicht, wo anfangen | Modul 1, fertige Pläne ohne eigene Entscheidungen |
| Zu wenig Zeit | Modul 9, Regel R17 kürzt die Einheit automatisch |
| Klarer Wochenplan (50 %) | Tier 1 mit Tag-für-Tag-Freischaltung |
| Austausch mit Gleichgesinnten (25 %) | Tier 2: Community |
| Persönliches Feedback (13–25 %) | Tier 3: Regelsystem + Textbausteine, ohne KI-Kosten |

---

## Offene Entscheidungen (für dich, nicht für den Code-Chat)

1. **Standard-Ton:** Empfehlung `standard` als Voreinstellung, Umschalter sichtbar im Onboarding.
2. **Hardcore-Modus der Challenge:** technisch fertig, Produktfrage ist nur, ob der Schalter schon in der Open Beta sichtbar ist.
3. **Disclaimer:** Text liegt fertig in `06_ui_texte/ui_labels.json` (`disclaimer.lang`) – muss nur eingebaut werden, vor der Open Beta.
4. **Tier-Zuordnung:** jede Datei trägt ein Feld `tier`. Verschieben von 6/7-Tage-Plänen oder der Challenge in Tier 2 ist ein Feldwert, kein Umbau.
5. **Datenschutz:** Trainingslogs sind personenbezogene Daten, gehören in die Datenschutzerklärung.

---

## Kurzfassung zum Weitergeben

> Content-Paket v4 ist fertig und geprüft: 30 Trainingspläne (Gym / Home-Gym / Körpergewicht × Anfänger / Fortgeschritten × 3–7 Tage), 40-Tage-Challenge, 15 Mental-Texte, 28 Wenn-Dann-Regeln, 28 Textbausteine, UI-Texte und Disclaimer – alles auf Deutsch und Englisch. Interne IDs werden nie angezeigt, jedes Textfeld hat `de` und `en`. Start mit `02_trainingsplaene/fertige_plaene/{equipment}/{level}_{tage}tage.json` und dem Feld `sequenz`.
