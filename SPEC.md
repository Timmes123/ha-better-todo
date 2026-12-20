# Better Todo — Spezifikation

Stand: 2026-08-25 · Status: **mit Nutzer abgestimmt, Basis für die Entwicklung**

Custom Home Assistant Integration + eigene Lovelace-Karte für eine funktionsreiche Todo-Verwaltung.
Verteilung ausschließlich über HACS-Releases (ein Repository, Integration liefert die Karte mit aus).

---

## 1. Grundarchitektur

- **Eigene Datenhaltung**, kein Aufsatz auf das HA-`todo`-Entity-Modell. Speicherung über
  `homeassistant.helpers.storage.Store` (JSON in `.storage/`, wird von HA-Backups automatisch erfasst).
- **Integration** (`custom_components/better_todo/`): Datenmodell, Wiederholungs-Engine,
  WebSocket-API, Services, Events, optionale Sensor-/Spiegel-Entities.
- **Karte**: eigenes Lovelace-Custom-Card-JavaScript, wird **von der Integration ausgeliefert**
  (statischer Pfad + automatische Registrierung als Lovelace-Ressource). Dadurch:
  ein HACS-Repo (Kategorie "Integration"), Karte und Backend immer versionsgleich.
- Karte kommuniziert über die **HA-WebSocket-API** mit eigenen Commands
  (volles Datenmodell, nicht auf Entity-Attribute beschränkt).
  **Berechtigungen** (Entscheidung 2026-08-25): destruktive Massen-Kommandos
  (`delete_list`, `clear_completed`) sind Admin-only; Aufgaben anlegen/bearbeiten/
  erledigen/löschen darf jeder angemeldete HA-Benutzer. Die Karte blendet
  Admin-Aktionen für Nicht-Admins aus.
- **Spätere Ausbaustufe**: optionales Spiegel-`todo`-Entity pro Liste (nur offene Aufgaben
  mit Solldatum) für Sprachassistenten / HA-App / Standard-Automationen. Wahrheit bleibt
  immer die eigene Datenhaltung.

## 2. Feature-Schalter (zentrale Konfiguration)

Im Options-Flow der Integration global an-/abschaltbar. Abgeschaltete Features werden
überall ausgeblendet (Karte, Dialoge, Services validieren trotzdem tolerant).
Skala: von „dumme Liste" bis Vollausbau.

| Schalter | Default | Wirkung |
|---|---|---|
| Prioritäten | aus | Prioritätsfeld an Aufgaben + Sortierung/Filter; Stufenzahl wählbar: 3 (hoch/mittel/niedrig) oder 5 (höchste…niedrigste), 1 = wichtigste (Entscheidung 2026-09-30, Issue #12). Backend akzeptiert immer 1–5, die Karte zeigt Werte außerhalb der Stufen als „P4"/„P5" statt leer und überschreibt sie nicht beim Speichern |
| Unteraufgaben | an | Checklisten unterhalb einer Aufgabe |
| Zuweisung | an | Aufgaben an Personen zuweisbar, „Meine Aufgaben"-Sicht |
| Rotation | an | rotierende Zuweisung (setzt Zuweisung voraus) |
| Perioden-Aufgaben & Streaks | an | Wochen-/Monats-Todos mit Strähnen |
| Tags | an | Schlagwörter an Aufgaben + Filter-Chips in der Karte |
| Spiegel-Todo-Entities | an | Standard-`todo`-Entity pro Liste (Companion-App, Watch, Sprachassistenten) |
| Kalender-Entities | an | `calendar`-Entity pro Liste; Aufgaben mit Fälligkeit erscheinen im HA-Kalender, wiederholende auf jedem Termin |
| Benachrichtigungen | — | Notify-Ziel je Person in den Optionen, zusätzlich Erinnerungs-Events für eigene Automationen (kein eigener Schalter nötig) |

**Ausgeschlossene Personen** (Options-Seite „Personen", v1.1.0, Issue #17): `person`-Entities,
die nie zugewiesen werden (Gäste o. Ä.). Ausschlussliste statt Erlaubtliste, später
hinzugefügte Personen sind also automatisch dabei. Ausgeschlossene Personen fehlen überall:
Karte (Filter, Zuweisung, Rotation), Benachrichtigungs- und Sprachassistenten-Optionen,
Namensauflösung der Services/LLM-Tools, Ersatzziel unzugewiesener Ortserinnerungen.
Services lehnen das *neue* Zuweisen einer ausgeschlossenen Person ab. Kommt eine
auszuschließende Person noch in Aufgaben vor, zeigt der Options-Flow einen Warnschritt
(Anzahl + Titel); Bestätigen entfernt sie aus Zuweisung und Rotationspool aller Aufgaben
(war sie in der Rotation dran, übernimmt die nächste verbleibende Person; bleibt nur eine
übrig, wird daraus eine feste Zuweisung), dazu ihre Benachrichtigungsziel- und
Sprachassistenten-Einträge sowie wartende Ortserinnerungen. Der Erledigt-Verlauf bleibt
unverändert. Wieder aufnehmen stellt alte Zuweisungen bewusst nicht wieder her
(Entscheidung des Users 2026-11-06: „wer bestätigt, ist selbst schuld").

**Uhrzeitformat** (v1.1.0, Issue #18): Die Karte formatiert Uhrzeiten nach der
12/24-Stunden-Einstellung im HA-Profil des Nutzers (`hass.locale.time_format`, wie HA
selbst: 24 h zweistellig „09:05", 12 h „9:05 AM"). Benachrichtigungstexte erzeugt das
Backend, das die Profileinstellung nicht kennt: Option „Uhrzeitformat in
Benachrichtigungen" (24 h Standard / 12 h). Kalender- und Todo-Spiegel formatiert HA
selbst; LLM-Tools bekommen weiterhin HH:MM (24 h).

## 3. Datenmodell

### 3.1 Liste
- `id`, `name`, `icon`, `farbe` (optional), `sortierung` (Position)
- Beispiele: Haushaltsaufgaben, Projekte am Haus, Gesunde Woche

### 3.2 Aufgabe
Gemeinsame Felder aller Typen:
- `id`, `listen_id`, `titel`, `notiz` (optional)
- `typ`: `einfach` | `wiederholend_plan` | `wiederholend_erledigung` | `periode`
- `status`: `offen` | `erledigt` (bei wiederholenden: Zustand der aktuellen Instanz)
- `prioritaet` (optional, Feature-Schalter)
- `unteraufgaben`: Liste aus `{titel, erledigt}` (Feature-Schalter)
- `zugewiesen_an`: `person`-Entity-ID (Feature-Schalter)
- `rotation`: `{personen: [person_ids], aktueller_index}` (Feature-Schalter; ersetzt feste
  Zuweisung — bei jeder neuen Instanz rückt die nächste Person aus dem definierten
  Personenkreis nach; Personenkreis pro Aufgabe frei wählbar, z. B. „Müll: Kinder",
  „Bad: Erwachsene")
- `sichtbar_ab` (optional): Aufgabe erscheint erst ab diesem Datum
- `faellig_am` (optional): Solldatum / Deadline
- `faellig_um` (optional): **Uhrzeit** zur Fälligkeit (Anzeige + Erinnerungen; die
  Wiederholungslogik rechnet weiterhin auf Tagesbasis)
- `erinnerungen` (optional): bis zu 5 Vorlaufzeiten (Minuten vor Fälligkeit); feuern als
  Event `better_todo_item_reminder` und als Push an die Notify-Ziele der Personen.
  **Push mit Aktionen** (Entscheidung 2026-12-20, PR #22), nur für Companion-App-Dienste
  (`mobile_app_*`), alle anderen Dienste bekommen weiter reinen Text: „Erledigt"-Knopf
  (Aktions-ID enthält Aufgabe **und** Fälligkeitsdatum, ein bereits erledigter oder
  verschobener Termin wird ignoriert), Antippen öffnet das in den Optionen gewählte
  Dashboard mit `?bt_task=<id>` (Standard: leer); dort zeigt die Karte ein kleines Fenster
  zur Aufgabe mit „Erledigt" als Hauptknopf, dazu Überspringen, Bearbeiten, Notizen und
  Unteraufgaben (1.3.1; nicht direkt den Bearbeiten-Dialog). Festes `tag` je Aufgabe. Bei Erledigen,
  Überspringen, Terminänderung und Löschen wird die Nachricht genau auf den Geräten entfernt,
  die sie bekommen haben (persistiert in `meta.active_pushes`). Android: `priority: high`,
  bewusst kein `ttl: 0` (Geräte ohne Verbindung würden die Erinnerung sonst nie erhalten).
  **Neustart-fest** (Entscheidung 2026-08-25): Erinnerungszeitpunkte, die in eine
  HA-Downtime fallen, werden nach dem Neustart einmalig nachgeholt (Fenster max. 48 h);
  bereits gefeuerte Erinnerungen und die Tageszusammenfassung werden persistiert
  (At-least-once: nur ein harter Absturz unmittelbar nach dem Senden kann eine
  Erinnerung wiederholen).
- `ueberfaellig_wiederholen` (optional, Entscheidung 2026-09-10, Issue #9): freies Intervall
  in Minuten (UI: Zahl + Minuten/Stunden/Tage, min. 1 Min — bewusst kein höheres Minimum, damit
  eine Aufgabe als nervender Timer/Wecker dienen kann, z. B. Backofen alle 1 Min, Waschmaschine
  per Automation alle 15 Min). Solange die Aufgabe überfällig ist, feuert ab
  Fälligkeit + k·Intervall erneut das Reminder-Event (negativer `offset_minutes`, zusätzlich
  `days_overdue`) samt Push; Erledigen beendet es, die nächste Instanz beginnt neu. Kein
  Stapeln: ein Nachstoß pro Intervall; nach HA-Downtime feuert nur der jüngste verpasste
  Zeitpunkt (kein Nachhol-Gewitter), und pro Aufgabe wird nur der letzte Nudge-Key gespeichert.
  Ergänzt die Tageszusammenfassung, ersetzt sie nicht.
- `ort` (optional, Entscheidung 2026-09-30, Issue #10): `{zone: <zone-Entity>, mode: inside|outside}`
  als **Zustandsbedingung** für Erinnerungen (kein Edge-Trigger): Ist die Bedingung zum
  Erinnerungszeitpunkt erfüllt (Person in/außerhalb der Zone), wird sofort zugestellt; sonst
  wird die Erinnerung **zurückgehalten** und beim Betreten/Verlassen der Zone zugestellt.
  Zurückgehaltene Erinnerungen verfallen bei Erledigung oder Datumsänderung (genau eine
  zurückgehaltene Erinnerung pro Aufgabe, die jüngste gewinnt; persistiert in `meta`).
  Mehrere Personen: jede einzeln bei eigener Ankunft; ohne Zuweisung zählt die erste
  konfigurierte Person. Person ohne Standort (kein Tracker) gilt als erfüllt (fail-open).
  Überfällig-Nachstöße respektieren die Bedingung. Event feuert bei tatsächlicher Zustellung
  mit `zone`, `location_mode`, `delivered_to`. Quelle: `person`-Entities (Companion-App).
- `tags` (optional): freie Schlagwörter, quer zu Listen, filterbar in der Karte
- `sortierung` innerhalb der Liste (manuell, per Drag & Drop in der Karte)

### 3.3 Aufgabentypen im Detail

**a) Einfache Aufgabe** — einmalig, mit oder ohne Datum.
Optional beide Datumsfelder: `sichtbar_ab` (öffnet) und `faellig_am` (Deadline).
Beispiel Vertragskündigung: sichtbar ab 1.12., fällig 31.12. → Karte zeigt Countdown,
Farbeskalation bei näher rückender Deadline.

**b) Wiederholend, plan-basiert** — nächste Fälligkeit ergibt sich aus dem Plan,
unabhängig vom Erledigungszeitpunkt.
Beispiel: Rechnung fällig am 1.1., erledigt am 10.1. → nächste Instanz am 1.2.
Regelmechanik (eigene Regelstruktur, kein volles RRULE):
- täglich/wöchentlich/monatlich/jährlich mit Intervall k
- wöchentlich auch **mehrere Wochentage** (z. B. Mo+Do)
- monatlich: fester Tag (mit Klemmung bei kurzen Monaten), **„letzter Tag"** oder
  **„n-ter Wochentag"** (z. B. „2. Samstag", „letzter Mittwoch")
- optional **Enddatum** und/oder **maximale Anzahl Wiederholungen** — danach gilt die
  Aufgabe als abgeschlossen
- optional **aktive Monate** (`months`, 2026-09-03): Vorkommen außerhalb werden
  übersprungen („Rasen mähen" wöchentlich, aber nur Apr–Aug). Für saisonal wechselnde
  Rhythmen zwei Aufgaben anlegen (wöchentlich Apr–Aug, monatlich Sep–Mär). Bewusst
  **keine** allgemeine Bedingungs-Engine (Wetter etc.) im Datenmodell — dafür gibt es
  `skip_task`/`update_task` per Automation.
- **Überfällig-Verhalten**: immer **eine** offene Aufgabe mit „n× fällig"-Zähler
  (kein Stapeln separater Instanzen — Entscheidung 2026-08-25). Beim Abhaken wählbar:
  **1× erledigen** (Zähler −1, Aufgabe bleibt offen solange n > 0) oder **alle erledigen**.
  Oberflächen ohne diese Wahl (Spiegel-Todo-Entity, also Companion-App/Watch/Sprache)
  erledigen **genau 1×** — nichts wird dort stillschweigend komplett geleert
  (Entscheidung 2026-08-25). „Alle erledigen" zählt alle konsumierten Vorkommen
  für `max. Wiederholungen`.
- Optional `vorlauf_tage`: Instanz wird erst n Tage vor Fälligkeit sichtbar.

**c) Wiederholend, erledigungs-basiert** — nächste Fälligkeit = Erledigungsdatum + Intervall.
Beispiel: Klo reinigen fällig 1.1., erledigt 20.1. → nächste Fälligkeit 20.2.
Intervall in Tagen/Wochen/Monaten/Jahren. Nächste Instanz entsteht **erst bei Erledigung**
(nichts wird auf Vorrat angelegt). Optional **aktive Monate** (`interval.months`,
0.7.1): landet Erledigung + Intervall außerhalb, rutscht die Fälligkeit auf den ersten
Tag des nächsten aktiven Monats („Rasen wässern alle 4 Tage, nur Mai–Sep").

**d) Perioden-Aufgabe (Habit)** — pro Woche/Monat genau einmal zu erledigen,
alle öffnen zu Periodenbeginn gemeinsam neu.
Beispiel „Gesunde Woche": einmal Fahrrad fahren, einmal vegetarisch essen.
- Pro Periode ein Zustand erledigt/nicht erledigt → daraus automatisch:
  - **Strähne**: „15 Wochen in Folge erledigt"
  - **Versäumnis**: „seit 3 Wochen nicht erledigt" (Markierung in der Karte)
- Periodengrenzen: Woche = Mo–So, Monat = Kalendermonat (Zeitzone Europe/Berlin,
  aus HA-Konfiguration übernommen).

### 3.4 Erledigungs-Historie
Ab Tag 1 mitgeschrieben, für jede Erledigung: `aufgaben_id`, `zeitpunkt`, `nutzer/person`.
Grundlage für Streaks, „zuletzt erledigt am", Statistiken („wer hat diesen Monat wie viel
gemacht"). Aufbewahrung konfigurierbar (Default: unbegrenzt, Datenmenge trivial).

### 3.5 Überspringen / Verschieben
- Plan-basiert & Periode: „diese Instanz überspringen" — zählt nicht als erledigt,
  zerstört aber Rhythmus/Strähne nicht (Streak wird „eingefroren", nicht zurückgesetzt).
- Erledigungs-basiert: nächste Fälligkeit manuell verschiebbar.

## 4. Automatisierungs-Schnittstelle

**Services**: `better_todo.add_task`, `complete_task`, `skip_task`, `remove_task`,
`update_task` (seit 0.7.0; ändert nur übergebene Felder, Ziel per `task_id` oder
`title` + `list`) — damit Automationen Aufgaben anlegen und ändern können
(z. B. „Waschmaschine fertig → Aufgabe ‚Wäsche aufhängen'"). Die Aufgaben-ID ist in
der Karte unten im Bearbeiten-Dialog sichtbar (mit Kopierknopf; bewusst nicht in der Aufgabenzeile, dort braucht sie niemand).

**Lese-Schnittstelle / Sprachassistenten** (Entscheidung 2026-09-30, Issue #12): `add_task`
und `update_task` nehmen alle Aufgabenfelder an (auch `tags`, `priority`, `reminders`,
`location`); `add_task` liefert `task_id` zurück (`SupportsResponse.OPTIONAL`). Neuer Service
`better_todo.get_tasks` (`SupportsResponse.ONLY`) mit optionalen Filtern `list`, `assigned_to`
(Entity oder Name) + `include_unassigned`, `tags`, `status` (open|done|all), `due`
(today|overdue|week), `priority` (max.) — liefert Aufgaben mit Listen-NAME, Tags, Priorität,
Zuweisung (IDs + Namen), berechnetem Zustand, Fälligkeit, Notizen, Unteraufgaben. Damit
können Assist-Skripte (LLM-Agenten) Aufgaben lesen, anlegen und umpriorisieren, ohne
Websocket. `get_tasks` kann mit `sort` (priority|due) sortieren; Tags werden mit und ohne
führendes `#` gleich behandelt.

**Eigene LLM-API** (Entscheidung 2026-10-01, Issue #14, v0.10.0 — revidiert die Aussage
„bewusst keine eigene LLM-API" von 2026-09-30): Die Integration registriert über
`homeassistant.helpers.llm.async_register_api` die API „Better ToDo", die in jedem
Konversationsagenten neben „Assist" anwählbar ist. Fünf Tools: `list_tasks`, `add_task`,
`complete_task`, `skip_task`, `update_task` (Modul `llm_api.py`). Prinzipien, weil
kleine lokale Modelle das Zielpublikum sind: (1) Datumsauflösung serverseitig
(ISO, today/tomorrow/Wochentag/+N in EN/DE/FR; sonst lesbarer Fehler statt falschem
Datum), Prompt nennt das heutige Datum; (2) lose Titelsuche — exakt vor Teilstring vor
Wortmenge, bei mehreren Treffern Antwort `ambiguous` mit Kandidaten statt Raten;
(3) jede Aufgabe mit `speech`-Zeile in der Sprache der Anfrage (de/fr/en, Fallback
HA-Sprache); (4) **Scoping in der Integration**: Options-Seite „Sprachassistenten" mit
Standardliste für neue Aufgaben und je Person bzw. je Bereich mit Assist-Satellit die
erlaubten Listen (leer = alle). Auflösung je Anfrage: Regel für die sprechende Person
(`context.user_id` → person) vor Regel für den Bereich des Geräts (`device_id`) vor
„alle". Die Tools verweigern fremde Listen unabhängig vom Prompt; unbekannte Listen
werden per Sprache nie angelegt. (5) Kompatibilität: Tool-Parameter als `vol.Schema`
(ab HA 2026.9 ist `voluptuous` ein Alias auf probatio), Rückgabe als `llm.ToolResult`,
wenn die Klasse existiert (HA 2026.10+), sonst Dict; `integration`/`annotations` werden
gesetzt, wenn die HA-Version sie kennt.

**Events**: `better_todo_item_created`, `better_todo_item_completed`, `better_todo_item_due`,
`better_todo_item_overdue`, `better_todo_item_reminder` — damit Automationen auf Aufgaben
reagieren können.

**Sensoren** (optional, je Liste / je Person): Anzahl offene / heute fällige /
überfällige Aufgaben — für Badges, bedingte Karten, Automationen.

## 5. Lovelace-Karte

- Eine dynamische Karte, per Parameter konfigurierbar:
  - Quelle: eine Liste, mehrere Listen oder alle
  - Filter: Person („meine Aufgaben" = eingeloggter HA-Nutzer), Status, fällig bis, Typ
  - Darstellung: Gruppierung (nach Liste / Fälligkeit), Sortierung, kompakt/detailliert
  - optionales **Interaktionsmenü** in der Karte (Listen-/Filterwahl durch den Nutzer
    selbst), damit nicht pro Nutzer ein eigenes Dashboard gepflegt werden muss
- Anzeigen: Fälligkeit + Countdown bei Deadline-Aufgaben, Überfällig-Zähler,
  Streak-/Versäumnis-Badges bei Perioden-Aufgaben, zugewiesene Person (Avatar),
  Unteraufgaben-Fortschritt (z. B. 3/7)
- Interaktionen: abhaken, überspringen, Aufgabe anlegen/bearbeiten (Dialog), Unteraufgaben
- Design ausschließlich über **HA-Theme-Variablen** → passt sich automatisch jedem Theme an

## 6. Repository / HACS

- Repo: GitHub `Timmes123/ha-better-todo` (Arbeitstitel), HACS-Kategorie Integration
- Struktur: `custom_components/better_todo/` (inkl. `www/better-todo-card.js`),
  `hacs.json`, `manifest.json`, README, HACS-Validation-Action, getaggte Releases
- Deployment ausschließlich: Commit → Version-Bump → Release → HACS-Update → HA-Neustart

## 7. Karte — erweiterte Anforderungen (2026-08-25, aus Wettbewerbsanalyse)

- Sortier-Optionen pro Karte: manuell, Fälligkeit, Priorität, Titel, Person;
  manuelle Reihenfolge per Drag & Drop
- „Bald fällig"-Filter mit einstellbarem Vorlauf (Tage)
- Komfort: Kompakt-Modus, maximale Höhe mit internem Scrollen, optionale
  Bestätigung vor dem Erledigen
- **Visueller Karten-Editor** (GUI-Konfiguration statt nur YAML)
- Mehrsprachigkeit über DE/EN hinaus (FR, ES, IT, NL, PL, …)
- (0.7.0, aus GitHub-Issues) **jedes Badge einzeln abschaltbar** (`show_*`, Standard
  an), **Karte bei Leere ausblenden** (`hide_when_empty`, nur der Zustand „Nichts zu
  tun"; Fehler/Laden/„keine Listen" bleiben sichtbar), **freies CSS** (`css`) statt
  einzelner Style-Optionen. Render-Prinzip: fester Rahmen (Styles + Container) wird
  einmal angelegt, nur der Container-Inhalt wird neu gerendert — Fremd-Styles im
  Shadow-DOM überleben Updates.

- (1.3.0, Issue #21, Entscheidung 2026-12-20) **Bis zur Uhrzeit ausblenden**
  (`hide_before_due_time`, Standard aus, reine Kartenoption): Aufgaben mit Uhrzeit
  erscheinen erst zum Fälligkeitszeitpunkt (HA-Zeitzone), auch solche mit Vorlauf; die
  Karte aktualisiert sich dann selbst. „Kommende anzeigen" blendet sie vorher ein.
  Überfälliges, Aufgaben ohne Uhrzeit und Erinnerungen bleiben unberührt.

- (1.2.0, Issue #19, Entscheidung 2026-11-13) **Gemeinsame Filter / Sync-Gruppen**:
  Karten mit derselben `sync_group` teilen ihre Menü-Filter (Erledigte, Kommende,
  Nur fällige, Tags, Sortierung). Der Zustand liegt **im Backend** (Store-Schlüssel
  `filter_groups`, persistent, abwärtskompatibel: fehlt in alten Daten einfach) und
  kommt mit jedem Push an alle Karten — gilt damit geräte- und nutzerübergreifend
  (Wandtablets). Gespeichert werden nur Abweichungen vom Karten-Standard; ein
  gesetzter Gruppenwert schlägt den Config-Standard der einzelnen Karte, „Filter
  zurücksetzen" löscht die Gruppe. Bewusst **nicht** geteilt: die Listen-Chips (jede
  Karte hat ihre eigenen Listen) und standardmäßig der **Personenfilter** (sonst
  ändert „meine Aufgaben" am Handy die Wandtablets) — per `sync_person` zuschaltbar.
  `filters_only` macht aus einer Karte eine reine Filterleiste (Steuerkarte ohne
  Aufgabenliste). Schnittstellen: WS `better_todo/set_filters` (jeder angemeldete
  Nutzer, wie Aufgaben-Änderungen) und Service `better_todo.set_filters` (`group`,
  Filterfelder, `reset`) für Automationen. Verworfen: Jinja-Templates in der
  Karten-Config (nicht im Editor abbildbar, Nutzer müsste Helfer anlegen) und eine
  reine Browser-Kopplung (nicht geräteübergreifend). Ohne `sync_group` bleibt alles
  wie bisher: Menü-Filter leben nur in der einzelnen Karte bis zum Neuladen.

## 8. Ausbaustufen (Grobplan)

1. ✅ **v0.2 MVP**: Listen, alle 4 Aufgabentypen, Wiederholungs-Engine, Historie,
   WebSocket-API, Karte mit Grundfunktionen, Zuweisung + Rotation, Feature-Schalter
2. **v0.3**: Uhrzeit + Erinnerungen, erweiterte Wiederholungsmuster, Tags,
   Spiegel-Todo- und Kalender-Entities, Karten-Ausbau (Sortierung, Drag & Drop,
   Editor, Komfort-Optionen, mehr Sprachen)
3. Sensoren (offene/fällige/überfällige je Liste & Person), Statistiken,
   Sections innerhalb von Listen, Kanban-Ansicht, Audit-Log, Aufgabe duplizieren
4. **KI-Anbindung** (optional): z. B. Aufgabenbilder über `ai_task`-Entities,
   Vorschläge. Architektur-Vorgabe schon jetzt: Datenmodell erweiterbar halten
   (Aufgaben verkraften unbekannte Zusatzfelder), KI-Aufrufe immer über
   HA-Standard-Schnittstellen (`ai_task`), nie fest an einen Anbieter gebunden
5. **Externer Sync** (CalDAV, externe Aufgaben-Dienste) — bewusst ganz hinten:
   vom Nutzer aktuell nicht benötigt, evtl. für andere Nutzer nach Veröffentlichung.
   Falls es kommt: Overlay-Prinzip (lokale Zusatzfelder über externen Items),
   unsere Spezialtypen bleiben lokal führend

---

*Offene Punkte werden hier ergänzt, Entscheidungen datiert nachgetragen.*
