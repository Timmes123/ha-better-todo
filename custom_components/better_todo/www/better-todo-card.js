/* Better ToDo Card — shipped with the better_todo integration.
 * Vanilla web component, no external dependencies. Talks to the backend
 * via the better_todo/* websocket commands.
 */

// Must match manifest.json — CI checks it. Used to detect a stale cached card.
const CARD_VERSION = "1.3.1";

// Past this many days a day count stops being readable ("1095 d overdue"),
// so the badge shows the actual date instead.
const LONG_RANGE_DAYS = 90;

// Own filename, used to evict this file from the frontend cache on reload.
const CARD_FILE = "better-todo-card.js";

const WD_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STR = {
  en: {
    wd: WD_EN,
    today: "due today", overdue_d: (n) => `${n} d overdue`, days_left: (n) => `${n} d left`,
    overdue_on: (d) => `overdue since ${d}`, due_on: (d) => `due ${d}`,
    times_due: (n) => `${n}× due`, streak_w: (n) => `${n} wk streak`, streak_m: (n) => `${n} mo streak`,
    missed_w: (n) => `${n} wk missed`, missed_m: (n) => `${n} mo missed`,
    skipped: "skipped", done: "Done", edit: "Edit", skip: "Skip",
    delete: "Delete", new_task: "New task", new_list: "New list", save: "Save", cancel: "Cancel",
    complete_one: "Complete 1×", complete_all: (n) => `Complete all ${n}`,
    show_done: "Show completed", show_upcoming: "Show upcoming", all_persons: "Everyone",
    title_f: "Title", list_f: "List", type_f: "Type", notes_f: "Notes",
    due_f: "Due date", first_due_f: "First / next due date", visible_from_f: "Visible from",
    time_f: "Time", every: "Every", freq_daily: "day(s)", freq_weekly: "week(s)",
    freq_monthly: "month(s)", freq_yearly: "year(s)", after_done: "after completion",
    lead_f: "Show days before due (empty = on due date)",
    period_f: "Period", week: "Week", month: "Month", priority_f: "Priority",
    prio_none: "None", prio_low: "Low", prio_med: "Medium", prio_high: "High",
    prio5: ["Highest", "High", "Medium", "Low", "Lowest"],
    loc_f: "Remind only", loc_any: "anywhere", loc_inside: "when in", loc_outside: "when outside",
    assigned_f: "Assigned to", nobody: "Nobody", rotate_f: "Rotate", rotate_start_f: "Start with",
    rec: (n, u) => n === 1 ? ({ d: "daily", w: "weekly", m: "monthly", y: "yearly" })[u] : `every ${n} ${({ d: "days", w: "weeks", m: "months", y: "years" })[u]}`,
    rec_in: (n, u) => `${n} ${({ d: "d", w: "wk", m: "mo", y: "yr" })[u]}`,
    subtasks_f: "Subtasks", add_subtask: "Add subtask…", list_name_f: "List name",
    delete_task_confirm: "Delete this task?", no_lists: "No lists yet.", empty: "Nothing to do 🎉",
    edit_list: "Edit list", delete_list_confirm: "Delete this list and all its tasks?",
    show_filters: "Show filters", manage_lists: "Edit lists",
    clear_done: "Clear completed", clear_done_confirm: "Delete all completed tasks?",
    reset_filters: "Reset filters",
    type_simple: "One-time", type_scheduled: "Recurring (fixed schedule)",
    type_after: "Recurring (after completion)", type_period: "Weekly/monthly task",
    error: "Better ToDo is not reachable. Is the integration installed?",
    tags_f: "Tags", tags_ph: "comma,separated", reminders_f: "Reminders",
    rem_0: "at due time", rem_min: (n) => `${n} min before`, rem_h: (n) => `${n} h before`,
    rem_d: (n) => `${n} d before`, add_reminder: "+ reminder", overdue_repeat_f: "Repeat while overdue", or_off: "off", or_minutes: "min", or_hours: "hour(s)", or_days: "day(s)",
    sort_f: "Sort", sort_smart: "Smart", sort_manual: "Manual", sort_due: "Due date",
    sort_prio: "Priority", sort_title: "Title", sort_person: "Person",
    due_soon: (n) => `Due only (+${n} d)`, due_soon_t: "Due only",
    due_lead_f: "Due lead time (days)", horizon_f: "Upcoming: horizon (days, empty = all)", end_f: "End (optional)",
    until_f: "Until date", max_occ_f: "Max. repetitions",
    monthly_day: (d) => `on day ${d}`, monthly_last: "on the last day",
    monthly_nth: (n, wd) => `on the ${n}. ${wd}`, monthly_nth_last: (wd) => `on the last ${wd}`,
    confirm_done: (t) => `Complete "${t}"?`,
    logged_in: "Logged-in user", logged_in_un: "Logged-in user + unassigned", mode_day: "on a fixed day", mode_last: "on the last day of the month",
    mode_nth: "on the nth weekday", day_f: "Day (1–31)", month_f: "Month", nth_last: "last",
    auto_hint: "empty = automatic from rule",
    menu_t: "Menu", error_g: "Error", compact_t: "Compact", colorful_t: "Multicolor",
    confirm_t: "Confirm before completing", max_height_f: "Max. height (px)",
    empty_all_hint: "empty = all",
    move_up: "Move up", move_down: "Move down", close: "Close",
    hidden_hint: "Hidden outside edit mode (\"Hide card when empty\" is on).",
    grp_display: "Display", grp_filters: "Filters", grp_badges: "Badges on tasks",
    grp_behavior: "Behavior", grp_advanced: "Advanced",
    hide_before_t: "Hide until due time", hide_empty_t: "Hide card when empty", allow_edit_t: "Allow edit", allow_skip_t: "Allow skip", allow_delete_t: "Allow delete", css_f: "Custom CSS",
    css_hint: "Applied inside the card, see README for class names",
    b_due: "Due date / status", b_person: "Person", b_rec: "Recurrence", b_streak: "Streak / misses",
    months_f: "Active months", task_id_t: "ID", copied: "Copied",
    outdated: "Better ToDo was updated — reload the page to get the new card.", reload: "Reload",
    grp_sync: "Shared filters", sync_group_f: "Sync group", sync_group_hint: "Cards with the same group name share their filters on all devices (empty = off)",
    sync_person_t: "Also share the person filter", filters_only_t: "Filter bar only (no tasks)",
  },
  de: {
    wd: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    today: "heute fällig", overdue_d: (n) => `seit ${n} T überfällig`, days_left: (n) => `noch ${n} T`,
    overdue_on: (d) => `überfällig seit ${d}`, due_on: (d) => `fällig ${d}`,
    times_due: (n) => `${n}× fällig`, streak_w: (n) => `${n} Wo Serie`, streak_m: (n) => `${n} Mon Serie`,
    missed_w: (n) => `seit ${n} Wo nicht`, missed_m: (n) => `seit ${n} Mon nicht`,
    skipped: "übersprungen", done: "Erledigt", edit: "Bearbeiten", skip: "Überspringen",
    delete: "Löschen", new_task: "Neue Aufgabe", new_list: "Neue Liste", save: "Speichern", cancel: "Abbrechen",
    complete_one: "1× erledigen", complete_all: (n) => `Alle ${n} erledigen`,
    show_done: "Erledigte anzeigen", show_upcoming: "Kommende anzeigen", all_persons: "Alle",
    title_f: "Titel", list_f: "Liste", type_f: "Typ", notes_f: "Notizen",
    due_f: "Fälligkeitsdatum", first_due_f: "Erste / nächste Fälligkeit", visible_from_f: "Sichtbar ab",
    time_f: "Uhrzeit", every: "Alle", freq_daily: "Tag(e)", freq_weekly: "Woche(n)",
    freq_monthly: "Monat(e)", freq_yearly: "Jahr(e)", after_done: "nach Erledigung",
    lead_f: "Tage vor Fälligkeit anzeigen (leer = am Stichtag)",
    period_f: "Periode", week: "Woche", month: "Monat", priority_f: "Priorität",
    prio_none: "Keine", prio_low: "Niedrig", prio_med: "Mittel", prio_high: "Hoch",
    prio5: ["Höchste", "Hoch", "Mittel", "Niedrig", "Niedrigste"],
    loc_f: "Nur erinnern", loc_any: "überall", loc_inside: "innerhalb von", loc_outside: "außerhalb von",
    assigned_f: "Zugewiesen an", nobody: "Niemand", rotate_f: "Rotieren", rotate_start_f: "Beginnen mit",
    rec: (n, u) => n === 1 ? ({ d: "täglich", w: "wöchentlich", m: "monatlich", y: "jährlich" })[u] : `alle ${n} ${({ d: "Tage", w: "Wochen", m: "Monate", y: "Jahre" })[u]}`,
    rec_in: (n, u) => `${n} ${({ d: "T", w: "Wo", m: "Mon", y: "J" })[u]}`,
    subtasks_f: "Unteraufgaben", add_subtask: "Unteraufgabe hinzufügen…", list_name_f: "Listenname",
    delete_task_confirm: "Diese Aufgabe löschen?", no_lists: "Noch keine Listen.", empty: "Nichts zu tun 🎉",
    edit_list: "Liste bearbeiten", delete_list_confirm: "Diese Liste und alle ihre Aufgaben löschen?",
    show_filters: "Filter anzeigen", manage_lists: "Listen bearbeiten",
    clear_done: "Erledigte aufräumen", clear_done_confirm: "Alle erledigten Aufgaben löschen?",
    reset_filters: "Filter zurücksetzen",
    type_simple: "Einmalig", type_scheduled: "Wiederholend (fester Plan)",
    type_after: "Wiederholend (nach Erledigung)", type_period: "Wochen-/Monatsaufgabe",
    error: "Better ToDo ist nicht erreichbar. Ist die Integration installiert?",
    tags_f: "Tags", tags_ph: "komma,getrennt", reminders_f: "Erinnerungen",
    rem_0: "zur Fälligkeit", rem_min: (n) => `${n} Min vorher`, rem_h: (n) => `${n} Std vorher`,
    rem_d: (n) => `${n} T vorher`, add_reminder: "+ Erinnerung", overdue_repeat_f: "Bei Überfälligkeit erneut erinnern", or_off: "aus", or_minutes: "Min", or_hours: "Std", or_days: "Tag(e)",
    sort_f: "Sortierung", sort_smart: "Automatisch", sort_manual: "Manuell", sort_due: "Fälligkeit",
    sort_prio: "Priorität", sort_title: "Titel", sort_person: "Person",
    due_soon: (n) => `Nur Fällige (+${n} T)`, due_soon_t: "Nur Fällige",
    due_lead_f: "Fälligkeits-Vorlauf (Tage)", horizon_f: "Kommende: Horizont (Tage, leer = alle)", end_f: "Ende (optional)",
    until_f: "Enddatum", max_occ_f: "Max. Wiederholungen",
    monthly_day: (d) => `am ${d}. Tag`, monthly_last: "am letzten Tag",
    monthly_nth: (n, wd) => `am ${n}. ${wd}`, monthly_nth_last: (wd) => `am letzten ${wd}`,
    confirm_done: (t) => `„${t}" erledigen?`,
    logged_in: "Angemeldeter Benutzer", logged_in_un: "Angemeldeter Benutzer + nicht zugewiesen", mode_day: "an festem Tag", mode_last: "am letzten Tag des Monats",
    mode_nth: "am N-ten Wochentag", day_f: "Tag (1–31)", month_f: "Monat", nth_last: "letzter",
    auto_hint: "leer = automatisch aus der Regel",
    menu_t: "Menü", error_g: "Fehler", compact_t: "Kompakt", colorful_t: "Mehrfarbig",
    confirm_t: "Vor Erledigen bestätigen", max_height_f: "Max. Höhe (px)",
    empty_all_hint: "leer = alle",
    move_up: "Nach oben", move_down: "Nach unten", close: "Schließen",
    hidden_hint: "Außerhalb des Bearbeitungsmodus ausgeblendet („Karte bei Leere ausblenden“ ist aktiv).",
    grp_display: "Anzeige", grp_filters: "Filter", grp_badges: "Badges an der Aufgabe",
    grp_behavior: "Verhalten", grp_advanced: "Erweitert",
    hide_before_t: "Bis zur Uhrzeit ausblenden", hide_empty_t: "Karte bei Leere ausblenden", allow_edit_t: "Bearbeiten erlauben", allow_skip_t: "Überspringen erlauben", allow_delete_t: "Löschen erlauben", css_f: "Eigenes CSS",
    css_hint: "Wirkt innerhalb der Karte, Klassennamen siehe README",
    b_due: "Fälligkeit / Status", b_person: "Person", b_rec: "Wiederholung", b_streak: "Serie / Versäumnisse",
    months_f: "Aktive Monate", task_id_t: "ID", copied: "Kopiert",
    outdated: "Better ToDo wurde aktualisiert – Seite neu laden für die neue Karte.", reload: "Neu laden",
    grp_sync: "Gemeinsame Filter", sync_group_f: "Sync-Gruppe", sync_group_hint: "Karten mit demselben Gruppennamen teilen ihre Filter auf allen Geräten (leer = aus)",
    sync_person_t: "Auch den Personenfilter teilen", filters_only_t: "Nur Filterleiste (keine Aufgaben)",
  },
  fr: {
    wd: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
    today: "pour aujourd'hui", overdue_d: (n) => `${n} j de retard`, days_left: (n) => `${n} j restants`,
    overdue_on: (d) => `en retard depuis le ${d}`, due_on: (d) => `dû le ${d}`,
    times_due: (n) => `${n}× dû`, streak_w: (n) => `série de ${n} sem`, streak_m: (n) => `série de ${n} mois`,
    missed_w: (n) => `${n} sem manquées`, missed_m: (n) => `${n} mois manqués`,
    skipped: "ignoré", done: "Terminé", edit: "Modifier", skip: "Ignorer",
    delete: "Supprimer", new_task: "Nouvelle tâche", new_list: "Nouvelle liste", save: "Enregistrer", cancel: "Annuler",
    complete_one: "Terminer 1×", complete_all: (n) => `Tout terminer (${n})`,
    show_done: "Afficher terminées", show_upcoming: "Afficher à venir", all_persons: "Tous",
    title_f: "Titre", list_f: "Liste", type_f: "Type", notes_f: "Notes",
    due_f: "Date d'échéance", first_due_f: "Première / prochaine échéance", visible_from_f: "Visible à partir de",
    time_f: "Heure", every: "Tous les", freq_daily: "jour(s)", freq_weekly: "semaine(s)",
    freq_monthly: "mois", freq_yearly: "an(s)", after_done: "après achèvement",
    lead_f: "Afficher x jours avant l'échéance (vide = le jour même)",
    period_f: "Période", week: "Semaine", month: "Mois", priority_f: "Priorité",
    prio_none: "Aucune", prio_low: "Basse", prio_med: "Moyenne", prio_high: "Haute",
    prio5: ["Très haute", "Haute", "Moyenne", "Basse", "Très basse"],
    loc_f: "Rappeler seulement", loc_any: "partout", loc_inside: "dans", loc_outside: "hors de",
    assigned_f: "Assignée à", nobody: "Personne", rotate_f: "Alterner", rotate_start_f: "Commencer par",
    rec: (n, u) => n === 1 ? ({ d: "quotidien", w: "hebdomadaire", m: "mensuel", y: "annuel" })[u] : (u === "w" ? `toutes les ${n} semaines` : `tous les ${n} ${({ d: "jours", m: "mois", y: "ans" })[u]}`),
    rec_in: (n, u) => u === "y" ? `${n} an${n > 1 ? "s" : ""}` : `${n} ${({ d: "j", w: "sem", m: "mois" })[u]}`,
    subtasks_f: "Sous-tâches", add_subtask: "Ajouter une sous-tâche…", list_name_f: "Nom de la liste",
    delete_task_confirm: "Supprimer cette tâche ?", no_lists: "Pas encore de listes.", empty: "Rien à faire 🎉",
    edit_list: "Modifier la liste", delete_list_confirm: "Supprimer cette liste et toutes ses tâches ?",
    show_filters: "Afficher les filtres", manage_lists: "Modifier les listes",
    clear_done: "Effacer les terminées", clear_done_confirm: "Supprimer toutes les tâches terminées ?",
    reset_filters: "Réinitialiser les filtres",
    type_simple: "Unique", type_scheduled: "Récurrente (plan fixe)",
    type_after: "Récurrente (après achèvement)", type_period: "Tâche hebdo/mensuelle",
    error: "Better ToDo est injoignable. L'intégration est-elle installée ?",
    tags_f: "Tags", tags_ph: "séparés,par,virgules", reminders_f: "Rappels",
    rem_0: "à l'échéance", rem_min: (n) => `${n} min avant`, rem_h: (n) => `${n} h avant`,
    rem_d: (n) => `${n} j avant`, add_reminder: "+ rappel", overdue_repeat_f: "Rappeler tant qu'en retard", or_off: "non", or_minutes: "min", or_hours: "heure(s)", or_days: "jour(s)",
    sort_f: "Tri", sort_smart: "Automatique", sort_manual: "Manuel", sort_due: "Échéance",
    sort_prio: "Priorité", sort_title: "Titre", sort_person: "Personne",
    due_soon: (n) => `Dues uniquement (+${n} j)`, due_soon_t: "Dues uniquement",
    due_lead_f: "Préavis d'échéance (jours)", horizon_f: "À venir : horizon (jours, vide = toutes)", end_f: "Fin (optionnel)",
    until_f: "Date de fin", max_occ_f: "Répétitions max.",
    monthly_day: (d) => `le ${d}`, monthly_last: "le dernier jour",
    monthly_nth: (n, wd) => `le ${n}e ${wd}`, monthly_nth_last: (wd) => `le dernier ${wd}`,
    confirm_done: (t) => `Terminer « ${t} » ?`,
    logged_in: "Utilisateur connecté", logged_in_un: "Utilisateur connecté + non assignées", mode_day: "à jour fixe", mode_last: "le dernier jour du mois",
    mode_nth: "le n-ième jour de semaine", day_f: "Jour (1–31)", month_f: "Mois", nth_last: "dernier",
    auto_hint: "vide = automatique selon la règle",
    menu_t: "Menu", error_g: "Erreur", compact_t: "Compact", colorful_t: "Multicolore",
    confirm_t: "Confirmer avant de terminer", max_height_f: "Hauteur max. (px)",
    empty_all_hint: "vide = toutes",
    move_up: "Monter", move_down: "Descendre", close: "Fermer",
    hidden_hint: "Masquée hors du mode édition (« Masquer la carte si vide » est activé).",
    grp_display: "Affichage", grp_filters: "Filtres", grp_badges: "Badges sur les tâches",
    grp_behavior: "Comportement", grp_advanced: "Avancé",
    hide_before_t: "Masquer jusqu'à l'heure prévue", hide_empty_t: "Masquer la carte si vide", allow_edit_t: "Autoriser la modification", allow_skip_t: "Autoriser le saut", allow_delete_t: "Autoriser la suppression", css_f: "CSS personnalisé",
    css_hint: "Appliqué dans la carte, noms de classes dans le README",
    b_due: "Échéance / statut", b_person: "Personne", b_rec: "Récurrence", b_streak: "Série / oublis",
    months_f: "Mois actifs", task_id_t: "ID", copied: "Copié",
    outdated: "Better ToDo a été mis à jour – rechargez la page pour obtenir la nouvelle carte.", reload: "Recharger",
    grp_sync: "Filtres partagés", sync_group_f: "Groupe de synchronisation", sync_group_hint: "Les cartes portant le même nom de groupe partagent leurs filtres sur tous les appareils (vide = désactivé)",
    sync_person_t: "Partager aussi le filtre de personne", filters_only_t: "Barre de filtres uniquement (sans tâches)",
  },
  es: {
    wd: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
    today: "vence hoy", overdue_d: (n) => `${n} d de retraso`, days_left: (n) => `quedan ${n} d`,
    overdue_on: (d) => `vencida desde el ${d}`, due_on: (d) => `vence el ${d}`,
    times_due: (n) => `${n}× pendiente`, streak_w: (n) => `racha de ${n} sem`, streak_m: (n) => `racha de ${n} meses`,
    missed_w: (n) => `${n} sem sin hacer`, missed_m: (n) => `${n} meses sin hacer`,
    skipped: "omitida", done: "Hecho", edit: "Editar", skip: "Omitir",
    delete: "Eliminar", new_task: "Nueva tarea", new_list: "Nueva lista", save: "Guardar", cancel: "Cancelar",
    complete_one: "Completar 1×", complete_all: (n) => `Completar todas (${n})`,
    show_done: "Mostrar completadas", show_upcoming: "Mostrar próximas", all_persons: "Todos",
    title_f: "Título", list_f: "Lista", type_f: "Tipo", notes_f: "Notas",
    due_f: "Fecha límite", first_due_f: "Primera / próxima fecha", visible_from_f: "Visible desde",
    time_f: "Hora", every: "Cada", freq_daily: "día(s)", freq_weekly: "semana(s)",
    freq_monthly: "mes(es)", freq_yearly: "año(s)", after_done: "tras completar",
    lead_f: "Mostrar días antes del vencimiento (vacío = el mismo día)",
    period_f: "Período", week: "Semana", month: "Mes", priority_f: "Prioridad",
    prio_none: "Ninguna", prio_low: "Baja", prio_med: "Media", prio_high: "Alta",
    prio5: ["Máxima", "Alta", "Media", "Baja", "Mínima"],
    loc_f: "Recordar solo", loc_any: "en cualquier lugar", loc_inside: "dentro de", loc_outside: "fuera de",
    assigned_f: "Asignada a", nobody: "Nadie", rotate_f: "Rotar", rotate_start_f: "Empezar con",
    rec: (n, u) => n === 1 ? ({ d: "diaria", w: "semanal", m: "mensual", y: "anual" })[u] : `cada ${n} ${({ d: "días", w: "semanas", m: "meses", y: "años" })[u]}`,
    rec_in: (n, u) => `${n} ${({ d: "d", w: "sem", m: n > 1 ? "meses" : "mes", y: n > 1 ? "años" : "año" })[u]}`,
    subtasks_f: "Subtareas", add_subtask: "Añadir subtarea…", list_name_f: "Nombre de la lista",
    delete_task_confirm: "¿Eliminar esta tarea?", no_lists: "Aún no hay listas.", empty: "Nada que hacer 🎉",
    edit_list: "Editar lista", delete_list_confirm: "¿Eliminar esta lista y todas sus tareas?",
    show_filters: "Mostrar filtros", manage_lists: "Editar listas",
    clear_done: "Borrar completadas", clear_done_confirm: "¿Eliminar todas las tareas completadas?",
    reset_filters: "Restablecer filtros",
    type_simple: "Única", type_scheduled: "Recurrente (plan fijo)",
    type_after: "Recurrente (tras completar)", type_period: "Tarea semanal/mensual",
    error: "Better ToDo no responde. ¿Está instalada la integración?",
    tags_f: "Etiquetas", tags_ph: "separadas,por,comas", reminders_f: "Recordatorios",
    rem_0: "al vencer", rem_min: (n) => `${n} min antes`, rem_h: (n) => `${n} h antes`,
    rem_d: (n) => `${n} d antes`, add_reminder: "+ recordatorio", overdue_repeat_f: "Repetir mientras esté vencida", or_off: "no", or_minutes: "min", or_hours: "hora(s)", or_days: "día(s)",
    sort_f: "Orden", sort_smart: "Automático", sort_manual: "Manual", sort_due: "Vencimiento",
    sort_prio: "Prioridad", sort_title: "Título", sort_person: "Persona",
    due_soon: (n) => `Solo vencimientos (+${n} d)`, due_soon_t: "Solo vencimientos",
    due_lead_f: "Antelación de vencimiento (días)", horizon_f: "Próximas: horizonte (días, vacío = todas)", end_f: "Fin (opcional)",
    until_f: "Fecha final", max_occ_f: "Repeticiones máx.",
    monthly_day: (d) => `el día ${d}`, monthly_last: "el último día",
    monthly_nth: (n, wd) => `el ${n}º ${wd}`, monthly_nth_last: (wd) => `el último ${wd}`,
    confirm_done: (t) => `¿Completar "${t}"?`,
    logged_in: "Usuario conectado", logged_in_un: "Usuario conectado + sin asignar", mode_day: "en un día fijo", mode_last: "el último día del mes",
    mode_nth: "el n-ésimo día de la semana", day_f: "Día (1–31)", month_f: "Mes", nth_last: "último",
    auto_hint: "vacío = automático según la regla",
    menu_t: "Menú", error_g: "Error", compact_t: "Compacto", colorful_t: "Multicolor",
    confirm_t: "Confirmar antes de completar", max_height_f: "Altura máx. (px)",
    empty_all_hint: "vacío = todas",
    move_up: "Subir", move_down: "Bajar", close: "Cerrar",
    hidden_hint: "Oculta fuera del modo de edición («Ocultar tarjeta si está vacía» está activado).",
    grp_display: "Visualización", grp_filters: "Filtros", grp_badges: "Insignias en las tareas",
    grp_behavior: "Comportamiento", grp_advanced: "Avanzado",
    hide_before_t: "Ocultar hasta la hora de vencimiento", hide_empty_t: "Ocultar tarjeta si está vacía", allow_edit_t: "Permitir editar", allow_skip_t: "Permitir omitir", allow_delete_t: "Permitir eliminar", css_f: "CSS personalizado",
    css_hint: "Se aplica dentro de la tarjeta, nombres de clase en el README",
    b_due: "Vencimiento / estado", b_person: "Persona", b_rec: "Recurrencia", b_streak: "Racha / fallos",
    months_f: "Meses activos", task_id_t: "ID", copied: "Copiado",
    outdated: "Better ToDo se ha actualizado: recarga la página para obtener la nueva tarjeta.", reload: "Recargar",
    grp_sync: "Filtros compartidos", sync_group_f: "Grupo de sincronización", sync_group_hint: "Las tarjetas con el mismo nombre de grupo comparten sus filtros en todos los dispositivos (vacío = desactivado)",
    sync_person_t: "Compartir también el filtro de persona", filters_only_t: "Solo barra de filtros (sin tareas)",
  },
  it: {
    wd: ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"],
    today: "scade oggi", overdue_d: (n) => `${n} g di ritardo`, days_left: (n) => `${n} g rimasti`,
    overdue_on: (d) => `in ritardo dal ${d}`, due_on: (d) => `scade il ${d}`,
    times_due: (n) => `${n}× in scadenza`, streak_w: (n) => `serie di ${n} sett`, streak_m: (n) => `serie di ${n} mesi`,
    missed_w: (n) => `${n} sett saltate`, missed_m: (n) => `${n} mesi saltati`,
    skipped: "saltata", done: "Fatto", edit: "Modifica", skip: "Salta",
    delete: "Elimina", new_task: "Nuova attività", new_list: "Nuova lista", save: "Salva", cancel: "Annulla",
    complete_one: "Completa 1×", complete_all: (n) => `Completa tutte (${n})`,
    show_done: "Mostra completate", show_upcoming: "Mostra future", all_persons: "Tutti",
    title_f: "Titolo", list_f: "Lista", type_f: "Tipo", notes_f: "Note",
    due_f: "Scadenza", first_due_f: "Prima / prossima scadenza", visible_from_f: "Visibile dal",
    time_f: "Ora", every: "Ogni", freq_daily: "giorno/i", freq_weekly: "settimana/e",
    freq_monthly: "mese/i", freq_yearly: "anno/i", after_done: "dopo il completamento",
    lead_f: "Mostra giorni prima della scadenza (vuoto = il giorno stesso)",
    period_f: "Periodo", week: "Settimana", month: "Mese", priority_f: "Priorità",
    prio_none: "Nessuna", prio_low: "Bassa", prio_med: "Media", prio_high: "Alta",
    prio5: ["Massima", "Alta", "Media", "Bassa", "Minima"],
    loc_f: "Ricorda solo", loc_any: "ovunque", loc_inside: "dentro", loc_outside: "fuori da",
    assigned_f: "Assegnata a", nobody: "Nessuno", rotate_f: "Ruota", rotate_start_f: "Inizia con",
    rec: (n, u) => n === 1 ? ({ d: "giornaliera", w: "settimanale", m: "mensile", y: "annuale" })[u] : `ogni ${n} ${({ d: "giorni", w: "settimane", m: "mesi", y: "anni" })[u]}`,
    rec_in: (n, u) => `${n} ${({ d: "g", w: "sett", m: n > 1 ? "mesi" : "mese", y: n > 1 ? "anni" : "anno" })[u]}`,
    subtasks_f: "Sottoattività", add_subtask: "Aggiungi sottoattività…", list_name_f: "Nome lista",
    delete_task_confirm: "Eliminare questa attività?", no_lists: "Ancora nessuna lista.", empty: "Niente da fare 🎉",
    edit_list: "Modifica lista", delete_list_confirm: "Eliminare questa lista e tutte le sue attività?",
    show_filters: "Mostra filtri", manage_lists: "Modifica liste",
    clear_done: "Rimuovi completate", clear_done_confirm: "Eliminare tutte le attività completate?",
    reset_filters: "Reimposta filtri",
    type_simple: "Singola", type_scheduled: "Ricorrente (piano fisso)",
    type_after: "Ricorrente (dopo completamento)", type_period: "Attività settimanale/mensile",
    error: "Better ToDo non raggiungibile. L'integrazione è installata?",
    tags_f: "Tag", tags_ph: "separati,da,virgole", reminders_f: "Promemoria",
    rem_0: "alla scadenza", rem_min: (n) => `${n} min prima`, rem_h: (n) => `${n} h prima`,
    rem_d: (n) => `${n} g prima`, add_reminder: "+ promemoria", overdue_repeat_f: "Ripeti finché in ritardo", or_off: "no", or_minutes: "min", or_hours: "ora/e", or_days: "giorno/i",
    sort_f: "Ordinamento", sort_smart: "Automatico", sort_manual: "Manuale", sort_due: "Scadenza",
    sort_prio: "Priorità", sort_title: "Titolo", sort_person: "Persona",
    due_soon: (n) => `Solo in scadenza (+${n} g)`, due_soon_t: "Solo in scadenza",
    due_lead_f: "Anticipo scadenza (giorni)", horizon_f: "Future: orizzonte (giorni, vuoto = tutte)", end_f: "Fine (opzionale)",
    until_f: "Data finale", max_occ_f: "Ripetizioni max",
    monthly_day: (d) => `il giorno ${d}`, monthly_last: "l'ultimo giorno",
    monthly_nth: (n, wd) => `il ${n}º ${wd}`, monthly_nth_last: (wd) => `l'ultimo ${wd}`,
    confirm_done: (t) => `Completare "${t}"?`,
    logged_in: "Utente connesso", logged_in_un: "Utente connesso + non assegnate", mode_day: "in un giorno fisso", mode_last: "l'ultimo giorno del mese",
    mode_nth: "l'n-esimo giorno della settimana", day_f: "Giorno (1–31)", month_f: "Mese", nth_last: "ultimo",
    auto_hint: "vuoto = automatico dalla regola",
    menu_t: "Menu", error_g: "Errore", compact_t: "Compatto", colorful_t: "Multicolore",
    confirm_t: "Conferma prima di completare", max_height_f: "Altezza max (px)",
    empty_all_hint: "vuoto = tutte",
    move_up: "Sposta su", move_down: "Sposta giù", close: "Chiudi",
    hidden_hint: "Nascosta fuori dalla modalità di modifica («Nascondi la scheda se vuota» è attivo).",
    grp_display: "Visualizzazione", grp_filters: "Filtri", grp_badges: "Badge sulle attività",
    grp_behavior: "Comportamento", grp_advanced: "Avanzate",
    hide_before_t: "Nascondi fino all'ora di scadenza", hide_empty_t: "Nascondi la scheda se vuota", allow_edit_t: "Consenti modifica", allow_skip_t: "Consenti salto", allow_delete_t: "Consenti eliminazione", css_f: "CSS personalizzato",
    css_hint: "Applicato dentro la scheda, nomi delle classi nel README",
    b_due: "Scadenza / stato", b_person: "Persona", b_rec: "Ricorrenza", b_streak: "Serie / mancate",
    months_f: "Mesi attivi", task_id_t: "ID", copied: "Copiato",
    outdated: "Better ToDo è stato aggiornato: ricarica la pagina per ottenere la nuova scheda.", reload: "Ricarica",
    grp_sync: "Filtri condivisi", sync_group_f: "Gruppo di sincronizzazione", sync_group_hint: "Le schede con lo stesso nome di gruppo condividono i filtri su tutti i dispositivi (vuoto = disattivato)",
    sync_person_t: "Condividi anche il filtro persona", filters_only_t: "Solo barra dei filtri (senza attività)",
  },
  nl: {
    wd: ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"],
    today: "vandaag", overdue_d: (n) => `${n} d te laat`, days_left: (n) => `nog ${n} d`,
    overdue_on: (d) => `te laat sinds ${d}`, due_on: (d) => `vervalt ${d}`,
    times_due: (n) => `${n}× verschuldigd`, streak_w: (n) => `reeks van ${n} wk`, streak_m: (n) => `reeks van ${n} mnd`,
    missed_w: (n) => `${n} wk gemist`, missed_m: (n) => `${n} mnd gemist`,
    skipped: "overgeslagen", done: "Klaar", edit: "Bewerken", skip: "Overslaan",
    delete: "Verwijderen", new_task: "Nieuwe taak", new_list: "Nieuwe lijst", save: "Opslaan", cancel: "Annuleren",
    complete_one: "1× afronden", complete_all: (n) => `Alle ${n} afronden`,
    show_done: "Voltooide tonen", show_upcoming: "Komende tonen", all_persons: "Iedereen",
    title_f: "Titel", list_f: "Lijst", type_f: "Type", notes_f: "Notities",
    due_f: "Vervaldatum", first_due_f: "Eerste / volgende vervaldatum", visible_from_f: "Zichtbaar vanaf",
    time_f: "Tijd", every: "Elke", freq_daily: "dag(en)", freq_weekly: "week/weken",
    freq_monthly: "maand(en)", freq_yearly: "jaar/jaren", after_done: "na afronden",
    lead_f: "Dagen vóór vervaldatum tonen (leeg = op de dag zelf)",
    period_f: "Periode", week: "Week", month: "Maand", priority_f: "Prioriteit",
    prio_none: "Geen", prio_low: "Laag", prio_med: "Middel", prio_high: "Hoog",
    prio5: ["Hoogste", "Hoog", "Middel", "Laag", "Laagste"],
    loc_f: "Alleen herinneren", loc_any: "overal", loc_inside: "binnen", loc_outside: "buiten",
    assigned_f: "Toegewezen aan", nobody: "Niemand", rotate_f: "Rouleren", rotate_start_f: "Beginnen met",
    rec: (n, u) => n === 1 ? ({ d: "dagelijks", w: "wekelijks", m: "maandelijks", y: "jaarlijks" })[u] : `elke ${n} ${({ d: "dagen", w: "weken", m: "maanden", y: "jaar" })[u]}`,
    rec_in: (n, u) => `${n} ${({ d: "d", w: "wk", m: "mnd", y: "jr" })[u]}`,
    subtasks_f: "Subtaken", add_subtask: "Subtaak toevoegen…", list_name_f: "Lijstnaam",
    delete_task_confirm: "Deze taak verwijderen?", no_lists: "Nog geen lijsten.", empty: "Niets te doen 🎉",
    edit_list: "Lijst bewerken", delete_list_confirm: "Deze lijst en al haar taken verwijderen?",
    show_filters: "Filters tonen", manage_lists: "Lijsten bewerken",
    clear_done: "Voltooide opruimen", clear_done_confirm: "Alle voltooide taken verwijderen?",
    reset_filters: "Filters herstellen",
    type_simple: "Eenmalig", type_scheduled: "Terugkerend (vast schema)",
    type_after: "Terugkerend (na afronden)", type_period: "Week-/maandtaak",
    error: "Better ToDo is niet bereikbaar. Is de integratie geïnstalleerd?",
    tags_f: "Tags", tags_ph: "komma,gescheiden", reminders_f: "Herinneringen",
    rem_0: "op vervalmoment", rem_min: (n) => `${n} min eerder`, rem_h: (n) => `${n} u eerder`,
    rem_d: (n) => `${n} d eerder`, add_reminder: "+ herinnering", overdue_repeat_f: "Herhalen zolang te laat", or_off: "uit", or_minutes: "min", or_hours: "uur", or_days: "dag(en)",
    sort_f: "Sortering", sort_smart: "Automatisch", sort_manual: "Handmatig", sort_due: "Vervaldatum",
    sort_prio: "Prioriteit", sort_title: "Titel", sort_person: "Persoon",
    due_soon: (n) => `Alleen vervallende (+${n} d)`, due_soon_t: "Alleen vervallende",
    due_lead_f: "Vervaldatum-voorlooptijd (dagen)", horizon_f: "Komende: horizon (dagen, leeg = alle)", end_f: "Einde (optioneel)",
    until_f: "Einddatum", max_occ_f: "Max. herhalingen",
    monthly_day: (d) => `op dag ${d}`, monthly_last: "op de laatste dag",
    monthly_nth: (n, wd) => `op de ${n}e ${wd}`, monthly_nth_last: (wd) => `op de laatste ${wd}`,
    confirm_done: (t) => `"${t}" afronden?`,
    logged_in: "Ingelogde gebruiker", logged_in_un: "Ingelogde gebruiker + niet toegewezen", mode_day: "op een vaste dag", mode_last: "op de laatste dag van de maand",
    mode_nth: "op de n-de weekdag", day_f: "Dag (1–31)", month_f: "Maand", nth_last: "laatste",
    auto_hint: "leeg = automatisch volgens regel",
    menu_t: "Menu", error_g: "Fout", compact_t: "Compact", colorful_t: "Meerkleurig",
    confirm_t: "Bevestigen vóór afronden", max_height_f: "Max. hoogte (px)",
    empty_all_hint: "leeg = alle",
    move_up: "Omhoog", move_down: "Omlaag", close: "Sluiten",
    hidden_hint: "Verborgen buiten de bewerkmodus (\"Kaart verbergen als leeg\" staat aan).",
    grp_display: "Weergave", grp_filters: "Filters", grp_badges: "Badges bij taken",
    grp_behavior: "Gedrag", grp_advanced: "Geavanceerd",
    hide_before_t: "Verbergen tot vervaltijd", hide_empty_t: "Kaart verbergen als leeg", allow_edit_t: "Bewerken toestaan", allow_skip_t: "Overslaan toestaan", allow_delete_t: "Verwijderen toestaan", css_f: "Eigen CSS",
    css_hint: "Werkt binnen de kaart, klassenamen in de README",
    b_due: "Vervaldatum / status", b_person: "Persoon", b_rec: "Herhaling", b_streak: "Reeks / gemist",
    months_f: "Actieve maanden", task_id_t: "ID", copied: "Gekopieerd",
    outdated: "Better ToDo is bijgewerkt – herlaad de pagina voor de nieuwe kaart.", reload: "Herladen",
    grp_sync: "Gedeelde filters", sync_group_f: "Synchronisatiegroep", sync_group_hint: "Kaarten met dezelfde groepsnaam delen hun filters op alle apparaten (leeg = uit)",
    sync_person_t: "Ook het persoonsfilter delen", filters_only_t: "Alleen filterbalk (geen taken)",
  },
  pl: {
    wd: ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"],
    today: "termin dziś", overdue_d: (n) => `${n} dni po terminie`, days_left: (n) => `zostało ${n} dni`,
    overdue_on: (d) => `zaległe od ${d}`, due_on: (d) => `termin ${d}`,
    times_due: (n) => `${n}× zaległe`, streak_w: (n) => `seria ${n} tyg`, streak_m: (n) => `seria ${n} mies`,
    missed_w: (n) => `${n} tyg pominięte`, missed_m: (n) => `${n} mies pominięte`,
    skipped: "pominięte", done: "Gotowe", edit: "Edytuj", skip: "Pomiń",
    delete: "Usuń", new_task: "Nowe zadanie", new_list: "Nowa lista", save: "Zapisz", cancel: "Anuluj",
    complete_one: "Ukończ 1×", complete_all: (n) => `Ukończ wszystkie (${n})`,
    show_done: "Pokaż ukończone", show_upcoming: "Pokaż nadchodzące", all_persons: "Wszyscy",
    title_f: "Tytuł", list_f: "Lista", type_f: "Typ", notes_f: "Notatki",
    due_f: "Termin", first_due_f: "Pierwszy / następny termin", visible_from_f: "Widoczne od",
    time_f: "Godzina", every: "Co", freq_daily: "dzień/dni", freq_weekly: "tydzień/tygodnie",
    freq_monthly: "miesiąc(e)", freq_yearly: "rok/lata", after_done: "po ukończeniu",
    lead_f: "Pokaż dni przed terminem (puste = w dniu terminu)",
    period_f: "Okres", week: "Tydzień", month: "Miesiąc", priority_f: "Priorytet",
    prio_none: "Brak", prio_low: "Niski", prio_med: "Średni", prio_high: "Wysoki",
    prio5: ["Najwyższy", "Wysoki", "Średni", "Niski", "Najniższy"],
    loc_f: "Przypominaj tylko", loc_any: "wszędzie", loc_inside: "w strefie", loc_outside: "poza strefą",
    assigned_f: "Przypisane do", nobody: "Nikt", rotate_f: "Rotacja", rotate_start_f: "Zacznij od",
    rec: (n, u) => n === 1 ? ({ d: "codziennie", w: "co tydzień", m: "co miesiąc", y: "co rok" })[u] : `co ${n} ${({ d: "dni", w: "tyg.", m: "mies.", y: "lat" })[u]}`,
    rec_in: (n, u) => `${n} ${({ d: "dni", w: "tyg.", m: "mies.", y: "lat" })[u]}`,
    subtasks_f: "Podzadania", add_subtask: "Dodaj podzadanie…", list_name_f: "Nazwa listy",
    delete_task_confirm: "Usunąć to zadanie?", no_lists: "Brak list.", empty: "Nic do zrobienia 🎉",
    edit_list: "Edytuj listę", delete_list_confirm: "Usunąć tę listę i wszystkie jej zadania?",
    show_filters: "Pokaż filtry", manage_lists: "Edytuj listy",
    clear_done: "Wyczyść ukończone", clear_done_confirm: "Usunąć wszystkie ukończone zadania?",
    reset_filters: "Resetuj filtry",
    type_simple: "Jednorazowe", type_scheduled: "Cykliczne (stały plan)",
    type_after: "Cykliczne (po ukończeniu)", type_period: "Zadanie tygodniowe/miesięczne",
    error: "Better ToDo jest niedostępne. Czy integracja jest zainstalowana?",
    tags_f: "Tagi", tags_ph: "oddzielone,przecinkami", reminders_f: "Przypomnienia",
    rem_0: "w terminie", rem_min: (n) => `${n} min przed`, rem_h: (n) => `${n} godz przed`,
    rem_d: (n) => `${n} dni przed`, add_reminder: "+ przypomnienie", overdue_repeat_f: "Powtarzaj, gdy zaległe", or_off: "nie", or_minutes: "min", or_hours: "godz.", or_days: "dni",
    sort_f: "Sortowanie", sort_smart: "Automatyczne", sort_manual: "Ręczne", sort_due: "Termin",
    sort_prio: "Priorytet", sort_title: "Tytuł", sort_person: "Osoba",
    due_soon: (n) => `Tylko z terminem (+${n} dni)`, due_soon_t: "Tylko z terminem",
    due_lead_f: "Wyprzedzenie terminu (dni)", horizon_f: "Nadchodzące: horyzont (dni, puste = wszystkie)", end_f: "Koniec (opcjonalnie)",
    until_f: "Data końcowa", max_occ_f: "Maks. powtórzeń",
    monthly_day: (d) => `${d}. dnia`, monthly_last: "ostatniego dnia",
    monthly_nth: (n, wd) => `${n}. ${wd}`, monthly_nth_last: (wd) => `ostatni ${wd}`,
    confirm_done: (t) => `Ukończyć „${t}"?`,
    logged_in: "Zalogowany użytkownik", logged_in_un: "Zalogowany użytkownik + nieprzypisane", mode_day: "w stały dzień", mode_last: "ostatniego dnia miesiąca",
    mode_nth: "w n-ty dzień tygodnia", day_f: "Dzień (1–31)", month_f: "Miesiąc", nth_last: "ostatni",
    auto_hint: "puste = automatycznie z reguły",
    menu_t: "Menu", error_g: "Błąd", compact_t: "Kompaktowy", colorful_t: "Wielokolorowy",
    confirm_t: "Potwierdź przed ukończeniem", max_height_f: "Maks. wysokość (px)",
    empty_all_hint: "puste = wszystkie",
    move_up: "Przenieś w górę", move_down: "Przenieś w dół", close: "Zamknij",
    hidden_hint: "Ukryta poza trybem edycji („Ukryj kartę, gdy pusta” jest włączone).",
    grp_display: "Wyświetlanie", grp_filters: "Filtry", grp_badges: "Odznaki przy zadaniach",
    grp_behavior: "Zachowanie", grp_advanced: "Zaawansowane",
    hide_before_t: "Ukryj do godziny terminu", hide_empty_t: "Ukryj kartę, gdy pusta", allow_edit_t: "Zezwól na edycję", allow_skip_t: "Zezwól na pomijanie", allow_delete_t: "Zezwól na usuwanie", css_f: "Własny CSS",
    css_hint: "Działa wewnątrz karty, nazwy klas w README",
    b_due: "Termin / status", b_person: "Osoba", b_rec: "Powtarzanie", b_streak: "Seria / pominięcia",
    months_f: "Aktywne miesiące", task_id_t: "ID", copied: "Skopiowano",
    outdated: "Better ToDo został zaktualizowany – odśwież stronę, aby pobrać nową kartę.", reload: "Odśwież",
    grp_sync: "Wspólne filtry", sync_group_f: "Grupa synchronizacji", sync_group_hint: "Karty z tą samą nazwą grupy współdzielą filtry na wszystkich urządzeniach (puste = wyłączone)",
    sync_person_t: "Udostępniaj także filtr osoby", filters_only_t: "Tylko pasek filtrów (bez zadań)",
  },
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

// Order-independent serialization for config comparison: HA may reorder or
// re-wrap config objects when echoing them back to the editor.
const canonJson = (v) => {
  const canon = (x) => Array.isArray(x)
    ? x.map(canon)
    : x && typeof x === "object"
      ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])]))
      : x;
  return JSON.stringify(canon(v));
};

const STATE_RANK = {
  overdue: 0, due: 1, period_open: 2, open: 3, period_skipped: 4,
  upcoming: 5, hidden: 5, done: 6, period_done: 6,
};

// Card filter override -> key in the backend's shared filter group.
const SYNC_KEYS = {
  showDone: "show_completed", showUpcoming: "show_upcoming", dueSoon: "due_soon",
  tags: "tags", sort: "sort", person: "person",
};

const REMINDER_PRESETS = [0, 30, 60, 120, 1440, 2880, 10080];

function remLabel(t, minutes) {
  if (minutes === 0) return t.rem_0;
  if (minutes < 60) return t.rem_min(minutes);
  if (minutes < 1440) return t.rem_h(Math.round(minutes / 60));
  return t.rem_d(Math.round(minutes / 1440));
}

const toIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function nextRuleDate(s, todayIso) {
  // First occurrence (>= today) matching a schedule rule — mirrors engine.py.
  // `todayIso` is today in the HA timezone so the result matches the backend
  // even when the browser is in a different timezone.
  const today = todayIso ? new Date(todayIso + "T00:00:00") : new Date();
  today.setHours(0, 0, 0, 0);
  // Active months restriction (none = every month).
  const okM = (d) => !(s.months && s.months.length) || s.months.includes(d.getMonth() + 1);
  const clampDay = (y, m, day) => {
    const last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(day, last));
  };
  const nthDate = (y, m, n, wd) => {
    if (n === -1) {
      const last = new Date(y, m + 1, 0);
      const diff = (((last.getDay() + 6) % 7) - wd + 7) % 7;
      return new Date(y, m, last.getDate() - diff);
    }
    const first = new Date(y, m, 1);
    const off = (wd - ((first.getDay() + 6) % 7) + 7) % 7;
    return new Date(y, m, 1 + off + (n - 1) * 7);
  };
  if (s.freq === "weekly") {
    const wds = s.weekdays && s.weekdays.length ? s.weekdays : [(today.getDay() + 6) % 7];
    for (let i = 0; i < 400; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      if (wds.includes((d.getDay() + 6) % 7) && okM(d)) return d;
    }
  }
  if (s.freq === "monthly") {
    for (let k = 0; k < 24; k++) {
      const probe = new Date(today.getFullYear(), today.getMonth() + k, 1);
      const y = probe.getFullYear();
      const m = probe.getMonth();
      let d;
      if (s.nth) d = nthDate(y, m, s.nth.n, s.nth.weekday);
      else if (s.day === "last") d = new Date(y, m + 1, 0);
      else d = clampDay(y, m, Number(s.day) || 1);
      if (d >= today && okM(d)) return d;
    }
  }
  if (s.freq === "yearly") {
    for (let k = 0; k < 3; k++) {
      const y = today.getFullYear() + k;
      const m = (Number(s.month) || today.getMonth() + 1) - 1;
      const d = s.day === "last" ? new Date(y, m + 1, 0) : clampDay(y, m, Number(s.day) || 1);
      if (d >= today) return d;
    }
  }
  // Daily (or fallback): first day from today inside the active months.
  for (let i = 0; i < 400; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    if (okM(d)) return d;
  }
  return today;
}

function pickLang(hass) {
  const lang = (hass?.locale?.language || "en").toLowerCase().slice(0, 2);
  return STR[lang] || STR.en;
}

class BetterTodoCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = null;
    this._error = null;
    this._sub = null;
    this._ui = {
      menu: false, dropdown: false, expanded: null, lists: null, person: null,
      showDone: null, showUpcoming: null, tags: null, dueSoon: null, sort: null,
    };
    this._dialog = null;
    this._dialogEl = null;
    this._drag = null;
    // HA takes hidden cards out of the page unless they ask to stay. A card
    // hidden by hide_when_empty has to keep running to notice new tasks.
    this.connectedWhileHidden = true;
    // Fixed frame, dynamic content: the base style, the user's custom CSS
    // and the content container are created once. Every re-render only
    // replaces the container's innerHTML, so anything third parties (theme
    // tools like card-mod) attach to the shadow root survives updates.
    this._baseStyle = document.createElement("style");
    this._baseStyle.textContent = this._css();
    this._userStyle = document.createElement("style");
    this._root = document.createElement("div");
    this._root.id = "root";
    this.shadowRoot.append(this._baseStyle, this._userStyle, this._root);
    // Delegated listeners are attached ONCE here — the shadow root element
    // survives innerHTML swaps, so attaching them per render would stack
    // duplicate handlers and eventually freeze the page.
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    this.shadowRoot.addEventListener("change", (e) => this._onChange(e));
    this.shadowRoot.addEventListener("dragstart", (e) => this._onDragStart(e));
    this.shadowRoot.addEventListener("dragover", (e) => this._onDragOver(e));
    this.shadowRoot.addEventListener("drop", (e) => this._onDrop(e));
    // A cancelled drag (Esc, drop outside) must not leave stale drag state
    // behind — a later unrelated drop would otherwise trigger a reorder.
    this.shadowRoot.addEventListener("dragend", () => { this._drag = null; });
  }

  setConfig(config) {
    this._config = {
      title: null, lists: null, tags: null, assigned: "all", sort: "smart",
      show_menu: true, show_add: true, allow_edit: true, allow_skip: true, allow_delete: true, show_completed: false, show_upcoming: false,
      compact: false, max_height: null, confirm_complete: false, due_soon_days: 7, due_soon: false, hide_before_due_time: false,
      upcoming_days: null,
      sync_group: null, sync_person: false, filters_only: false,
      colorful: true, hide_when_empty: false, css: null,
      // Per-badge toggles — every badge the card knows, all on by default.
      show_due: true, show_priority: true, show_subtasks: true, show_tags: true,
      show_person: true, show_reminder: true, show_recurrence: true, show_streak: true,
      ...config,
    };
    this._userStyle.textContent = typeof this._config.css === "string" ? this._config.css : "";
    if (this._data) this._render();
  }

  _show(key) { return this._config[key] !== false; }

  static getStubConfig() {
    return { show_menu: true, show_add: true };
  }

  static getConfigElement() {
    return document.createElement("better-todo-card-editor");
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._connect();
  }

  // HA sets preview=true on every card in dashboard edit mode (and in the
  // card editor). It is assigned after the card already rendered, so the
  // change has to trigger a render itself — otherwise a card hidden via
  // hide_when_empty stays a collapsed, near-invisible strip in edit mode.
  get preview() { return !!this._preview; }
  set preview(v) {
    v = !!v;
    if (v === this._preview) return;
    this._preview = v;
    if (this._data || this._error) this._render();
  }

  connectedCallback() {
    if (this._hass && !this._sub) this._connect();
    // A reminder tapped while this view is already open only changes the URL.
    if (!this._onLocation) {
      this._onLocation = () => this._maybeOpenDeepLink();
      window.addEventListener("location-changed", this._onLocation);
      window.addEventListener("popstate", this._onLocation);
    }
    // Re-render when the (HA-timezone) day changes so due/overdue badges and
    // the "due soon" filter stay correct on a display left open overnight,
    // and when a task held back by hide_before_due_time becomes due.
    if (!this._dayTimer) {
      this._dayTimer = setInterval(() => {
        if (this._lastTimeKey && this._timeKey() !== this._lastTimeKey && !this._dialog) this._render();
      }, 10000);
    }
  }

  disconnectedCallback() {
    if (this._sub) { this._sub.then((u) => u()).catch(() => {}); this._sub = null; }
    if (this._retryTimer) { clearTimeout(this._retryTimer); this._retryTimer = null; }
    if (this._dayTimer) { clearInterval(this._dayTimer); this._dayTimer = null; }
    if (this._onLocation) {
      window.removeEventListener("location-changed", this._onLocation);
      window.removeEventListener("popstate", this._onLocation);
      this._onLocation = null;
    }
  }

  get t() { return pickLang(this._hass); }

  // Fail closed: without user info the admin-only buttons stay hidden — the
  // backend enforces the permission anyway, this only avoids dead buttons.
  get _admin() { return this._hass?.user?.is_admin === true; }

  _todayIso() {
    // "Today" in the HA timezone — the backend computes all due logic there,
    // so a browser in another timezone must not disagree. The formatter is
    // cached: constructing Intl.DateTimeFormat is expensive and this runs
    // per task per render.
    try {
      const tz = this._hass?.config?.time_zone;
      if (!this._dayFmt || this._dayFmtTz !== tz) {
        this._dayFmt = new Intl.DateTimeFormat("en-CA", {
          timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
        });
        this._dayFmtTz = tz;
      }
      return this._dayFmt.format(new Date());
    } catch {
      return toIso(new Date());
    }
  }

  _nowTime() {
    // "HH:MM" in the HA timezone, like _todayIso().
    const opts = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    try {
      const tz = this._hass?.config?.time_zone;
      if (!this._clockFmt || this._clockFmtTz !== tz) {
        this._clockFmt = new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: tz });
        this._clockFmtTz = tz;
      }
      return this._clockFmt.format(new Date());
    } catch {
      return new Date().toLocaleTimeString("en-GB", opts);
    }
  }

  // hide_before_due_time: the task has a due time that is still ahead.
  _beforeDueTime(task) {
    const due = task.computed?.due;
    if (!this._config.hide_before_due_time || !task.due_time || !due) return false;
    const today = this._todayIso();
    return due > today || (due === today && task.due_time > this._nowTime());
  }

  // Changes whenever passing time alone changes what the card shows.
  _timeKey() {
    const waiting = (this._data?.tasks || []).filter((task) => this._beforeDueTime(task));
    return [this._todayIso(), ...waiting.map((task) => task.id)].join("|");
  }

  async _connect() {
    if (this._connecting) return;
    this._connecting = true;
    try {
      // subscribe pushes the initial state itself — no separate get_data,
      // so there is no gap between fetch and subscribe.
      const sub = this._hass.connection.subscribeMessage(
        (data) => {
          this._data = data;
          this._error = null;
          this._render();
          this._maybeOpenDeepLink();
        },
        { type: "better_todo/subscribe" }
      );
      await sub;
      if (!this.isConnected) {
        // Detached while connecting (view switch): don't leak the subscription.
        sub.then((u) => u()).catch(() => {});
        return;
      }
      this._sub = sub;
      this._error = null;
      this._retryDelay = null;
      this._maybeOpenDeepLink(); // data may arrive before the card is attached
    } catch (e) {
      this._error = e;
      this._scheduleRetry();
    } finally {
      this._connecting = false;
      this._render();
    }
  }

  // Tapping a reminder opens the dashboard with ?bt_task=<id>. The first card
  // takes the id out of the URL and shows the task, so the other cards stay
  // quiet and the next tap on the same task works again.
  _maybeOpenDeepLink() {
    if (!this._data || this._dialog || !this.isConnected || this.closest("[hidden]") || this.preview) return;
    const url = new URL(window.location.href);
    const taskId = url.searchParams.get("bt_task");
    if (!taskId) return;
    const task = this._task(taskId);
    url.searchParams.delete("bt_task");
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    if (task) this._openViewDialog(task); // otherwise deleted meanwhile
  }

  _scheduleRetry() {
    // A failed first load (e.g. dashboard opens while HA is still starting)
    // must not be permanent — retry with backoff while the card is visible.
    if (this._retryTimer || !this.isConnected) return;
    this._retryDelay = Math.min(30000, (this._retryDelay || 1500) * 2);
    this._retryTimer = setTimeout(() => {
      this._retryTimer = null;
      if (this.isConnected && !this._sub) this._connect();
    }, this._retryDelay);
  }

  async _ws(msg) {
    try {
      return await this._hass.callWS(msg);
    } catch (e) {
      alert(e.message || this.t.error_g);
      throw e;
    }
  }

  _wsBg(msg) {
    // Fire-and-forget mutation: the error is already alerted in _ws; swallow
    // the rejection so it doesn't surface as an unhandled promise rejection.
    this._ws(msg).catch(() => {});
  }

  // ------------------------------------------------------------- helpers

  _feature(name) { return !!this._data?.features?.[name]; }

  // Session filters live in this._ui (null = follow the card config). With
  // a sync_group the same overrides are kept by the backend instead and are
  // shared by every card of the group on every device. The list chips always
  // stay per card; the person filter only joins in with sync_person.
  _group() {
    const g = this._config.sync_group;
    return typeof g === "string" && g.trim() ? g.trim() : null;
  }

  _synced(key) {
    return !!SYNC_KEYS[key] && !!this._group()
      && (key !== "person" || this._config.sync_person === true);
  }

  _ov(key) {
    if (!this._synced(key)) return this._ui[key];
    const v = this._data?.filter_groups?.[this._group()]?.[SYNC_KEYS[key]];
    return v === undefined ? null : v;
  }

  _setOv(changes) {
    const shared = {};
    for (const [key, value] of Object.entries(changes)) {
      if (this._synced(key)) shared[SYNC_KEYS[key]] = value;
      else this._ui[key] = value;
    }
    if (Object.keys(shared).length && this._data) {
      // Optimistic: apply locally right away, the backend push confirms it.
      const group = this._group();
      const groups = { ...(this._data.filter_groups || {}) };
      const next = { ...(groups[group] || {}) };
      for (const [k, v] of Object.entries(shared)) {
        if (v === null) delete next[k];
        else next[k] = v;
      }
      groups[group] = next;
      this._data.filter_groups = groups;
      this._wsBg({ type: "better_todo/set_filters", group, filters: shared });
    }
    this._render();
  }

  _person(entityId) { return (this._data?.persons || []).find((p) => p.entity_id === entityId); }

  _zone(entityId) { return (this._data?.zones || []).find((z) => z.entity_id === entityId); }

  // Priority labels follow the configured level count (3 or 5); a stored
  // value outside that range still renders ("P4") instead of an empty badge.
  _prioLevels() { return this._data?.priority_levels === 5 ? 5 : 3; }

  _prioLabel(p) {
    const t = this.t;
    const labels = this._prioLevels() === 5 ? t.prio5 : [t.prio_high, t.prio_med, t.prio_low];
    return labels[p - 1] || `P${p}`;
  }

  _myPerson() {
    const uid = this._hass?.user?.id;
    return (this._data?.persons || []).find((p) => p.user_id === uid) || null;
  }

  _activeLists() {
    const all = this._data?.lists || [];
    let filtered = all;
    if (this._config.lists && this._config.lists.length) {
      filtered = all.filter((l) => this._config.lists.includes(l.id) || this._config.lists.includes(l.name));
    }
    if (this._ui.lists) filtered = filtered.filter((l) => this._ui.lists.includes(l.id));
    return filtered;
  }

  _personFilter() {
    const ov = this._ov("person");
    const raw = ov !== null ? ov : (this._config.assigned || "all");
    if (raw === "me") return this._myPerson()?.entity_id || "all";
    // "me+<id>" keeps the or-unassigned semantics in one token; with no
    // matching person entity only unassigned tasks pass.
    if (raw === "me_unassigned") return "me+" + (this._myPerson()?.entity_id || "");
    return raw;
  }

  _matchesPerson(task, personFilter) {
    if (!personFilter || personFilter === "all") return true;
    const assigned = task.assigned_to || [];
    if (personFilter.startsWith("me+")) {
      return !assigned.length || assigned.includes(personFilter.slice(3));
    }
    return assigned.includes(personFilter);
  }

  _showDone() { return this._ov("showDone") ?? !!this._config.show_completed; }
  _showUpcoming() { return this._ov("showUpcoming") ?? !!this._config.show_upcoming; }
  _dueSoon() { return this._ov("dueSoon") ?? !!this._config.due_soon; }
  // Horizon for the show-upcoming reveal: it only caps what the toggle adds
  // on top — tasks visible through their own lead window are untouched, and
  // tasks without a due date cannot be measured, so they always reveal.
  _upcomingWithin(task) {
    const days = this._config.upcoming_days;
    if (days == null) return true;
    return !task.computed?.due || this._dueWithin(task, days);
  }
  // null = no tag filter; a session override of [] clears a configured default.
  _tagFilter() {
    const tags = this._ov("tags") ?? this._config.tags;
    return Array.isArray(tags) && tags.length ? tags : null;
  }
  _sortMode() { return this._ov("sort") ?? this._config.sort ?? "smart"; }

  _monthShort(m) {
    return new Date(2000, m - 1, 1).toLocaleDateString(this._hass?.locale?.language || "en", { month: "short" });
  }

  _monthsLabel(months) {
    // Compact "Apr–Aug" / "Sep–Mar" ranges; a Dec→Jan run is joined.
    if (!months || !months.length || months.length >= 12) return "";
    const set = new Set(months.map(Number));
    let start = 1;
    if (set.has(12) && set.has(1)) while (set.has(start) && start <= 12) start++;
    const runs = [];
    let run = null;
    for (let i = 0; i < 12; i++) {
      const m = ((start - 1 + i) % 12) + 1;
      if (set.has(m)) { if (!run) run = [m, m]; else run[1] = m; }
      else if (run) { runs.push(run); run = null; }
    }
    if (run) runs.push(run);
    return runs.map(([a, b]) => a === b ? this._monthShort(a) : `${this._monthShort(a)}–${this._monthShort(b)}`).join(", ");
  }

  _recurLabel(task) {
    const t = this.t;
    if (task.type === "scheduled") {
      const s = task.schedule || {};
      const u = { daily: "d", weekly: "w", monthly: "m", yearly: "y" }[s.freq] || "m";
      const months = this._monthsLabel(s.months);
      return t.rec(Number(s.interval) || 1, u) + (months ? ` · ${months}` : "");
    }
    const iv = task.interval || {};
    const u = { days: "d", weeks: "w", months: "m", years: "y" }[iv.unit] || "w";
    const months = this._monthsLabel(iv.months);
    return `${t.rec_in(Number(iv.value) || 1, u)} ${t.after_done}` + (months ? ` · ${months}` : "");
  }

  _knownTags() {
    // Every tag in the data set, regardless of visibility — used to offer
    // existing tags for reuse in the task dialog.
    const tags = new Set();
    for (const task of this._data?.tasks || []) (task.tags || []).forEach((x) => tags.add(x));
    return [...tags].sort();
  }

  _filtersActive() {
    return !!this._ui.lists || Object.keys(SYNC_KEYS).some((key) => {
      const v = this._ov(key);
      return v !== null && v !== undefined;
    });
  }

  // Visibility by state, before the person, tag and "due only" filters.
  _stateVisible(task) {
    const s = task.computed?.state;
    const revealed = () => this._showUpcoming() && this._upcomingWithin(task);
    if (s === "done") return this._showDone();
    if (s === "hidden" || this._beforeDueTime(task)) return revealed();
    if (s === "upcoming") return task.computed.visible || revealed();
    return true;
  }

  _allTags() {
    // Same visibility rules as _visibleTasks, minus the tag filter itself:
    // chips only offer tags the current view can actually match. Selected
    // tags stay listed so they can be deselected.
    const personFilter = this._personFilter();
    const activeIds = this._activeLists().map((l) => l.id);
    const tags = new Set(this._tagFilter() || []);
    for (const task of this._data?.tasks || []) {
      if (!activeIds.includes(task.list_id)) continue;
      if (!this._stateVisible(task)) continue;
      if (!this._matchesPerson(task, personFilter)) continue;
      if (this._dueSoon() && !this._dueWithin(task, this._config.due_soon_days ?? 7)) continue;
      (task.tags || []).forEach((x) => tags.add(x));
    }
    return [...tags].sort();
  }

  _dueWithin(task, days) {
    const c = task.computed || {};
    if (["overdue", "due", "period_open"].includes(c.state)) return true;
    if (!c.due) return false;
    // Pure date-string comparison in the HA timezone — no ms division, so
    // DST transitions and browser-timezone offsets cannot skew the window.
    const limit = new Date(this._todayIso() + "T12:00:00Z");
    limit.setUTCDate(limit.getUTCDate() + (Number(days) || 0));
    return c.due <= limit.toISOString().slice(0, 10);
  }

  _visibleTasks(listId) {
    const personFilter = this._personFilter();
    const tagFilter = this._tagFilter();
    const sort = this._sortMode();
    let tasks = (this._data?.tasks || [])
      .filter((t) => t.list_id === listId)
      .filter((t) => this._stateVisible(t))
      .filter((t) => this._matchesPerson(t, personFilter));
    if (tagFilter && tagFilter.length) {
      tasks = tasks.filter((t) => (t.tags || []).some((x) => tagFilter.includes(x)));
    }
    if (this._dueSoon()) {
      tasks = tasks.filter((t) => this._dueWithin(t, this._config.due_soon_days ?? 7));
    }
    const doneRank = (t) => (["done", "period_done"].includes(t.computed?.state) ? 1 : 0);
    return tasks.sort((a, b) => {
      const dr = doneRank(a) - doneRank(b);
      if (dr !== 0) return dr;
      if (sort === "manual") return (a.order || 0) - (b.order || 0);
      if (sort === "due") return (a.computed?.due || "9999") < (b.computed?.due || "9999") ? -1 : 1;
      if (sort === "priority") return (a.priority || 99) - (b.priority || 99);
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "person") {
        const pa = this._person((a.assigned_to || [])[0])?.name || "zzz";
        const pb = this._person((b.assigned_to || [])[0])?.name || "zzz";
        return pa.localeCompare(pb);
      }
      const r = (STATE_RANK[a.computed?.state] ?? 3) - (STATE_RANK[b.computed?.state] ?? 3);
      if (r !== 0) return r;
      const pa = a.priority || 99, pb = b.priority || 99;
      if (pa !== pb) return pa - pb;
      const da = a.computed?.due || "9999", db = b.computed?.due || "9999";
      if (da !== db) return da < db ? -1 : 1;
      return (a.order || 0) - (b.order || 0);
    });
  }

  // ------------------------------------------------------------- render

  _render() {
    // The dialog lives next to the frame in the shadow root, so the frame
    // can be re-rendered while a dialog is open — pushes from the backend
    // (e.g. a list reorder, also from another card) then show up right
    // away underneath. The lists dialog mirrors the same data and is
    // refreshed in place; the task dialog keeps its draft untouched.
    this._lastTimeKey = this._timeKey();
    const t = this.t;
    let body;
    if (this._error) {
      body = `<div class="empty">${esc(t.error)}</div>`;
    } else if (!this._data) {
      body = `<div class="empty">…</div>`;
    } else {
      body = this._renderBody();
    }
    // overflow-y:auto also turns overflow-x into auto, and the task rows
    // reach 8px into the card padding (hover background) — without the
    // explicit overflow-x:hidden that alone draws a horizontal scrollbar.
    // The negative margin keeps that hover overhang inside the clip box.
    const maxH = this._config.max_height ? `style="max-height:${Number(this._config.max_height)}px;overflow-y:auto;overflow-x:hidden;margin:0 -8px;padding:0 8px"` : "";
    // The backend reports its version with every push. A mismatch means the
    // browser still runs an older card from before an update — the page was
    // simply never reloaded (a HA restart only reconnects the websocket).
    const stale = !!this._data?.version && this._data.version !== CARD_VERSION;
    const banner = stale ? `<div class="update-hint">${esc(t.outdated)}
        <button class="btn small" data-action="reload">${esc(t.reload)}</button></div>` : "";
    // filters_only: a pure control card for a sync group — header and filter
    // bar, no task list. Errors and the loading state still show.
    const only = this._filtersOnly();
    this._root.innerHTML = `<ha-card class="${this._config.compact ? "compact" : ""}${this._config.colorful === false ? " mono" : ""}">
        ${banner}${this._renderHeader()}
        ${only ? "" : `<div class="body" ${maxH}>${body}</div>`}
      </ha-card>`;
    // hide_when_empty: only the "nothing to do" state hides the card —
    // errors, loading and "no lists yet" stay visible because the user has
    // to act on them. The editor preview never hides, so the option can be
    // toggled without the card vanishing from the editor.
    const hide = !!this._config.hide_when_empty && !this._error && !!this._data && this._empty && !this.preview && !only;
    this._setHidden(hide);
    if (this._dialog?.kind === "lists" && this._dialogEl?.open) this._renderManageLists();
    if (this._dialog?.kind === "view" && this._dialogEl?.open) this._renderViewDialog();
  }

  _filtersOnly() { return !!this._config.filters_only && !!this._data && !this._error; }

  _setHidden(hide) {
    if (this._hiddenState === hide) return;
    this._hiddenState = hide;
    this.hidden = hide;
    // HA's card wrapper listens for this and collapses the grid slot.
    this.dispatchEvent(new Event("card-visibility-changed", { bubbles: true, composed: true }));
  }

  _renderHeader() {
    const t = this.t;
    if (!this._data) return "";
    const title = this._config.title;
    if (this._filtersOnly()) {
      const reset = this._filtersActive()
        ? `<button class="icon-btn" data-action="dd-reset" title="${esc(t.reset_filters)}">↺</button>` : "";
      const head = title || reset ? `<div class="head">
        <div class="head-title">${title ? esc(title) : ""}</div>
        <div class="head-actions">${reset}</div>
      </div>` : "";
      return head + this._renderMenu();
    }
    if (!title && !this._config.show_add && !this._config.show_menu) return "";
    return `<div class="head">
      <div class="head-title">${title ? esc(title) : ""}</div>
      <div class="head-actions">
        ${this._config.show_add ? `<button class="icon-btn" data-action="add" title="${esc(t.new_task)}">+</button>` : ""}
        ${this._config.show_menu ? `<div class="menu-anchor">
          <button class="icon-btn ${this._ui.dropdown ? "active" : ""}" data-action="menu" title="${esc(t.menu_t)}">☰</button>
          ${this._ui.dropdown ? `<div class="dropdown">
            <button class="dd-item" data-action="dd-filters">${this._ui.menu ? "✓ " : ""}${esc(t.show_filters)}</button>
            <button class="dd-item" data-action="dd-lists">${esc(t.manage_lists)}</button>
            ${this._admin ? `<button class="dd-item" data-action="dd-clear">${esc(t.clear_done)}</button>` : ""}
            ${this._filtersActive() ? `<button class="dd-item" data-action="dd-reset">${esc(t.reset_filters)}</button>` : ""}
          </div>` : ""}
        </div>` : ""}
      </div>
    </div>${this._ui.menu ? this._renderMenu() : ""}`;
  }

  _renderMenu() {
    const t = this.t;
    // Only lists the card config permits: a chip for a config-excluded list
    // would toggle filter state that can never become visible.
    let all = this._data.lists || [];
    if (this._config.lists && this._config.lists.length) {
      all = all.filter((l) => this._config.lists.includes(l.id) || this._config.lists.includes(l.name));
    }
    const active = this._activeLists().map((l) => l.id);
    const personFilter = this._personFilter();
    const persons = this._data.persons || [];
    const tags = this._feature("tags") ? this._allTags() : [];
    const selTags = this._tagFilter() || [];
    const sort = this._sortMode();
    // The filter-bar-only card has no task list of its own: the per-card
    // list chips would do nothing there, and neither would a person filter
    // that is not shared.
    const only = this._filtersOnly();
    const personSelect = this._feature("assignment") && persons.length && (!only || this._synced("person"));
    return `<div class="menu${only ? " solo" : ""}">
      ${only ? "" : `<div class="chips">
        ${all.map((l) => `<button class="chip ${active.includes(l.id) ? "on" : ""}" data-action="toggle-list" data-id="${esc(l.id)}">${esc(l.name)}</button>`).join("")}
        <button class="chip ghost" data-action="add-list">+ ${esc(t.new_list)}</button>
      </div>`}
      ${tags.length ? `<div class="chips">
        ${tags.map((x) => `<button class="chip tagchip ${selTags.includes(x) ? "on" : ""}" data-action="toggle-tag" data-id="${esc(x)}">#${esc(x)}</button>`).join("")}
      </div>` : ""}
      <div class="menu-row selects">
        ${personSelect ? `<select data-action="person-filter">
          <option value="all" ${personFilter === "all" ? "selected" : ""}>${esc(t.all_persons)}</option>
          <option value="me_unassigned" ${personFilter.startsWith("me+") ? "selected" : ""}>${esc(t.logged_in_un)}</option>
          ${persons.map((p) => `<option value="${esc(p.entity_id)}" ${personFilter === p.entity_id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
        </select>` : ""}
        <select data-action="sort">
          ${[["smart", t.sort_smart], ["manual", t.sort_manual], ["due", t.sort_due], ["priority", t.sort_prio], ["title", t.sort_title], ["person", t.sort_person]]
            .map(([v, label]) => `<option value="${v}" ${sort === v ? "selected" : ""}>${esc(t.sort_f)}: ${esc(label)}</option>`).join("")}
        </select>
      </div>
      <div class="menu-row toggles">
        <label><input type="checkbox" data-action="show-done" ${this._showDone() ? "checked" : ""}> ${esc(t.show_done)}</label>
        <label><input type="checkbox" data-action="show-upcoming" ${this._showUpcoming() ? "checked" : ""}> ${esc(t.show_upcoming)}</label>
        <label><input type="checkbox" data-action="due-soon" ${this._dueSoon() ? "checked" : ""}> ${esc(t.due_soon(this._config.due_soon_days ?? 7))}</label>
      </div>
    </div>`;
  }

  _renderBody() {
    const t = this.t;
    const lists = this._activeLists();
    this._empty = false;
    if (!(this._data.lists || []).length) {
      return `<div class="empty">${esc(t.no_lists)}<br><br><button class="btn" data-action="add-list">+ ${esc(t.new_list)}</button></div>`;
    }
    const multi = lists.length > 1;
    let html = "";
    let any = false;
    for (const list of lists) {
      const tasks = this._visibleTasks(list.id);
      if (!tasks.length && multi) continue;
      any = any || tasks.length > 0;
      html += `<div class="list-block" data-list="${esc(list.id)}">`;
      if (multi) html += `<div class="list-head">${esc(list.name)}</div>`;
      html += tasks.map((task) => this._renderTask(task)).join("");
      html += `</div>`;
    }
    if (!any) {
      const hint = this.preview && this._config.hide_when_empty
        ? `<div class="empty-hint">${esc(t.hidden_hint)}</div>` : "";
      html += `<div class="empty">${esc(t.empty)}${hint}</div>`;
    }
    this._empty = !any;
    return html;
  }

  _badges(task) {
    const t = this.t;
    const c = task.computed || {};
    const s = c.state;
    const doneish = s === "done" || s === "period_done";
    const badges = [];
    const timeSuffix = task.due_time ? ` · ${esc(this._fmtTime(task.due_time))}` : "";

    if (this._show("show_due")) {
      if (s === "overdue" && c.due_count > 1) badges.push(`<span class="badge err">${esc(t.times_due(c.due_count))}</span>`);
      if (s === "overdue") {
        const far = c.due && c.days_overdue > LONG_RANGE_DAYS;
        badges.push(`<span class="badge err">${esc(far ? t.overdue_on(this._fmtDate(c.due)) : t.overdue_d(c.days_overdue))}</span>`);
      }
      if (s === "due") badges.push(`<span class="badge warn">${esc(t.today)}${timeSuffix}</span>`);
      if (s === "open" && c.days_left !== undefined) {
        const cls = c.days_left <= 7 ? "warn" : "";
        const far = c.due && c.days_left > LONG_RANGE_DAYS;
        badges.push(`<span class="badge ${cls}">${esc(far ? t.due_on(this._fmtDate(c.due)) : t.days_left(c.days_left))}${timeSuffix}</span>`);
      }
      if ((s === "upcoming" || s === "hidden") && (c.due || c.visible_from)) {
        badges.push(`<span class="badge dim">${esc(this._fmtDate(c.due || c.visible_from))}${timeSuffix}</span>`);
      }
    }
    if (task.type === "period" && this._show("show_streak")) {
      const wk = (c.period || task.period) === "week";
      if (c.streak > 0) badges.push(`<span class="badge ok">🔥 ${esc(wk ? t.streak_w(c.streak) : t.streak_m(c.streak))}</span>`);
      if (c.misses > 0 && !doneish) badges.push(`<span class="badge err">${esc(wk ? t.missed_w(c.misses) : t.missed_m(c.misses))}</span>`);
      if (s === "period_skipped") badges.push(`<span class="badge dim">${esc(t.skipped)}</span>`);
    }
    if (this._feature("priorities") && this._show("show_priority") && task.priority) {
      badges.push(`<span class="badge prio p${task.priority}">${esc(this._prioLabel(task.priority))}</span>`);
    }
    if (this._feature("subtasks") && this._show("show_subtasks") && (task.subtasks || []).length) {
      const done = task.subtasks.filter((x) => x.done).length;
      badges.push(`<span class="badge dim">☑ ${done}/${task.subtasks.length}</span>`);
    }
    if (this._feature("tags") && this._show("show_tags")) {
      for (const tag of task.tags || []) badges.push(`<span class="badge tag">#${esc(tag)}</span>`);
    }
    if (this._feature("assignment") && this._show("show_person")) {
      for (const pid of task.assigned_to || []) {
        const p = this._person(pid);
        if (p) badges.push(`<span class="badge person">${esc(p.name)}${task.rotation ? " ⟳" : ""}</span>`);
      }
    }
    if ((task.reminders || []).length && this._show("show_reminder")) {
      const zone = task.location?.zone ? this._zone(task.location.zone) : null;
      badges.push(`<span class="badge dim">🔔${zone ? ` 📍 ${esc(zone.name)}` : ""}</span>`);
    }
    const recurring = task.type === "scheduled" || task.type === "after_completion";
    if (recurring && this._show("show_recurrence")) badges.push(`<span class="badge dim">🔁 ${esc(this._recurLabel(task))}</span>`);
    return badges;
  }

  _renderTask(task) {
    const t = this.t;
    const s = task.computed?.state;
    const doneish = s === "done" || s === "period_done";
    const expanded = this._ui.expanded === task.id;
    const badges = this._badges(task);
    const draggable = this._sortMode() === "manual" && !doneish;
    return `<div class="task ${doneish ? "done" : ""} ${s === "overdue" ? "overdue" : ""}" data-id="${esc(task.id)}" data-list="${esc(task.list_id)}" ${draggable ? 'draggable="true"' : ""}>
      <div class="row" data-action="expand" data-id="${esc(task.id)}">
        ${draggable ? `<span class="grip">⋮⋮</span>` : ""}
        <button class="check ${doneish ? "checked" : ""}" data-action="complete" data-id="${esc(task.id)}" aria-label="${esc(t.done)}">${doneish ? "✓" : ""}</button>
        <div class="task-main">
          <div class="task-title">${esc(task.title)}</div>
          ${badges.length ? `<div class="badges">${badges.join("")}</div>` : ""}
        </div>
      </div>
      ${expanded ? this._renderDetails(task) : ""}
    </div>`;
  }

  _renderDetails(task) {
    const t = this.t;
    const subtasks = this._feature("subtasks") ? (task.subtasks || []) : [];
    const recurring = task.type !== "simple";
    const c = this._config;
    // Read-only displays (wall tablets, kids' views) can switch each per-task
    // action off; the click handler re-checks so hidden actions stay inert.
    const actions = [
      c.allow_edit !== false ? `<button class="btn" data-action="edit" data-id="${esc(task.id)}">${esc(t.edit)}</button>` : "",
      recurring && c.allow_skip !== false ? `<button class="btn" data-action="skip" data-id="${esc(task.id)}">${esc(t.skip)}</button>` : "",
      c.allow_delete !== false ? `<button class="btn danger" data-action="del-task" data-id="${esc(task.id)}">${esc(t.delete)}</button>` : "",
    ].filter(Boolean);
    return `<div class="details">
      ${task.notes ? `<div class="notes">${esc(task.notes)}</div>` : ""}
      ${subtasks.length ? `<div class="subtasks">${subtasks
        .map((st) => `<label class="subtask"><input type="checkbox" data-action="subtask" data-id="${esc(task.id)}" data-sub="${esc(st.id)}" ${st.done ? "checked" : ""}> <span class="${st.done ? "st-done" : ""}">${esc(st.title)}</span></label>`)
        .join("")}</div>` : ""}
      ${actions.length ? `<div class="actions">${actions.join("")}</div>` : ""}
    </div>`;
  }

  // A plain location.reload() is not enough: the frontend service worker can
  // answer with a cached copy of the card even though the Lovelace resource
  // now carries a new ?v=, because the query string is not part of the match.
  // That is why only Ctrl+F5 (which bypasses the worker) used to help. Evict
  // every cached entry for this file first, then reload normally.
  async _reloadCard() {
    try {
      for (const key of await caches.keys()) {
        const cache = await caches.open(key);
        for (const req of await cache.keys()) {
          if (req.url.includes(CARD_FILE)) await cache.delete(req);
        }
      }
    } catch (e) {
      // No cache API, or storage blocked — fall through, the reload may still work.
      console.warn("better-todo: could not clear the card cache", e);
    }
    location.reload();
  }

  _fmtDate(iso) {
    if (!iso) return "";
    try {
      // The year is only spelled out when it is not the current one: "1 May"
      // for this year, "1 May 2028" for anything else — a date years away must
      // never read like it is just around the corner.
      const opts = { day: "numeric", month: "short" };
      if (iso.slice(0, 4) !== this._todayIso().slice(0, 4)) opts.year = "numeric";
      return new Date(iso + "T00:00:00").toLocaleDateString(this._hass?.locale?.language || "en", opts);
    } catch { return iso; }
  }

  // A stored "HH:MM" in the clock format of the user's HA profile
  // (locale.time_format: "language" | "system" | "12" | "24").
  _fmtTime(hhmm) {
    if (!hhmm) return "";
    const [h, m] = String(hhmm).split(":").map(Number);
    if (!Number.isInteger(h) || !Number.isInteger(m)) return hhmm;
    const mode = this._hass?.locale?.time_format || "language";
    const lang = mode === "system" ? undefined : (this._hass?.locale?.language || "en");
    const key = `${mode}|${lang}`;
    try {
      // cached: constructing Intl.DateTimeFormat is expensive and this runs
      // for every task with a due time on every render
      if (this._timeFmtKey !== key) {
        // Like HA itself: 12 h as "2:30 PM", 24 h with two-digit hours "09:05".
        const amPm = mode === "12" || (mode !== "24"
          && /h1[12]/.test(new Intl.DateTimeFormat(lang, { hour: "numeric" }).resolvedOptions().hourCycle || ""));
        this._timeFmt = new Intl.DateTimeFormat(lang, {
          hour: amPm ? "numeric" : "2-digit", minute: "2-digit", hourCycle: amPm ? "h12" : "h23",
        });
        this._timeFmtKey = key;
      }
      return this._timeFmt.format(new Date(2000, 0, 1, h, m));
    } catch { return hhmm; }
  }

  // ------------------------------------------------------------- events

  _onClick(e) {
    const el = e.target.closest("[data-action]");
    if (this._ui.dropdown && !e.target.closest(".menu-anchor")) {
      this._ui.dropdown = false;
      this._render();
    }
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id;
    if (action === "subtask") return;
    e.stopPropagation();
    if (action === "reload") { this._reloadCard(); }
    else if (action === "menu") { this._ui.dropdown = !this._ui.dropdown; this._render(); }
    else if (action === "dd-filters") { this._ui.menu = !this._ui.menu; this._ui.dropdown = false; this._render(); }
    else if (action === "dd-lists") { this._ui.dropdown = false; this._render(); this._openManageLists(); }
    else if (action === "dd-clear") {
      this._ui.dropdown = false;
      this._render();
      if (confirm(this.t.clear_done_confirm)) {
        this._wsBg({ type: "better_todo/clear_completed", list_ids: this._activeLists().map((l) => l.id) });
      }
    }
    else if (action === "dd-reset") {
      Object.assign(this._ui, { lists: null, dropdown: false });
      this._setOv({
        person: null, tags: null, dueSoon: null, sort: null,
        showDone: null, showUpcoming: null,
      });
    }
    else if (action === "toggle-list") this._toggleListFilter(id);
    else if (action === "toggle-tag") this._toggleTagFilter(id);
    else if (action === "add") {
      // Without any list a task cannot exist — offer creating a list first.
      if ((this._data?.lists || []).length) this._openTaskDialog(null);
      else this._openListDialog(null);
    }
    else if (action === "add-list") this._openListDialog(null);
    else if (action === "expand") { this._ui.expanded = this._ui.expanded === id ? null : id; this._render(); }
    else if (action === "complete") this._complete(id);
    else if (action === "edit") { if (this._config.allow_edit !== false) this._openTaskDialog(this._task(id)); }
    else if (action === "skip") { if (this._config.allow_skip !== false) this._wsBg({ type: "better_todo/skip_task", task_id: id }); }
    else if (action === "del-task") {
      if (this._config.allow_delete !== false && confirm(this.t.delete_task_confirm)) this._wsBg({ type: "better_todo/delete_task", task_id: id });
    }
  }

  _onChange(e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    if (action === "subtask") {
      this._wsBg({ type: "better_todo/toggle_subtask", task_id: el.dataset.id, subtask_id: el.dataset.sub, done: el.checked });
    } else if (action === "person-filter") this._setOv({ person: el.value });
    else if (action === "sort") this._setOv({ sort: el.value });
    else if (action === "show-done") this._setOv({ showDone: el.checked });
    else if (action === "show-upcoming") this._setOv({ showUpcoming: el.checked });
    else if (action === "due-soon") this._setOv({ dueSoon: el.checked });
  }

  _onDragStart(e) {
    const row = e.target.closest?.(".task[draggable]");
    if (!row) return;
    this._drag = { id: row.dataset.id, listId: row.dataset.list };
    e.dataTransfer.effectAllowed = "move";
  }

  _onDragOver(e) {
    if (!this._drag) return;
    const row = e.target.closest?.(".task");
    if (!row || row.dataset.list !== this._drag.listId) return;
    // Done rows sit at the visual bottom regardless of their stored order —
    // dropping onto them would splice at a position that contradicts what
    // the user sees, so they are not valid drop targets.
    const target = this._task(row.dataset.id);
    if (target && ["done", "period_done"].includes(target.computed?.state)) return;
    e.preventDefault();
  }

  _onDrop(e) {
    if (!this._drag) return;
    const row = e.target.closest?.(".task");
    const drag = this._drag;
    this._drag = null;
    if (!row || row.dataset.list !== drag.listId || row.dataset.id === drag.id) return;
    const target = this._task(row.dataset.id);
    if (target && ["done", "period_done"].includes(target.computed?.state)) return;
    e.preventDefault();
    // Direction of the move comes from the visible rows; the new order is
    // built on the FULL list so filtered-out tasks keep their positions
    // (moving one task must never shuffle hidden ones to the end).
    const visible = this._visibleTasks(drag.listId).map((x) => x.id);
    const vFrom = visible.indexOf(drag.id);
    const vTo = visible.indexOf(row.dataset.id);
    if (vFrom < 0 || vTo < 0) return;
    const full = (this._data.tasks || [])
      .filter((x) => x.list_id === drag.listId)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((x) => x.id)
      .filter((id) => id !== drag.id);
    const targetIdx = full.indexOf(row.dataset.id);
    if (targetIdx < 0) return;
    full.splice(vFrom < vTo ? targetIdx + 1 : targetIdx, 0, drag.id);
    this._wsBg({ type: "better_todo/reorder", list_id: drag.listId, task_ids: full });
  }

  _toggleListFilter(id) {
    const all = (this._data.lists || []).map((l) => l.id);
    let cur = this._ui.lists || this._activeLists().map((l) => l.id);
    cur = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    this._ui.lists = cur.length ? cur : null;
    if (cur.length === all.length) this._ui.lists = null;
    this._render();
  }

  _toggleTagFilter(tag) {
    let cur = this._tagFilter() || [];
    cur = cur.includes(tag) ? cur.filter((x) => x !== tag) : [...cur, tag];
    this._setOv({ tags: cur });
  }

  _task(id) { return (this._data?.tasks || []).find((x) => x.id === id); }

  _complete(id) {
    const task = this._task(id);
    if (!task) return;
    const s = task.computed?.state;
    if (s === "done" || s === "period_done") {
      this._wsBg({ type: "better_todo/uncomplete_task", task_id: id });
      return;
    }
    if (task.type === "scheduled" && (task.computed?.due_count || 0) > 1) {
      this._openChooser(task);
      return;
    }
    if (this._config.confirm_complete && !confirm(this.t.confirm_done(task.title))) return;
    this._wsBg({ type: "better_todo/complete_task", task_id: id, all: true });
  }

  // ------------------------------------------------------------- dialogs

  _showDialog(innerHtml, onWire) {
    const old = this.shadowRoot.querySelector("dialog");
    if (old) old.remove();
    const dlg = document.createElement("dialog");
    dlg.innerHTML = innerHtml;
    this.shadowRoot.appendChild(dlg);
    this._dialogEl = dlg;
    // No backdrop-click close: dialogs only close via their buttons, so a
    // stray click next to the dialog cannot discard unsaved edits.
    // The close event fires async; ignore it if another dialog has been
    // opened in the meantime (close → immediately open follow-up dialog).
    dlg.addEventListener("close", () => {
      // The frame is never wiped any more, so closed dialogs must remove
      // themselves instead of relying on the next render to drop them.
      dlg.remove();
      if (this._dialogEl !== dlg) return;
      this._dialogEl = null;
      if (this._dialog) { this._dialog = null; this._render(); }
      this._maybeOpenDeepLink(); // a reminder tapped while the dialog was open
    });
    onWire(dlg);
    dlg.showModal();
    return dlg;
  }

  _updateDialog(innerHtml, onWire) {
    // Re-render an already open dialog IN PLACE. Recreating the <dialog>
    // for every chip toggle resets the scroll position and (on mobile)
    // re-runs the title autofocus, which pops the keyboard back open each
    // time — the delegated listeners live on the dialog element itself, so
    // an innerHTML swap keeps them wired.
    const dlg = this._dialogEl;
    if (dlg && dlg.isConnected && dlg.open) {
      const scroll = dlg.scrollTop;
      dlg.innerHTML = innerHtml;
      dlg.scrollTop = scroll;
      return dlg;
    }
    return this._showDialog(innerHtml, onWire);
  }

  // Small window for a tapped reminder: complete first, edit only on demand.
  _openViewDialog(task) {
    this._dialog = { kind: "view", id: task.id };
    this._renderViewDialog();
  }

  _renderViewDialog() {
    const task = this._task(this._dialog.id);
    if (!task) { this._dialogEl?.close(); return; } // deleted while open
    const t = this.t;
    const c = this._config;
    const open = !["done", "period_done"].includes(task.computed?.state);
    const badges = this._badges(task);
    const subtasks = this._feature("subtasks") ? (task.subtasks || []) : [];
    const html = `<div class="dlg-title">${esc(task.title)}</div>
       ${badges.length ? `<div class="badges">${badges.join("")}</div>` : ""}
       ${task.notes ? `<div class="notes">${esc(task.notes)}</div>` : ""}
       ${subtasks.length ? `<div class="subtasks">${subtasks
         .map((st) => `<label class="subtask"><input type="checkbox" data-viewsub="${esc(st.id)}" ${st.done ? "checked" : ""}> <span class="${st.done ? "st-done" : ""}">${esc(st.title)}</span></label>`)
         .join("")}</div>` : ""}
       ${open ? `<button class="btn primary view-done" data-x="done" autofocus>✓ ${esc(t.done)}</button>` : ""}
       <div class="dlg-actions">
         ${open && task.type !== "simple" && c.allow_skip !== false ? `<button class="btn" data-x="skip">${esc(t.skip)}</button>` : ""}
         ${c.allow_edit !== false ? `<button class="btn" data-x="edit">${esc(t.edit)}</button>` : ""}
         <button class="btn ghost" data-x="close">${esc(t.close)}</button>
       </div>`;
    this._updateDialog(html, (dlg) => this._wireViewDialog(dlg, task.id));
  }

  _wireViewDialog(dlg, id) {
    dlg.addEventListener("change", (e) => {
      const sub = e.target.dataset?.viewsub;
      if (sub) this._wsBg({ type: "better_todo/toggle_subtask", task_id: id, subtask_id: sub, done: e.target.checked });
    });
    dlg.addEventListener("click", (e) => {
      const x = e.target.closest("[data-x]")?.dataset.x;
      if (!x) return;
      const task = this._task(id);
      dlg.close();
      if (!task) return;
      // No extra confirm_complete question: opening the window and pressing
      // the button already are two deliberate steps.
      if (x === "done") {
        if (task.type === "scheduled" && (task.computed?.due_count || 0) > 1) this._openChooser(task);
        else this._wsBg({ type: "better_todo/complete_task", task_id: id, all: true });
      } else if (x === "skip") this._wsBg({ type: "better_todo/skip_task", task_id: id });
      else if (x === "edit") this._openTaskDialog(task);
    });
  }

  _openChooser(task) {
    const t = this.t;
    const n = task.computed.due_count;
    this._dialog = { kind: "chooser" };
    this._showDialog(
      `<div class="dlg-title">${esc(task.title)} — ${esc(t.times_due(n))}</div>
       <div class="dlg-actions">
         <button class="btn" data-x="one">${esc(t.complete_one)}</button>
         <button class="btn primary" data-x="all">${esc(t.complete_all(n))}</button>
         <button class="btn ghost" data-x="cancel">${esc(t.cancel)}</button>
       </div>`,
      (dlg) => {
        dlg.addEventListener("click", (e) => {
          const b = e.target.closest("[data-x]");
          if (!b) return;
          if (b.dataset.x === "one") this._wsBg({ type: "better_todo/complete_task", task_id: task.id, all: false });
          if (b.dataset.x === "all") this._wsBg({ type: "better_todo/complete_task", task_id: task.id, all: true });
          dlg.close();
        });
      }
    );
  }

  _openListDialog(list) {
    const t = this.t;
    this._dialog = { kind: "list" };
    this._showDialog(
      `<div class="dlg-title">${esc(list ? t.edit_list : t.new_list)}</div>
       <label class="field">${esc(t.list_name_f)}<input type="text" id="lname" value="${esc(list?.name || "")}"></label>
       <div class="dlg-actions">
         <button class="btn primary" data-x="save">${esc(t.save)}</button>
         ${list && this._admin ? `<button class="btn danger" data-x="delete">${esc(t.delete)}</button>` : ""}
         <button class="btn ghost" data-x="cancel">${esc(t.cancel)}</button>
       </div>`,
      (dlg) => {
        dlg.querySelector("#lname").focus();
        dlg.addEventListener("click", async (e) => {
          const b = e.target.closest("[data-x]");
          if (!b) return;
          if (b.dataset.x === "save") {
            const name = dlg.querySelector("#lname").value.trim();
            if (!name) return;
            await this._ws({ type: "better_todo/save_list", list: { ...(list ? { id: list.id } : {}), name } });
          } else if (b.dataset.x === "delete") {
            if (!confirm(t.delete_list_confirm)) return;
            await this._ws({ type: "better_todo/delete_list", list_id: list.id });
          }
          dlg.close();
        });
      }
    );
  }

  _openManageLists() {
    this._dialog = { kind: "lists" };
    this._renderManageLists();
  }

  _renderManageLists() {
    const t = this.t;
    const lists = this._data?.lists || [];
    const html = `<div class="dlg-title">${esc(t.manage_lists)}</div>
       <div class="list-manage">
         ${lists.map((l, i) => `<div class="list-row2" draggable="true" data-lrow="${esc(l.id)}">
           <span class="grip">⋮⋮</span>
           <button class="btn list-row" data-x="edit" data-id="${esc(l.id)}"><span>${esc(l.name)}</span><span class="row-edit">✎</span></button>
           <button class="icon-btn small" data-x="up" data-id="${esc(l.id)}" title="${esc(t.move_up)}" ${i === 0 ? "disabled" : ""}>▲</button>
           <button class="icon-btn small" data-x="down" data-id="${esc(l.id)}" title="${esc(t.move_down)}" ${i === lists.length - 1 ? "disabled" : ""}>▼</button>
         </div>`).join("")}
       </div>
       <div class="dlg-actions">
         <button class="btn" data-x="new">+ ${esc(t.new_list)}</button>
         <button class="btn ghost" data-x="close">${esc(t.close)}</button>
       </div>`;
    this._updateDialog(html, (dlg) => this._wireManageLists(dlg));
  }

  _wireManageLists(dlg) {
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-x]");
      if (!b) return;
      if (b.dataset.x === "edit") {
        const list = (this._data?.lists || []).find((l) => l.id === b.dataset.id);
        dlg.close();
        this._openListDialog(list);
      } else if (b.dataset.x === "up") this._moveList(b.dataset.id, -1);
      else if (b.dataset.x === "down") this._moveList(b.dataset.id, 1);
      else if (b.dataset.x === "new") {
        dlg.close();
        this._openListDialog(null);
      } else {
        dlg.close();
      }
    });
    // Desktop drag&drop on the rows; touch devices use the arrow buttons
    // (HTML5 drag events do not fire on touch input).
    dlg.addEventListener("dragstart", (e) => {
      const row = e.target.closest?.("[data-lrow]");
      if (!row) return;
      this._dragList = row.dataset.lrow;
      e.dataTransfer.effectAllowed = "move";
    });
    dlg.addEventListener("dragover", (e) => {
      if (this._dragList && e.target.closest?.("[data-lrow]")) e.preventDefault();
    });
    dlg.addEventListener("drop", (e) => {
      const row = e.target.closest?.("[data-lrow]");
      const drag = this._dragList;
      this._dragList = null;
      if (!row || !drag || row.dataset.lrow === drag) return;
      e.preventDefault();
      const lists = [...(this._data?.lists || [])];
      const from = lists.findIndex((l) => l.id === drag);
      const to = lists.findIndex((l) => l.id === row.dataset.lrow);
      if (from < 0 || to < 0) return;
      const [item] = lists.splice(from, 1);
      lists.splice(to, 0, item);
      this._applyListOrder(lists);
    });
    dlg.addEventListener("dragend", () => { this._dragList = null; });
  }

  _moveList(id, delta) {
    const lists = [...(this._data?.lists || [])];
    const idx = lists.findIndex((l) => l.id === id);
    const to = idx + delta;
    if (idx < 0 || to < 0 || to >= lists.length) return;
    const [item] = lists.splice(idx, 1);
    lists.splice(to, 0, item);
    this._applyListOrder(lists);
  }

  _applyListOrder(lists) {
    // Optimistic: show the new order immediately; the subscribe push
    // confirms it right after the backend persisted.
    if (this._data) this._data.lists = lists;
    this._renderManageLists();
    this._wsBg({ type: "better_todo/reorder_lists", list_ids: lists.map((l) => l.id) });
  }

  _openTaskDialog(task) {
    const draft = task
      ? JSON.parse(JSON.stringify(task))
      : {
          list_id: this._activeLists()[0]?.id || this._data.lists[0]?.id,
          title: "", notes: "", type: "simple", due_date: null, due_time: null,
          visible_from: null, lead_days: null, priority: null, subtasks: [],
          assigned_to: [], rotation: null, tags: [], reminders: [], overdue_repeat: null,
          location: null,
          schedule: { freq: "monthly", interval: 1 }, interval: { unit: "weeks", value: 1 },
          period: "week",
        };
    // Working state for the location condition (mode "" = no condition).
    draft._locMode = draft.location?.zone ? (draft.location.mode || "inside") : "";
    draft._locZone = draft.location?.zone || (this._data.zones || [])[0]?.entity_id || null;
    if (!Array.isArray(draft.assigned_to)) draft.assigned_to = draft.assigned_to ? [draft.assigned_to] : [];
    // Working state for the assignment UI: _persons is the selected pool
    // (with rotation, assigned_to holds only the current person).
    draft._persons = draft.rotation?.persons ? [...draft.rotation.persons] : [...draft.assigned_to];
    draft._rotate = !!(draft.rotation && (draft.rotation.persons || []).length);
    draft._rotate_start = draft._rotate
      ? draft.rotation.persons[draft.rotation.index || 0] || draft._persons[0]
      : null;
    if (!draft.schedule) draft.schedule = { freq: "monthly", interval: 1 };
    if (!draft.interval) draft.interval = { unit: "weeks", value: 1 };
    if (!draft.period) draft.period = "week";
    // Editable rule fields, prefilled from an existing schedule.
    const s = draft.schedule;
    const now = new Date(this._todayIso() + "T00:00:00");
    draft._mMode = s.nth ? "nth" : (s.day === "last" ? "last" : "day");
    draft._mDay = s.day && s.day !== "last" ? Number(s.day) : now.getDate();
    draft._mNthN = s.nth ? Number(s.nth.n) : 1;
    draft._mNthWd = s.nth ? Number(s.nth.weekday) : (now.getDay() + 6) % 7;
    draft._yMonth = Number(s.month) || now.getMonth() + 1;
    this._dialog = { kind: "task", draft, isNew: !task };
    this._renderTaskDialog();
  }

  _monthsRow(months) {
    // Month chips shared by fixed-schedule and after-completion tasks; the
    // click handler writes to whichever rule the draft's type uses.
    const t = this.t;
    const sel = (months || []).map(Number);
    return `<div class="field">
      <span>${esc(t.months_f)} <span class="hint">(${esc(t.empty_all_hint)})</span></span>
      <div class="chips mo-row">${Array.from({ length: 12 }, (_, i) => i + 1).map((m) =>
        `<button type="button" class="chip ${sel.includes(m) ? "on" : ""}" data-mo="${m}">${esc(this._monthShort(m))}</button>`).join("")}</div>
    </div>`;
  }

  _renderTaskDialog() {
    const t = this.t;
    const d = this._dialog.draft;
    const lists = this._data.lists || [];
    const persons = this._data.persons || [];
    const zones = this._data.zones || [];
    const types = [
      ["simple", t.type_simple],
      ["scheduled", t.type_scheduled],
      ["after_completion", t.type_after],
      ...(this._feature("periods") ? [["period", t.type_period]] : []),
    ];
    const hasDue = d.type !== "period";
    if (d._orUnit === undefined) {
      const m = Number(d.overdue_repeat) || 0;
      d._orUnit = m ? (m % 1440 === 0 ? "d" : m % 60 === 0 ? "h" : "m") : "";
      d._orN = m ? m / ({ d: 1440, h: 60, m: 1 })[d._orUnit] : 1;
    }

    let typeFields = "";
    if (d.type === "simple") {
      typeFields = `
        <div class="field-row2">
          <label class="field grow">${esc(t.due_f)}<input type="date" data-f="due_date" value="${esc(d.due_date || "")}"></label>
          <label class="field">${esc(t.time_f)}<input type="time" data-f="due_time" value="${esc(d.due_time || "")}"></label>
        </div>
        <label class="field">${esc(t.visible_from_f)}<input type="date" data-f="visible_from" value="${esc(d.visible_from || "")}"></label>`;
    } else if (d.type === "scheduled") {
      const freq = d.schedule.freq;
      const weekdaysSel = d.schedule.weekdays || [];
      const lang = this._hass?.locale?.language || "en";
      const monthName = (m) => new Date(2000, m - 1, 1).toLocaleDateString(lang, { month: "long" });
      let ruleFields = "";
      if (freq === "weekly") {
        ruleFields = `<div class="field"><div class="wd-row">${t.wd.map((label, i) =>
          `<label class="wd"><input type="checkbox" data-wd="${i}" ${weekdaysSel.includes(i) ? "checked" : ""}>${esc(label)}</label>`).join("")}</div></div>`;
      } else if (freq === "monthly") {
        ruleFields = `
          <div class="field-row">
            <select data-f="_mMode" data-rebuild="1">
              <option value="day" ${d._mMode === "day" ? "selected" : ""}>${esc(t.mode_day)}</option>
              <option value="last" ${d._mMode === "last" ? "selected" : ""}>${esc(t.mode_last)}</option>
              <option value="nth" ${d._mMode === "nth" ? "selected" : ""}>${esc(t.mode_nth)}</option>
            </select>
            ${d._mMode === "day" ? `<input type="number" min="1" max="31" class="num" data-f="_mDay" value="${esc(d._mDay)}" title="${esc(t.day_f)}">` : ""}
            ${d._mMode === "nth" ? `
              <select data-f="_mNthN">
                ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${d._mNthN === n ? "selected" : ""}>${n}.</option>`).join("")}
                <option value="-1" ${d._mNthN === -1 ? "selected" : ""}>${esc(t.nth_last)}</option>
              </select>
              <select data-f="_mNthWd">
                ${t.wd.map((label, i) => `<option value="${i}" ${d._mNthWd === i ? "selected" : ""}>${esc(label)}</option>`).join("")}
              </select>` : ""}
          </div>`;
      } else if (freq === "yearly") {
        ruleFields = `
          <div class="field-row">
            <span>${esc(t.day_f)}</span>
            <input type="number" min="1" max="31" class="num" data-f="_mDay" value="${esc(d._mDay)}">
            <select data-f="_yMonth">
              ${Array.from({ length: 12 }, (_, i) => i + 1).map((m) =>
                `<option value="${m}" ${d._yMonth === m ? "selected" : ""}>${esc(monthName(m))}</option>`).join("")}
            </select>
          </div>`;
      }
      // Active months: a yearly rule already names its month, so the chips
      // only make sense for daily/weekly/monthly.
      const monthsRow = freq === "yearly" ? "" : this._monthsRow(d.schedule.months);
      typeFields = `
        <div class="field-row">
          <span>${esc(t.every)}</span>
          <input type="number" min="1" class="num" data-f="schedule.interval" value="${esc(d.schedule.interval || 1)}">
          <select data-f="schedule.freq" data-rebuild="1">
            <option value="daily" ${freq === "daily" ? "selected" : ""}>${esc(t.freq_daily)}</option>
            <option value="weekly" ${freq === "weekly" ? "selected" : ""}>${esc(t.freq_weekly)}</option>
            <option value="monthly" ${freq === "monthly" ? "selected" : ""}>${esc(t.freq_monthly)}</option>
            <option value="yearly" ${freq === "yearly" ? "selected" : ""}>${esc(t.freq_yearly)}</option>
          </select>
        </div>
        ${ruleFields}
        ${monthsRow}
        <div class="field-row2">
          <label class="field grow">${esc(t.first_due_f)} <span class="hint">(${esc(t.auto_hint)})</span><input type="date" data-f="due_date" value="${esc(d.due_date || "")}"></label>
          <label class="field">${esc(t.time_f)}<input type="time" data-f="due_time" value="${esc(d.due_time || "")}"></label>
        </div>
        <label class="field">${esc(t.lead_f)}<input type="number" min="0" data-f="lead_days" value="${esc(d.lead_days ?? "")}"></label>
        <details class="endblock" ${d.schedule.until || d.schedule.max_occurrences ? "open" : ""}>
          <summary>${esc(t.end_f)}</summary>
          <div class="field-row2">
            <label class="field grow">${esc(t.until_f)}<input type="date" data-f="schedule.until" value="${esc(d.schedule.until || "")}"></label>
            <label class="field">${esc(t.max_occ_f)}<input type="number" min="1" data-f="schedule.max_occurrences" value="${esc(d.schedule.max_occurrences ?? "")}"></label>
          </div>
        </details>`;
    } else if (d.type === "after_completion") {
      // The first due date anchors the completion-based cycle and is
      // mandatory, so an empty field defaults to today.
      if (!d.due_date) d.due_date = this._todayIso();
      typeFields = `
        <div class="field-row2">
          <label class="field grow">${esc(t.first_due_f)}<input type="date" data-f="due_date" value="${esc(d.due_date || "")}" required></label>
          <label class="field">${esc(t.time_f)}<input type="time" data-f="due_time" value="${esc(d.due_time || "")}"></label>
        </div>
        <div class="field-row">
          <span>${esc(t.every)}</span>
          <input type="number" min="1" class="num" data-f="interval.value" value="${esc(d.interval.value || 1)}">
          <select data-f="interval.unit">
            <option value="days" ${d.interval.unit === "days" ? "selected" : ""}>${esc(t.freq_daily)}</option>
            <option value="weeks" ${d.interval.unit === "weeks" ? "selected" : ""}>${esc(t.freq_weekly)}</option>
            <option value="months" ${d.interval.unit === "months" ? "selected" : ""}>${esc(t.freq_monthly)}</option>
            <option value="years" ${d.interval.unit === "years" ? "selected" : ""}>${esc(t.freq_yearly)}</option>
          </select>
          <span>${esc(t.after_done)}</span>
        </div>
        ${this._monthsRow(d.interval.months)}
        <label class="field">${esc(t.lead_f)}<input type="number" min="0" data-f="lead_days" value="${esc(d.lead_days ?? "")}"></label>`;
    } else if (d.type === "period") {
      typeFields = `
        <label class="field">${esc(t.period_f)}
          <select data-f="period">
            <option value="week" ${d.period === "week" ? "selected" : ""}>${esc(t.week)}</option>
            <option value="month" ${d.period === "month" ? "selected" : ""}>${esc(t.month)}</option>
          </select>
        </label>`;
    }

    const html = `
      <div class="dlg-title">${esc(this._dialog.isNew ? t.new_task : t.edit)}</div>
      <label class="field">${esc(t.title_f)}<input type="text" data-f="title" value="${esc(d.title)}" required></label>
      <label class="field">${esc(t.list_f)}
        <select data-f="list_id">${lists.map((l) => `<option value="${esc(l.id)}" ${d.list_id === l.id ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>
      </label>
      <label class="field">${esc(t.type_f)}
        <select data-f="type" data-rebuild="1">${types.map(([v, label]) => `<option value="${esc(v)}" ${d.type === v ? "selected" : ""}>${esc(label)}</option>`).join("")}</select>
      </label>
      ${typeFields}
      ${hasDue ? `<div class="field">
        <span>${esc(t.reminders_f)}</span>
        <div class="chips">${(d.reminders || []).map((m, i) => `<button class="chip on" data-remdel="${i}">🔔 ${esc(remLabel(t, m))} ×</button>`).join("")}
          ${(d.reminders || []).length < 5 ? `<select class="chip-select" data-x="addrem">
            <option value="">${esc(t.add_reminder)}</option>
            ${REMINDER_PRESETS.filter((m) => !(d.reminders || []).includes(m)).map((m) => `<option value="${m}">${esc(remLabel(t, m))}</option>`).join("")}
          </select>` : ""}
        </div>
      </div>
      <div class="field-row">
        <span>${esc(t.overdue_repeat_f)}</span>
        <select data-f="_orUnit" data-rebuild="1">
          <option value="" ${d._orUnit === "" ? "selected" : ""}>${esc(t.or_off)}</option>
          <option value="m" ${d._orUnit === "m" ? "selected" : ""}>${esc(t.every)} … ${esc(t.or_minutes)}</option>
          <option value="h" ${d._orUnit === "h" ? "selected" : ""}>${esc(t.every)} … ${esc(t.or_hours)}</option>
          <option value="d" ${d._orUnit === "d" ? "selected" : ""}>${esc(t.every)} … ${esc(t.or_days)}</option>
        </select>
        ${d._orUnit ? `<input type="number" min="1" max="${({ m: 1440, h: 720, d: 365 })[d._orUnit]}" class="num" data-f="_orN" value="${esc(d._orN)}">
        <span>${esc(({ m: t.or_minutes, h: t.or_hours, d: t.or_days })[d._orUnit])}</span>` : ""}
      </div>
      ${zones.length ? `<div class="field-row">
        <span>📍 ${esc(t.loc_f)}</span>
        <select data-f="_locMode" data-rebuild="1">
          <option value="" ${!d._locMode ? "selected" : ""}>${esc(t.loc_any)}</option>
          <option value="inside" ${d._locMode === "inside" ? "selected" : ""}>${esc(t.loc_inside)}</option>
          <option value="outside" ${d._locMode === "outside" ? "selected" : ""}>${esc(t.loc_outside)}</option>
        </select>
        ${d._locMode ? `<select data-f="_locZone">
          ${zones.map((z) => `<option value="${esc(z.entity_id)}" ${d._locZone === z.entity_id ? "selected" : ""}>${esc(z.name)}</option>`).join("")}
        </select>` : ""}
      </div>` : ""}` : ""}
      <label class="field">${esc(t.notes_f)}<textarea data-f="notes" rows="2">${esc(d.notes || "")}</textarea></label>
      ${this._feature("tags") ? (() => {
        const known = this._knownTags();
        return `<label class="field">${esc(t.tags_f)}<input type="text" data-f="_tags" placeholder="${esc(t.tags_ph)}" value="${esc((d.tags || []).join(", "))}"></label>
        ${known.length ? `<div class="chips tagpick">${known.map((x) => `<button type="button" class="chip tagchip ${(d.tags || []).includes(x) ? "on" : ""}" data-tagpick="${esc(x)}">#${esc(x)}</button>`).join("")}</div>` : ""}`;
      })() : ""}
      ${this._feature("priorities") ? (() => {
        // Levels 1..n plus the stored value when it lies outside (so that
        // opening and saving the dialog never silently drops it).
        const levels = Array.from({ length: this._prioLevels() }, (_, i) => i + 1);
        if (d.priority && !levels.includes(d.priority)) levels.push(d.priority);
        return `<label class="field">${esc(t.priority_f)}
        <select data-f="priority">
          <option value="" ${!d.priority ? "selected" : ""}>${esc(t.prio_none)}</option>
          ${levels.map((p) => `<option value="${p}" ${d.priority === p ? "selected" : ""}>${esc(this._prioLabel(p))}</option>`).join("")}
        </select></label>`;
      })() : ""}
      ${this._feature("assignment") && persons.length ? `<div class="field">
        <span>${esc(t.assigned_f)}</span>
        <div class="chips tagpick">${persons.map((p) => `<button type="button" class="chip tagchip ${(d._persons || []).includes(p.entity_id) ? "on" : ""}" data-personpick="${esc(p.entity_id)}">${esc(p.name)}</button>`).join("")}</div>
      </div>` : ""}
      ${this._feature("rotation") && d.type !== "simple" && (d._persons || []).length >= 2 ? `<div class="field">
        <label class="rot"><input type="checkbox" data-x="rotate" ${d._rotate ? "checked" : ""}> ${esc(t.rotate_f)}</label>
        ${d._rotate ? `<label class="field">${esc(t.rotate_start_f)}
          <select data-f="_rotate_start">
            ${d._persons.map((pid) => `<option value="${esc(pid)}" ${(d._rotate_start || d._persons[0]) === pid ? "selected" : ""}>${esc(this._person(pid)?.name || pid)}</option>`).join("")}
          </select></label>` : ""}
      </div>` : ""}
      ${this._feature("subtasks") ? `<div class="field">
        <span>${esc(t.subtasks_f)}</span>
        <div class="sub-edit">${(d.subtasks || []).map((st, i) => `<div class="sub-line"><span>${esc(st.title)}</span><button class="icon-btn small" data-subdel="${i}">×</button></div>`).join("")}</div>
        <div class="sub-add"><input type="text" id="newsub" placeholder="${esc(t.add_subtask)}"><button class="btn small" data-x="addsub">+</button></div>
      </div>` : ""}
      <div class="dlg-actions">
        <button class="btn primary" data-x="save">${esc(t.save)}</button>
        <button class="btn ghost" data-x="cancel">${esc(t.cancel)}</button>
      </div>
      ${d.id ? `<div class="tid">${esc(t.task_id_t)}: <code>${esc(d.id)}</code>
        <button type="button" class="icon-btn small" data-x="copyid" title="${esc(t.task_id_t)}">⧉</button></div>` : ""}`;

    this._updateDialog(html, (dlg) => this._wireTaskDialog(dlg));
  }

  _wireTaskDialog(dlg) {
    const d = this._dialog.draft;
    const setPath = (path, value) => {
      const parts = path.split(".");
      let obj = d;
      while (parts.length > 1) obj = obj[parts.shift()];
      obj[parts[0]] = value;
    };
    dlg.addEventListener("input", (e) => {
      const f = e.target.dataset.f;
      if (!f) return;
      let v = e.target.value;
      if (e.target.type === "number") v = v === "" ? null : Number(v);
      if (f === "priority") v = v === "" ? null : Number(v);
      if (["due_date", "visible_from", "due_time", "schedule.until"].includes(f) && v === "") v = null;
      if (f === "_tags") {
        d.tags = v.split(",").map((x) => x.trim()).filter(Boolean);
        return;
      }
      setPath(f, v);
      if (e.target.dataset.rebuild) this._renderTaskDialog();
    });
    dlg.addEventListener("change", (e) => {
      if (e.target.dataset.x === "rotate") {
        d._rotate = e.target.checked;
        if (d._rotate && !d._rotate_start) d._rotate_start = d._persons[0];
        this._renderTaskDialog();
      }
      if (e.target.dataset.wd !== undefined) {
        const wds = new Set(d.schedule.weekdays || []);
        const wd = Number(e.target.dataset.wd);
        if (e.target.checked) wds.add(wd); else wds.delete(wd);
        d.schedule.weekdays = [...wds].sort((a, b) => a - b);
      }
      if (e.target.dataset.x === "addrem" && e.target.value !== "") {
        d.reminders = [...(d.reminders || []), Number(e.target.value)].sort((a, b) => a - b);
        this._renderTaskDialog();
      }
    });
    // Editing must not be lost to an accidental Esc press.
    dlg.addEventListener("cancel", (e) => e.preventDefault());
    dlg.addEventListener("click", async (e) => {
      const mo = e.target.closest("[data-mo]");
      if (mo) {
        const m = Number(mo.dataset.mo);
        const rule = d.type === "after_completion" ? d.interval : d.schedule;
        const cur = new Set((rule.months || []).map(Number));
        if (cur.has(m)) cur.delete(m); else cur.add(m);
        rule.months = [...cur].sort((a, b) => a - b);
        this._renderTaskDialog();
        return;
      }
      const tagpick = e.target.closest("[data-tagpick]");
      if (tagpick) {
        const tag = tagpick.dataset.tagpick;
        const cur = new Set(d.tags || []);
        if (cur.has(tag)) cur.delete(tag); else cur.add(tag);
        d.tags = [...cur];
        this._renderTaskDialog();
        return;
      }
      const personpick = e.target.closest("[data-personpick]");
      if (personpick) {
        const pid = personpick.dataset.personpick;
        const cur = new Set(d._persons || []);
        if (cur.has(pid)) cur.delete(pid); else cur.add(pid);
        d._persons = [...cur];
        if (d._persons.length < 2) d._rotate = false;
        if (d._rotate_start && !d._persons.includes(d._rotate_start)) d._rotate_start = d._persons[0] || null;
        this._renderTaskDialog();
        return;
      }
      const remdel = e.target.closest("[data-remdel]");
      if (remdel) {
        d.reminders.splice(Number(remdel.dataset.remdel), 1);
        this._renderTaskDialog();
        return;
      }
      const subdel = e.target.closest("[data-subdel]");
      if (subdel) {
        d.subtasks.splice(Number(subdel.dataset.subdel), 1);
        this._renderTaskDialog();
        return;
      }
      const b = e.target.closest("[data-x]");
      if (!b || b.dataset.x === "addrem") return;
      if (b.dataset.x === "copyid") {
        // Task id for automations (update_task etc.). Clipboard needs a
        // secure context; fall back to a selectable prompt.
        const id = d.id;
        const done = () => { b.textContent = "✓"; setTimeout(() => { b.textContent = "⧉"; }, 1500); };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(id).then(done, () => prompt(this.t.task_id_t, id));
        else prompt(this.t.task_id_t, id);
        return;
      }
      if (b.dataset.x === "addsub") {
        const input = dlg.querySelector("#newsub");
        const title = input.value.trim();
        if (title) {
          d.subtasks = d.subtasks || [];
          d.subtasks.push({ title, done: false });
          this._renderTaskDialog();
        }
        return;
      }
      if (b.dataset.x === "save") {
        if (!(d.title || "").trim()) return;
        if (d.type === "after_completion" && !d.due_date) return;
        await this._saveDraft();
      }
      dlg.close();
    });
    const first = dlg.querySelector('[data-f="title"]');
    if (first && this._dialog.isNew) first.focus();
  }

  async _saveDraft() {
    const d = JSON.parse(JSON.stringify(this._dialog.draft));
    if (d.type === "scheduled") {
      // Build the rule from the explicit inputs (cron-style, independent of
      // the optional first-due date).
      const s = d.schedule;
      s.day = null; s.nth = null; s.month = null;
      if (s.freq === "monthly") {
        if (d._mMode === "last") s.day = "last";
        else if (d._mMode === "nth") s.nth = { n: Number(d._mNthN), weekday: Number(d._mNthWd) };
        else s.day = Math.min(31, Math.max(1, Number(d._mDay) || 1));
      } else if (s.freq === "yearly") {
        s.day = Math.min(31, Math.max(1, Number(d._mDay) || 1));
        s.month = Math.min(12, Math.max(1, Number(d._yMonth) || 1));
      } else if (s.freq === "weekly" && (!s.weekdays || !s.weekdays.length)) {
        s.weekdays = [(new Date(this._todayIso() + "T00:00:00").getDay() + 6) % 7];
      }
      if (s.freq !== "weekly") s.weekdays = null;
      if (s.freq === "yearly" || !(s.months || []).length || s.months.length >= 12) s.months = null;
      if (!d.due_date) d.due_date = toIso(nextRuleDate(s, this._todayIso()));
      d.interval = null; d.period = null;
    } else if (d.type === "after_completion") {
      d.schedule = null; d.period = null;
      const iv = d.interval;
      if (!(iv.months || []).length || iv.months.length >= 12) iv.months = null;
    } else if (d.type === "period") {
      d.schedule = null; d.interval = null; d.due_date = null; d.visible_from = null;
      d.due_time = null; d.reminders = []; d.overdue_repeat = null;
    } else {
      d.schedule = null; d.interval = null; d.period = null;
    }
    delete d.computed;
    if (d.type !== "period") {
      const n = Math.max(1, Math.round(Number(d._orN) || 1));
      d.overdue_repeat = d._orUnit ? n * ({ m: 1, h: 60, d: 1440 })[d._orUnit] : null;
      d.location = d._locMode && d._locZone ? { zone: d._locZone, mode: d._locMode } : null;
    } else {
      d.location = null;
    }
    // Assignment: with rotation the pool lives in rotation.persons and
    // assigned_to holds only the current person; without it the selection
    // is the assignment itself.
    if (d._rotate && d.type !== "simple" && (d._persons || []).length >= 2) {
      const start = d._persons.includes(d._rotate_start) ? d._rotate_start : d._persons[0];
      d.rotation = { persons: [...d._persons], index: d._persons.indexOf(start) };
      d.assigned_to = [start];
    } else {
      d.rotation = null;
      d.assigned_to = [...(d._persons || [])];
    }
    for (const key of Object.keys(d)) if (key.startsWith("_")) delete d[key];
    await this._ws({ type: "better_todo/save_task", task: d });
  }

  // ------------------------------------------------------------- styles

  _css() {
    return `
      :host { display: block; }
      :host([hidden]) { display: none !important; }
      ha-card { padding: 12px 16px 16px; }
      * { box-sizing: border-box; font-family: inherit; }
      .head { display: flex; align-items: center; justify-content: space-between; min-height: 32px; }
      .head-title { font-size: 1.15em; font-weight: 500; color: var(--primary-text-color); }
      .head-actions { display: flex; gap: 4px; }
      .icon-btn { background: none; border: none; cursor: pointer; font-size: 1.2em; line-height: 1;
        color: var(--secondary-text-color); padding: 6px 8px; border-radius: 8px; }
      .icon-btn:hover, .icon-btn.active { background: var(--secondary-background-color); color: var(--primary-text-color); }
      .icon-btn.small { font-size: 1em; padding: 2px 6px; }
      .menu-anchor { position: relative; display: inline-block; }
      .dropdown { position: absolute; right: 0; top: calc(100% + 4px); z-index: 10; min-width: 180px;
        background: var(--card-background-color, #fff); border: 1px solid var(--divider-color);
        border-radius: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25); overflow: hidden; }
      .dd-item { display: block; width: 100%; text-align: left; border: none; background: none;
        color: var(--primary-text-color); padding: 10px 14px; cursor: pointer; font: inherit;
        white-space: nowrap; }
      .dd-item:hover { background: var(--secondary-background-color); }
      .list-manage { display: flex; flex-direction: column; gap: 6px; }
      .tagpick { margin: -6px 0 12px; }
      .list-row { display: flex; justify-content: space-between; align-items: center; text-align: left; }
      .list-row2 { display: flex; align-items: center; gap: 6px; }
      .list-row2 .grip { margin-top: 0; flex: none; }
      .list-row2 .list-row { flex: 1; min-width: 0; }
      .icon-btn:disabled { opacity: 0.3; cursor: default; }
      .icon-btn:disabled:hover { background: none; color: var(--secondary-text-color); }
      .row-edit { opacity: 0.6; margin-left: 12px; }
      .menu { padding: 8px 0 4px; border-bottom: 1px solid var(--divider-color); margin-bottom: 8px; }
      .menu.solo { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
      .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; align-items: center; }
      .chip { border: 1px solid var(--divider-color); background: none; color: var(--secondary-text-color);
        border-radius: 14px; padding: 3px 12px; cursor: pointer; font-size: 0.85em; }
      .chip.on { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color, #fff); }
      .chip.ghost { border-style: dashed; }
      .chip.tagchip.on { background: var(--accent-color, var(--primary-color)); border-color: var(--accent-color, var(--primary-color)); }
      .chip-select { border: 1px dashed var(--divider-color); background: none; color: var(--secondary-text-color);
        border-radius: 14px; padding: 3px 8px; font-size: 0.85em; }
      .menu-row { margin: 6px 0; }
      .menu-row.selects { display: flex; gap: 8px; flex-wrap: wrap; }
      .menu-row select { flex: 1; min-width: 140px; padding: 5px 8px; border-radius: 8px;
        border: 1px solid var(--divider-color); background: var(--secondary-background-color); color: var(--primary-text-color); }
      .toggles { display: flex; gap: 14px; font-size: 0.85em; color: var(--secondary-text-color); flex-wrap: wrap; }
      .toggles label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
      .list-block { margin-top: 4px; }
      .list-head { font-size: 0.8em; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--secondary-text-color); margin: 12px 0 4px; }
      .task { border-radius: 10px; margin: 2px -8px; }
      .task:hover { background: var(--secondary-background-color); }
      .row { display: flex; align-items: flex-start; gap: 10px; padding: 7px 8px; cursor: pointer; }
      .compact .row { padding: 4px 8px; gap: 8px; }
      .compact .badges { margin-top: 1px; }
      .grip { color: var(--secondary-text-color); cursor: grab; letter-spacing: -2px; font-size: 0.9em; margin-top: 3px; }
      .check { flex: none; width: 22px; height: 22px; margin-top: 1px; border-radius: 50%;
        border: 2px solid var(--secondary-text-color); background: none; cursor: pointer;
        color: var(--text-primary-color, #fff); font-size: 13px; line-height: 1; padding: 0; }
      .check:hover { border-color: var(--primary-color); }
      .check.checked { background: var(--primary-color); border-color: var(--primary-color); }
      .task.overdue .check { border-color: var(--error-color); }
      .task-main { flex: 1; min-width: 0; }
      .task-title { color: var(--primary-text-color); word-break: break-word; }
      .task.done .task-title { text-decoration: line-through; color: var(--secondary-text-color); }
      .badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
      .badge { font-size: 0.8em; font-weight: 500; padding: 2px 9px; border-radius: 11px;
        line-height: 1.4; letter-spacing: 0.01em;
        background: var(--secondary-background-color); color: var(--secondary-text-color); white-space: nowrap; }
      .badge.err { background: color-mix(in srgb, var(--error-color) 24%, transparent); color: var(--error-color); }
      .badge.warn { background: color-mix(in srgb, var(--warning-color) 26%, transparent); color: var(--warning-color); }
      .badge.ok { background: color-mix(in srgb, var(--success-color, #4caf50) 18%, transparent); color: var(--success-color, #4caf50); }
      .badge.person { background: color-mix(in srgb, var(--primary-color) 15%, transparent); color: var(--primary-color); }
      .badge.tag { background: color-mix(in srgb, var(--accent-color, var(--primary-color)) 15%, transparent); color: var(--accent-color, var(--primary-color)); }
      .badge.prio.p1 { background: color-mix(in srgb, var(--error-color) 18%, transparent); color: var(--error-color); }
      .badge.prio.p2 { background: color-mix(in srgb, var(--warning-color) 22%, transparent); color: var(--warning-color); }
      .badge.prio.p4, .badge.prio.p5 { opacity: 0.7; }
      .badge.dim { opacity: 0.75; }
      /* Monochrome mode (colorful: false): every pill drops its semantic color
         and uses the neutral theme look instead. */
      .mono .badge, .mono .badge.err, .mono .badge.warn, .mono .badge.ok, .mono .badge.person,
      .mono .badge.tag, .mono .badge.prio.p1, .mono .badge.prio.p2 {
        background: var(--secondary-background-color); color: var(--secondary-text-color); }
      .mono .chip.tagchip.on { background: var(--primary-color); border-color: var(--primary-color); }
      .mono .task.overdue .check { border-color: var(--primary-text-color); }
      .mono .btn.danger { color: var(--primary-text-color); border-color: var(--divider-color); }
      .details { padding: 0 8px 10px 40px; }
      .notes { font-size: 0.85em; color: var(--secondary-text-color); white-space: pre-wrap; margin-bottom: 6px; }
      .subtasks { display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; }
      .subtask { display: flex; align-items: center; gap: 6px; font-size: 0.9em; color: var(--primary-text-color); cursor: pointer; }
      .st-done { text-decoration: line-through; color: var(--secondary-text-color); }
      .actions { display: flex; gap: 6px; flex-wrap: wrap; }
      .tid { margin-top: 14px; font-size: 0.75em; color: var(--secondary-text-color); display: flex; align-items: center; gap: 4px; opacity: 0.7; }
      .tid code { font-family: monospace; opacity: 0.8; word-break: break-all; }
      .mo-row .chip { padding: 3px 8px; }
      .btn { border: 1px solid var(--divider-color); background: none; color: var(--primary-text-color);
        border-radius: 8px; padding: 5px 14px; cursor: pointer; font-size: 0.85em; }
      .btn:hover { background: var(--secondary-background-color); }
      .btn.primary { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color, #fff); }
      .btn.danger { color: var(--error-color); border-color: color-mix(in srgb, var(--error-color) 40%, transparent); }
      .btn.ghost { border: none; color: var(--secondary-text-color); }
      .btn.small { padding: 3px 10px; }
      .empty { text-align: center; color: var(--secondary-text-color); padding: 24px 8px; }
      .empty-hint { margin-top: 10px; font-size: 0.85em; opacity: 0.8; }
      .update-hint { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        margin-bottom: 10px; padding: 8px 12px; border-radius: 10px; font-size: 0.9em;
        background: color-mix(in srgb, var(--warning-color) 18%, transparent);
        border: 1px solid color-mix(in srgb, var(--warning-color) 45%, transparent); }
      dialog { border: none; border-radius: 14px; background: var(--card-background-color, #fff);
        color: var(--primary-text-color); padding: 20px; min-width: min(340px, 90vw); max-width: min(460px, 95vw);
        max-height: 90vh; overflow-y: auto; box-shadow: 0 8px 32px rgba(0,0,0,0.35); }
      dialog::backdrop { background: rgba(0,0,0,0.45); }
      .dlg-title { font-size: 1.1em; font-weight: 500; margin-bottom: 14px; }
      .field { display: flex; flex-direction: column; gap: 3px; margin-bottom: 10px; font-size: 0.85em; color: var(--secondary-text-color); }
      .field input, .field select, .field textarea, .sub-add input {
        font-size: 1rem; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--divider-color);
        background: var(--secondary-background-color); color: var(--primary-text-color); width: 100%; }
      .field input[type="checkbox"] { width: auto; padding: 0; margin: 0; }
      .field-row { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 0.9em; color: var(--secondary-text-color); flex-wrap: wrap; }
      .field-row2 { display: flex; gap: 8px; align-items: flex-end; }
      .field-row2 .grow { flex: 1; }
      .hint { font-size: 0.85em; opacity: 0.8; }
      .field-row .num { width: 64px; padding: 7px 8px; border-radius: 8px; border: 1px solid var(--divider-color);
        background: var(--secondary-background-color); color: var(--primary-text-color); }
      .field-row select { padding: 7px 8px; border-radius: 8px; border: 1px solid var(--divider-color);
        background: var(--secondary-background-color); color: var(--primary-text-color); }
      .wd-row { display: flex; gap: 6px; flex-wrap: wrap; }
      .wd { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 0.8em;
        color: var(--primary-text-color); cursor: pointer; }
      .endblock { margin-bottom: 10px; font-size: 0.85em; color: var(--secondary-text-color); }
      .endblock summary { cursor: pointer; margin-bottom: 6px; }
      .rot-list { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 4px; }
      .rot { display: flex; align-items: center; gap: 4px; font-size: 0.95em; color: var(--primary-text-color); cursor: pointer; }
      .sub-edit { display: flex; flex-direction: column; gap: 2px; margin: 4px 0; }
      .sub-line { display: flex; align-items: center; justify-content: space-between; gap: 8px;
        color: var(--primary-text-color); font-size: 0.95em; padding: 2px 0; }
      .sub-add { display: flex; gap: 6px; margin-top: 4px; }
      dialog .badges, dialog .notes, dialog .subtasks { margin-bottom: 12px; }
      .view-done { width: 100%; padding: 12px; font-size: 1.05em; }
      .dlg-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
    `;
  }

  getCardSize() {
    return 3;
  }
}

/* ------------------------------------------------------------------ */
/* Visual config editor                                                */
/* ------------------------------------------------------------------ */

class BetterTodoCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._data = null;
    // Attached once — never inside _render (see card constructor note).
    this.shadowRoot.addEventListener("input", (e) => this._onInput(e));
  }

  setConfig(config) {
    this._config = { ...config };
    // Config changes we fired ourselves come straight back through here;
    // re-rendering then would destroy the focused input on every keystroke.
    // Compare content instead of a one-shot flag so a genuine external
    // change (e.g. edited YAML) can never be swallowed by a stale flag.
    if (this._lastFired && canonJson({ type: "custom:better-todo-card", ...config }) === this._lastFired) return;
    this._lastFired = null;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._data && hass) {
      hass.callWS({ type: "better_todo/get_data" })
        .then((data) => { this._data = data; this._render(); })
        .catch(() => {});
    }
  }

  _fire() {
    const config = { type: "custom:better-todo-card", ...this._config };
    this._lastFired = canonJson(config);
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config }, bubbles: true, composed: true,
    }));
  }

  _render() {
    const t = pickLang(this._hass);
    const c = this._config;
    const lists = this._data?.lists || [];
    const persons = this._data?.persons || [];
    const selLists = c.lists || [];
    const selTags = c.tags || [];
    // Every tag in the data set, plus configured ones no task carries any
    // more — those must stay visible so they can be deselected.
    const knownTags = [...new Set([
      ...(this._data?.tasks || []).flatMap((task) => task.tags || []),
      ...selTags,
    ])].sort();
    // [key, label, default] — grouped like the card renders them.
    const displayToggles = [
      ["show_menu", t.menu_t, true],
      ["show_add", `+ ${t.new_task}`, true],
      ["allow_edit", t.allow_edit_t, true],
      ["allow_skip", t.allow_skip_t, true],
      ["allow_delete", t.allow_delete_t, true],
      ["compact", t.compact_t, false],
      ["colorful", t.colorful_t, true],
      ["hide_when_empty", t.hide_empty_t, false],
    ];
    const filterToggles = [
      ["show_completed", t.show_done, false],
      ["show_upcoming", t.show_upcoming, false],
      ["due_soon", t.due_soon_t, false],
      ["hide_before_due_time", t.hide_before_t, false],
    ];
    const badgeToggles = [
      ["show_due", t.b_due, true],
      ["show_priority", t.priority_f, true],
      ["show_subtasks", t.subtasks_f, true],
      ["show_tags", t.tags_f, true],
      ["show_person", t.b_person, true],
      ["show_reminder", t.reminders_f, true],
      ["show_recurrence", t.b_rec, true],
      ["show_streak", t.b_streak, true],
    ];
    const behaviorToggles = [
      ["confirm_complete", t.confirm_t, false],
    ];
    const checks = (items) => `<div class="checks">
      ${items.map(([key, label, def]) => `<label><input type="checkbox" data-f="${key}" ${(c[key] ?? def) ? "checked" : ""}> ${esc(label)}</label>`).join("")}
    </div>`;
    const group = (title, inner) => `<div class="grp"><div class="grp-title">${esc(title)}</div>${inner}</div>`;
    this.shadowRoot.innerHTML = `<style>
        .ed { display: flex; flex-direction: column; gap: 10px; font-family: inherit; color: var(--primary-text-color); }
        label { display: flex; flex-direction: column; gap: 3px; font-size: 0.85em; color: var(--secondary-text-color); }
        input, select, textarea { font-size: 1rem; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--divider-color);
          background: var(--secondary-background-color); color: var(--primary-text-color); font-family: inherit; }
        textarea { font-family: monospace; font-size: 0.85rem; min-height: 90px; resize: vertical; }
        .row { display: flex; gap: 10px; flex-wrap: wrap; }
        .row label { flex: 1; min-width: 130px; }
        .checks { display: flex; flex-wrap: wrap; gap: 8px 16px; }
        .checks label { flex-direction: row; align-items: center; gap: 5px; font-size: 0.9em; color: var(--primary-text-color); }
        .lists { display: flex; flex-wrap: wrap; gap: 8px 16px; }
        .lists label { flex-direction: row; align-items: center; gap: 5px; font-size: 0.9em; color: var(--primary-text-color); }
        .hint { font-size: 0.75em; color: var(--secondary-text-color); }
        .grp { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; border-top: 1px solid var(--divider-color); }
        .grp-title { font-size: 0.8em; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--secondary-text-color); }
        details.grp summary { cursor: pointer; font-size: 0.8em; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--secondary-text-color); }
      </style>
      <div class="ed">
        <label>${esc(t.title_f)}<input type="text" data-f="title" value="${esc(c.title || "")}"></label>
        ${lists.length ? `<div><label>${esc(t.list_f)}</label><div class="lists">
          ${lists.map((l) => `<label><input type="checkbox" data-list="${esc(l.id)}" ${selLists.includes(l.id) || selLists.includes(l.name) ? "checked" : ""}> ${esc(l.name)}</label>`).join("")}
        </div><div class="hint">${esc(t.empty_all_hint)}</div></div>` : ""}
        ${knownTags.length ? `<div><label>${esc(t.tags_f)}</label><div class="lists">
          ${knownTags.map((x) => `<label><input type="checkbox" data-tag="${esc(x)}" ${selTags.includes(x) ? "checked" : ""}> #${esc(x)}</label>`).join("")}
        </div><div class="hint">${esc(t.empty_all_hint)}</div></div>` : ""}
        <div class="row">
          <label>${esc(t.assigned_f)}<select data-f="assigned">
            <option value="all" ${(c.assigned || "all") === "all" ? "selected" : ""}>${esc(t.all_persons)}</option>
            <option value="me" ${c.assigned === "me" ? "selected" : ""}>${esc(t.logged_in)}</option>
            <option value="me_unassigned" ${c.assigned === "me_unassigned" ? "selected" : ""}>${esc(t.logged_in_un)}</option>
            ${persons.map((p) => `<option value="${esc(p.entity_id)}" ${c.assigned === p.entity_id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
          </select></label>
          <label>${esc(t.sort_f)}<select data-f="sort">
            ${[["smart", t.sort_smart], ["manual", t.sort_manual], ["due", t.sort_due], ["priority", t.sort_prio], ["title", t.sort_title], ["person", t.sort_person]]
              .map(([v, label]) => `<option value="${v}" ${(c.sort || "smart") === v ? "selected" : ""}>${esc(label)}</option>`).join("")}
          </select></label>
        </div>
        ${group(t.grp_display, `${checks(displayToggles)}
          <div class="row"><label>${esc(t.max_height_f)}<input type="number" min="0" data-f="max_height" value="${esc(c.max_height ?? "")}"></label></div>`)}
        ${group(t.grp_filters, `${checks(filterToggles)}
          <div class="row">
            <label>${esc(t.due_lead_f)}<input type="number" min="0" max="90" data-f="due_soon_days" value="${esc(c.due_soon_days ?? 7)}"></label>
            <label>${esc(t.horizon_f)}<input type="number" min="0" data-f="upcoming_days" value="${esc(c.upcoming_days ?? "")}"></label>
          </div>`)}
        ${group(t.grp_sync, `<div class="row"><label>${esc(t.sync_group_f)}<input type="text" data-f="sync_group" value="${esc(c.sync_group || "")}"></label></div>
          <div class="hint">${esc(t.sync_group_hint)}</div>
          ${checks([["sync_person", t.sync_person_t, false], ["filters_only", t.filters_only_t, false]])}`)}
        ${group(t.grp_badges, checks(badgeToggles))}
        ${group(t.grp_behavior, checks(behaviorToggles))}
        <details class="grp" ${c.css ? "open" : ""}><summary>${esc(t.grp_advanced)}</summary>
          <label>${esc(t.css_f)}<textarea data-f="css" spellcheck="false">${esc(c.css || "")}</textarea></label>
          <div class="hint">${esc(t.css_hint)}</div>
        </details>
      </div>`;
  }

  _onInput(e) {
    const el = e.target;
    if (el.dataset.list) {
      const checked = [...this.shadowRoot.querySelectorAll("[data-list]")]
        .filter((x) => x.checked).map((x) => x.dataset.list);
      if (checked.length) this._config.lists = checked;
      else delete this._config.lists;
      this._fire();
      return;
    }
    if (el.dataset.tag) {
      const checked = [...this.shadowRoot.querySelectorAll("[data-tag]")]
        .filter((x) => x.checked).map((x) => x.dataset.tag);
      if (checked.length) this._config.tags = checked;
      else delete this._config.tags;
      this._fire();
      return;
    }
    const f = el.dataset.f;
    if (!f) return;
    if (el.type === "checkbox") {
      // Store only deviations from the default so a fresh config stays
      // minimal (badge toggles default to true, most others to false).
      const defTrue = ["show_menu", "show_add", "allow_edit", "allow_skip", "allow_delete", "colorful", "show_due", "show_priority", "show_subtasks",
        "show_tags", "show_person", "show_reminder", "show_recurrence", "show_streak"].includes(f);
      if (el.checked === defTrue) delete this._config[f];
      else this._config[f] = el.checked;
    }
    else if (el.type === "number") {
      const v = el.value === "" ? null : Number(el.value);
      if (v === null) delete this._config[f];
      else this._config[f] = v;
    } else if (el.value === "") delete this._config[f];
    else this._config[f] = el.value;
    this._fire();
  }
}

customElements.define("better-todo-card", BetterTodoCard);
console.info(`%c BETTER-TODO-CARD %c v${CARD_VERSION} `, "color: white; background: #3f51b5; font-weight: bold;", "color: #3f51b5; background: white; font-weight: bold;");
customElements.define("better-todo-card-editor", BetterTodoCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "better-todo-card",
  name: "Better ToDo Card",
  description: "Task list card for the Better ToDo integration.",
  preview: false,
  documentationURL: "https://github.com/Timmes123/ha-better-todo",
  // Card picker (HA 2026.6+): suggest this card for the integration's own
  // mirror todo entities.
  getEntitySuggestion: (hass, entityId) => {
    if (hass?.entities?.[entityId]?.platform !== "better_todo") return null;
    // The mirror todo entity is named after its list — scope the suggested
    // card to that list so the picker shows a card for THIS entity.
    const name = hass.states?.[entityId]?.attributes?.friendly_name;
    return { config: { type: "custom:better-todo-card", ...(name ? { lists: [name] } : {}) } };
  },
});
