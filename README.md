# Better ToDo

[![GitHub release](https://img.shields.io/github/v/release/Timmes123/ha-better-todo)](https://github.com/Timmes123/ha-better-todo/releases/latest)
[![Pre-release](https://img.shields.io/github/v/release/Timmes123/ha-better-todo?include_prereleases&label=pre-release&color=orange)](https://github.com/Timmes123/ha-better-todo/releases)
[![Validate](https://github.com/Timmes123/ha-better-todo/actions/workflows/validate.yml/badge.svg)](https://github.com/Timmes123/ha-better-todo/actions/workflows/validate.yml)
[![HACS Default](https://img.shields.io/badge/HACS-Default-41BDF5.svg)](https://github.com/hacs/default)
[![Downloads](https://img.shields.io/github/downloads/Timmes123/ha-better-todo/total?label=downloads)](https://github.com/Timmes123/ha-better-todo/releases)
[![License](https://img.shields.io/github/license/Timmes123/ha-better-todo)](https://github.com/Timmes123/ha-better-todo/blob/main/LICENSE)
[![Community Forum](https://img.shields.io/badge/community-forum-41BDF5.svg?logo=homeassistant&logoColor=white)](https://community.home-assistant.io/t/better-todo-flexible-recurring-tasks-habits-household-rotation-for-ha/1022821)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-donate-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/timmes123)
[![PayPal](https://img.shields.io/badge/PayPal-donate-00457C?logo=paypal&logoColor=white)](https://www.paypal.com/paypalme/timmes123)

A task manager for Home Assistant with a custom dashboard card — built for
**recurring tasks that actually work the way you need them to**.

<p align="center">
  <img src="https://raw.githubusercontent.com/Timmes123/ha-better-todo/main/images/card-overview.png" width="400" alt="Better ToDo card overview">
</p>

## Why another todo integration?

Most todo apps (including the built-in HA todo lists) only support one kind of recurrence:
a fixed schedule. Real life needs more:

| Use case | What Better ToDo does |
|---|---|
| 💸 *"Pay the bill — due on the 1st of every month."* You pay it on the 10th. | The next occurrence is still the **1st of the next month** (schedule-based recurrence). Missed months don't pile up as duplicates — you get a single task with a **"3× due" counter** and can complete one occurrence or all at once. |
| 🚽 *"Deep-clean the bathroom — once a month."* You do it 3 weeks late. | The next occurrence is **one month after you actually did it** (after-completion recurrence) — no nagging about a stale schedule. |
| 📄 *"Cancel the contract before Dec 31."* | The task stays invisible until Dec 1 (**visible-from date**), then shows a **live countdown** to the deadline. |
| 🚴 *"Ride the bike once a week."* | A **weekly task** that reopens every Monday, tracks your **streak** ("15 wk streak 🔥") and how long you've been skipping it ("3 wk missed"). Skipping deliberately **freezes** the streak instead of breaking it. |
| 🗑️ *"Kids take turns carrying out the trash."* | **Rotating assignment** over a freely chosen pool of persons — every completion passes the task to the next person. |
| 🌱 *"Mow the lawn every Saturday — but only April to September."* | **Active months** on any recurring task: outside the season it simply stays quiet, and the badge says so ("weekly · Apr–Sep"). |

## Features

- **Four task types**: one-time (with optional visible-from + deadline countdown),
  recurring on a fixed schedule, recurring after completion, and weekly/monthly
  habit-style tasks with streaks.
- **Cron-style schedules**: every N days/weeks/months/years, multiple weekdays per week,
  a fixed day of month (1–31), the *last* day of the month, the *nth* or *last* weekday
  ("2nd Saturday", "last Wednesday"), yearly on a fixed date — plus an optional end date
  or maximum number of repetitions, and **active months** for seasonal chores ("mow the
  lawn" weekly, but only April–August) — available for fixed schedules and for
  after-completion intervals alike (a due date outside the active months moves to the
  first day of the next active month). The repeat badge on every task shows its cadence
  ("weekly · Apr–Aug", "every 2 weeks", "4 d after completion · Apr–Aug").
- **Notifications out of the box**: per-task reminders (up to 5) and a daily summary of
  open tasks are **pushed by the integration itself** — configure once, no automations
  needed. Reminders can be tied to a **location** ("only when I'm home", "when I leave
  work") and wait for you to arrive. See [Notifications](#notifications) for the exact
  mechanics.
- **Assign tasks to one or more persons** (HA `person` entities). Everyone assigned sees
  the task in their personal view; completing it completes it for all. Or check
  **Rotate** and the task belongs to exactly one person at a time, moving on after every
  completion. A "logged-in user" filter gives every family member their own view without
  per-user dashboards. Guests or other `person` entities that should never get tasks can
  be excluded under *Configure → Persons*.
- **Multiple lists** with in-card management (create, rename, reorder via drag & drop
  or arrow buttons, delete), **tags** with filter chips and a tap-to-reuse tag picker,
  subtasks, optional priorities (3 or 5 levels).
- **Standard `todo` entity and `calendar` entity per list** — your tasks show up in the
  Companion App, on watches, in voice assistants and in the HA calendar (recurring tasks
  are expanded onto every occurrence). Better ToDo's own storage stays the single source
  of truth; deleting a list cleans up its entities.
- **Services and events** for automations, plus a completion history from day one.
  `better_todo.get_tasks` returns tasks with all their fields, so scripts, automations
  and **voice assistants / LLM agents** can read, add and reprioritise tasks — see
  [Voice assistants & LLM agents](#voice-assistants--llm-agents).
- **Feature toggles**: switch off everything you don't need (priorities, subtasks,
  assignment, rotation, habit tasks, tags, mirror/calendar entities) — from "dumb list"
  to full feature set. Priorities come with 3 levels (high/medium/low) or 5 (highest to
  lowest); 1 is always the most important.
- **Custom dashboard card** shipped with the integration (auto-registered, no extra
  install): filters, sorting, drag & drop, card menu with bulk actions, visual config
  editor, 7 languages (EN/DE/FR/ES/IT/NL/PL), fully theme-aware. Several cards can
  **share their filters** — one tap changes all of them, on every device.

## Installation

### HACS (recommended)

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Timmes123&repository=ha-better-todo&category=integration)

1. Better ToDo is in the HACS default store: open HACS, search for **Better ToDo**
   (or click the button above).
2. Download it and restart Home Assistant.
3. Add the integration:

   [![Open your Home Assistant instance and start setting up a new integration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=better_todo)

   (or *Settings → Devices & Services → Add Integration → Better ToDo*)

The dashboard card is registered automatically — after an update, hard-refresh your
browser (Ctrl+F5) once so it picks up the new version. If your dashboards are in
**YAML mode**, resources cannot be registered automatically: add
`/better_todo_static/better-todo-card.js` as a *JavaScript module* resource yourself
(the log shows the exact URL including the version).

### Manual

Copy `custom_components/better_todo/` into your `config/custom_components/` folder and
restart. HACS is strongly recommended so you get updates.

## The card

| Card menu | Filters |
|:---:|:---:|
| <img src="https://raw.githubusercontent.com/Timmes123/ha-better-todo/main/images/card-menu.png" width="340" alt="Card menu with Show filters, Edit lists and Clear completed"> | <img src="https://raw.githubusercontent.com/Timmes123/ha-better-todo/main/images/card-filters.png" width="340" alt="Filter bar with list chips, tag chips, person filter, sorting and view toggles"> |

| Task dialog | List management |
|:---:|:---:|
| <img src="https://raw.githubusercontent.com/Timmes123/ha-better-todo/main/images/task-dialog.png" width="340" alt="Task dialog with schedule, active months, reminders, tag picker and rotating assignment"> | <img src="https://raw.githubusercontent.com/Timmes123/ha-better-todo/main/images/list-manager.png" width="340" alt="Edit lists dialog with rename and reorder"> |

Not a fan of colorful badges? Turn off **Multicolor** in the card editor (or set
`colorful: false`) and every badge switches to your theme's neutral colors:

| Multicolor (default) | Monochrome (`colorful: false`) |
|:---:|:---:|
| <img src="https://raw.githubusercontent.com/Timmes123/ha-better-todo/main/images/card-overview.png" width="340" alt="Card with multicolor badges"> | <img src="https://raw.githubusercontent.com/Timmes123/ha-better-todo/main/images/card-overview-mono.png" width="340" alt="Card with monochrome badges in theme colors"> |

The **☰ menu** offers *Show filters* (list/tag/person filter, sorting, view toggles),
*Edit lists* (create, rename, reorder, delete — deleting a list removes its tasks and entities),
*Clear completed* (removes all completed tasks in the currently visible lists, with
confirmation) and *Reset filters* (shown while any filter deviates from the defaults).

In the task dialog, **existing tags appear as tappable chips** below the tags field —
no retyping, and a typo stands out immediately as an unexpected extra chip. Assignment
works the same way: tap the persons, and with 2+ selected on a recurring task a
**Rotate** checkbox appears with a **Start with** choice.

### Adding and configuring the card

Everything is configurable in the **visual editor** — no YAML needed: edit your
dashboard, *Add card*, search for *Better ToDo* and the editor opens. It is organised in
groups: **Title / List / Tags / Assigned to / Sort** at the top, then *Display*,
*Filters*, *Shared filters*, *Badges on tasks*, *Behavior* and *Advanced* (custom CSS). The option table
below names the editor label next to each YAML key.

Prefer YAML? Every option maps 1:1. The minimal card:

```yaml
type: custom:better-todo-card
```

A personal "my tasks" card for a wall tablet (in the editor: *Assigned to → Logged-in
user*, untick *Menu* and *+ New task*, *Sort → Due date*):

```yaml
type: custom:better-todo-card
title: My tasks
assigned: me            # tasks assigned to the logged-in user
show_menu: false
show_add: false
allow_edit: false
allow_delete: false
sort: due
```

One card per list, side by side (kanban style — in the editor, tick one list per card
and set *Sort → Manual* for drag & drop):

```yaml
type: grid
columns: 2
square: false
cards:
  - type: custom:better-todo-card
    lists: [Household]
    sort: manual        # enables drag & drop reordering
  - type: custom:better-todo-card
    lists: [Healthy Week]
```

### Shared filters across cards and devices

Normally the filters in the card menu (show completed, show upcoming, due only, tags,
sort) belong to that one card in that one browser and are gone after a reload. Give
several cards the same **sync group** and they share these filters instead: change one
in any of the cards and all cards of the group follow — on the phone, the laptop and
every wall tablet, and it survives reloads and restarts.

In the editor: *Shared filters → Sync group*, enter the same name (for example `rooms`)
in every card that should follow. Two optional switches sit right below:

- **Filter bar only (no tasks)** turns a card into a control panel: it shows just the
  filter bar for its group, with a reset button once a filter is active. Put one of
  these on top of a view with one card per room.
- **Also share the person filter** — off by default, so "my tasks" on a phone does not
  change what a wall tablet shows.

A shared filter overrides the defaults of each card (*Filters* group) until it is
reset; the list chips always stay per card. The same in YAML:

```yaml
type: vertical-stack
cards:
  - type: custom:better-todo-card
    title: Filters
    sync_group: rooms
    filters_only: true
  - type: custom:better-todo-card
    lists: [Kitchen]
    sync_group: rooms
  - type: custom:better-todo-card
    lists: [Bathroom]
    sync_group: rooms
```

Automations can set the same filters, see
[`better_todo.set_filters`](#shared-filters-better_todoset_filters).

### All card options

| YAML key | In the editor | Default | Description |
|---|---|---|---|
| `title` | Title | – | Card title |
| `lists` | List (checkboxes, none = all) | all | List names or ids to show |
| `tags` | Tags (chips, none = all) | all | Tags to show (any match) |
| `assigned` | Assigned to | `all` | `all`, `me` (logged-in user), `me_unassigned` (logged-in user + unassigned) or a `person.*` entity id |
| `sort` | Sort | `smart` | `smart`, `manual` (drag & drop), `due`, `priority`, `title`, `person` |
| `show_menu` | Display › Menu | `true` | Card menu (filters, list management, bulk actions) |
| `show_add` | Display › + New task | `true` | "+" button to add tasks |
| `allow_edit` | Display › Allow edit | `true` | "Edit" button on an expanded task; `false` for read-only views |
| `allow_skip` | Display › Allow skip | `true` | "Skip" button on recurring tasks |
| `allow_delete` | Display › Allow delete | `true` | "Delete" button on an expanded task |
| `compact` | Display › Compact | `false` | Denser rows |
| `colorful` | Display › Multicolor | `true` | Multicolor badges; `false` = neutral theme colors only |
| `hide_when_empty` | Display › Hide card when empty | `false` | Hide the whole card (including its header) while nothing is left to do; stays visible in dashboard edit mode |
| `max_height` | Display › Max. height (px) | – | Max card height in px (scrolls inside) |
| `show_completed` | Filters › Show completed | `false` | Show completed tasks |
| `show_upcoming` | Filters › Show upcoming | `false` | Show upcoming/hidden tasks |
| `due_soon` | Filters › Due only | `false` | Start with the "due only" filter active |
| `due_soon_days` | Filters › Due lead time (days) | `7` | Lead time in days for the "due only" filter |
| `hide_before_due_time` | Filters › Hide until due time | `false` | Tasks with a due **time** stay hidden until that moment, then appear on their own; *Show upcoming* reveals them earlier. Overdue tasks, tasks without a time and reminders are not affected |
| `upcoming_days` | Filters › Upcoming: horizon (days) | – | Horizon in days for `show_upcoming` (empty = no limit); tasks visible through their own lead window are unaffected |
| `sync_group` | Shared filters › Sync group | – | Cards with the same group name share their menu filters on all devices, see [above](#shared-filters-across-cards-and-devices) |
| `sync_person` | Shared filters › Also share the person filter | `false` | Share the person filter with the group as well |
| `filters_only` | Shared filters › Filter bar only (no tasks) | `false` | Show only the filter bar — a control card for its sync group |
| `show_due` | Badges › Due date / status | `true` | Due/overdue/upcoming badge |
| `show_priority` | Badges › Priority | `true` | Priority badge |
| `show_subtasks` | Badges › Subtasks | `true` | Subtask progress badge (☑ 1/3) |
| `show_tags` | Badges › Tags | `true` | Tag badges |
| `show_person` | Badges › Person | `true` | Assigned person badge |
| `show_reminder` | Badges › Reminders | `true` | 🔔 reminder badge |
| `show_recurrence` | Badges › Recurrence | `true` | 🔁 recurrence badge ("weekly", "4 d after completion") |
| `show_streak` | Badges › Streak / misses | `true` | Streak / missed badges on habit tasks |
| `confirm_complete` | Behavior › Confirm before completing | `false` | Ask before completing a task |
| `css` | Advanced › Custom CSS | – | Custom CSS applied inside the card, see below |

### Styling with custom CSS

Everything visual comes from your theme's variables, so the card blends in without
configuration. For anything beyond that, the `css` option injects your own rules into
the card. The card keeps your rules and anything a theme tool adds across every refresh.

**Visual editor:** open the card's editor, scroll to *Advanced* and type your rules into
the *Custom CSS* field — plain CSS, nothing else needed. Each line below is an
independent example; pick only the ones you want (a single `.badge { font-size: 0.7em; }`
is a complete configuration):

```css
ha-card { background: rgba(0, 0, 0, 0.35); }   /* translucent card */
ha-card { padding: 8px 12px; }                 /* tighter padding */
.task-title { font-size: 1.1em; }              /* bigger task titles */
.head-title { color: var(--accent-color); }    /* colored card title */
.badge { font-size: 0.7em; }                   /* smaller badges */
```

**YAML:** the same rules go under `css`. The `|` after `css:` is YAML syntax for a
multi-line text block (it is not part of the CSS and not needed in the visual editor).
Use CSS comments (`/* … */`) inside the block — a `#` there is not a YAML comment, it
becomes part of the CSS and breaks the rule after it.

```yaml
type: custom:better-todo-card
css: |
  ha-card { background: rgba(0, 0, 0, 0.35); }
  .task-title { font-size: 1.1em; }
```

Stable class names you can target: `ha-card`, `.head`, `.head-title`, `.menu`, `.chip`,
`.list-head`, `.task`, `.task.overdue`, `.task.done`, `.row`, `.check`, `.task-title`,
`.badges`, `.badge` (plus `.err`, `.warn`, `.ok`, `.person`, `.tag`, `.prio`, `.dim`),
`.details`, `.notes`, `.subtask`, `.empty`, `dialog`.

## Notifications

Better ToDo sends notifications **itself** — no automations required. Configure them
once under *Settings → Devices & Services → Better ToDo → Configure → Notifications*:

- Pick a **notify service per person** (e.g. the Companion App device,
  `notify.mobile_app_…`). The dash means "no notifications for this person".
- Optionally let **tasks without an assignment** go to every configured person.
- **Time format in notifications**: 24-hour (default) or 12-hour ("2:30 PM"). The card
  itself always follows each user's own 12/24-hour setting from their HA profile.
- **Dashboard opened by tapping a reminder**: path of a dashboard with a Better ToDo card,
  e.g. `/lovelace/todo`. The tapped task opens right there. Left empty, tapping just opens
  the app.

Two independent mechanisms build on that mapping:

### Per-task reminders (🔔)

Set up to 5 reminders per task in the task dialog: *at due time*, *X min/h/days
before*. At the configured moment the assigned persons get a push (with rotation, only
the person whose turn it is). Tasks without a due **time** use 09:00 as the reference
point. Reminders are for tasks where the exact moment matters — "trash pickup at 18:00,
remind me 1 h before".

Reminders sent to the **Companion App** (`mobile_app_…` services) can do more than inform:

- **Mark done** completes the task straight from the notification. If someone else already
  completed or skipped it, the button does nothing, so a recurring task never loses its
  next occurrence.
- **Tapping** the reminder opens the task on the dashboard chosen above, in a small window
  with its notes and subtasks and the buttons *Done*, *Skip* and *Edit*.
- Once the task is completed, skipped, rescheduled or deleted, no matter where, its
  reminder **disappears from every phone** that received it.

Other notify services, including notify groups, keep getting a plain text message.

### Location condition (📍)

Some reminders only make sense in one place: "take out the trash" is useless while you
are at the office, "buy milk" is best heard when you leave work. Below the reminders,
*Remind only* takes a zone and one of two modes:

- **when in** a zone — delivered right away if the assigned person is there at the
  reminder time; otherwise the reminder is **held** and delivered the moment they
  arrive.
- **when outside** a zone — the mirror image: delivered right away if they are not
  there, otherwise held until they leave.

Held reminders are honest: if the task is completed (or its due date changes) before
the person arrives, the held reminder is dropped and nothing is sent. Each reminder is
delivered once, not on every later arrival. With several assigned persons, each one
gets it when *their* location matches; unassigned tasks (with "send to every configured
person" enabled) go out as soon as any configured person matches. A person without
location tracking (no Companion App, no device tracker) is treated as matching, so a
reminder is never swallowed. *Repeat while overdue* respects the condition as well.

Location comes from HA's `person` entities — the Companion App's location tracking is
the usual source. Zones are the ones you define under *Settings → Areas & zones*
("Home" is always available).

### Repeat while overdue

Below the reminders, *Repeat while overdue* re-sends a reminder at a free interval — every
*n* minutes, hours or days (e.g. every 15 min, every 12 h, every 5 days) — counted from the
due moment and for as long as the task is overdue. Completing the task stops it; a recurring
task starts over with its next occurrence. Overdue never stacks here either: one nudge per
interval, no matter how many occurrences were missed, and after a Home Assistant downtime
only the latest missed nudge is sent. The daily summary (below) already lists *all* overdue
tasks once a day, so this is for the few tasks that need a firmer hand.

Short intervals turn a task into a nagging timer: "Oven" due at 18:40, repeat every
1 min, tick it off when you have taken the tray out; or let an automation create a
"Washing machine is done" task (via `better_todo.add_task` with `overdue_repeat: 15`) that pings
every 15 min until someone empties it.

### Daily summary

Enable *Send a daily summary of open tasks* and pick a time (default 08:00). Every day
at that time, each person receives one push listing **their** open tasks:

- **Due and overdue tasks** are always included — an overdue task keeps appearing every
  day (with its "3× due" counter) until it is completed, so nothing silently rots.
- **Weekly/monthly habit tasks** are only included when their period is about to run
  out: weekly tasks in the **last 2 days of the week**, monthly tasks in the **last 5
  days of the month** — and only if they are still open. So "ride the bike once a week"
  stays quiet from Monday to Friday and only shows up on the weekend if you haven't
  done it yet. Completed or skipped periods never appear.
- **No open tasks → no message.** The summary never spams an empty list.

### HA notification center

Optionally the summary is also posted to Home Assistant's notification center (the 🔔
bell in the sidebar) — visible to everyone on the dashboard, even without the Companion
App. It is refreshed at summary time, updates as tasks are completed, and disappears
entirely once nothing is open any more.

### Build your own instead

Everything above also fires as plain HA events (see below), so you can ignore the
built-in notifications and wire up your own automations if you prefer.

## Automations

### Services

In the automation editor, add an action and search for *Better ToDo* — the services
appear as *Add task*, *Complete task*, *Skip task*, *Remove task*, *Update task*,
*Get tasks* and *Set shared filters*,
each with a form for its fields. The same in YAML:

```yaml
# Create a task when the washing machine finishes
service: better_todo.add_task
data:
  list: Household           # created automatically if it doesn't exist
  title: Hang up the laundry
  assigned_to: person.alex
```

```yaml
# A recurring task, fully scripted
service: better_todo.add_task
data:
  list: Finance
  title: Pay rent
  type: scheduled
  due_date: "2026-09-01"
  schedule: { freq: monthly, interval: 1, day: 1 }
```

```yaml
# Seasonal: weekly April–August, monthly the rest of the year (two tasks)
service: better_todo.add_task
data:
  list: Garden
  title: Mow the lawn
  type: scheduled
  schedule: { freq: weekly, interval: 1, weekdays: [5], months: [4, 5, 6, 7, 8] }
```

```yaml
# Same idea for an after-completion task: 4 days after the last watering, summer only
service: better_todo.add_task
data:
  list: Garden
  title: Water the lawn
  type: after_completion
  due_date: "2026-05-01"
  interval: { unit: days, value: 4, months: [5, 6, 7, 8, 9] }
```

```yaml
# Change an existing task, e.g. switch its cadence on a date trigger
service: better_todo.update_task
data:
  title: Mow the lawn        # or task_id
  list: Garden
  schedule: { freq: monthly, interval: 1, day: 1 }
```

`add_task` accepts everything a task can carry: `notes`, `type`, `due_date`, `due_time`,
`visible_from`, `lead_days`, `assigned_to`, `schedule`, `interval`, `period`, `tags`,
`priority`, `reminders` (minutes before due, e.g. `[60, 1440]` or `"60, 1440"`),
`overdue_repeat` and `location` (`{zone: zone.home, mode: inside}`). It **returns the new
task's id** when you ask for a response:

```yaml
- action: better_todo.add_task
  data:
    list: House
    title: Call the plumber
    tags: house
    priority: 1
  response_variable: created      # created.task_id
```

Also available: `better_todo.complete_task`, `better_todo.skip_task`,
`better_todo.remove_task` and `better_todo.update_task` (by `task_id` or exact `title`;
add `list` to scope the title match to one list). `update_task` changes only the fields
you pass — the same fields as `add_task` plus `new_title` and `new_list`. A passed
`schedule` or `interval` replaces the stored rule entirely.

The task id is shown (with a copy button) at the bottom of the task edit dialog and
comes with every event below.

### Shared filters: `better_todo.set_filters`

Cards with a [sync group](#shared-filters-across-cards-and-devices) can be filtered by
an automation as well. In the automation editor, add the action *Set shared filters*,
enter the *Sync group* and fill in only the filters you want to change. The same in
YAML:

```yaml
# Vacuum day: every room card shows only the vacuum tasks
- action: better_todo.set_filters
  data:
    group: rooms
    tags: vacuum
    show_upcoming: true

# Back to each card's own defaults
- action: better_todo.set_filters
  data:
    group: rooms
    reset: true
```

Fields: `show_completed`, `show_upcoming`, `due_soon` (booleans), `tags` (empty = no
tag filter), `sort` (`smart`, `manual`, `due`, `priority`, `title`, `person`),
`assigned_to` (person entity or name, `all` or `me_unassigned` — only used by cards
that share the person filter) and `reset` (drop all shared filters of the group first).

### Reading tasks: `better_todo.get_tasks`

The mirrored `todo` entities only carry title, status, due date and notes. To read the
full picture — tags, priority, assignment, due state — from a script or automation, call
`better_todo.get_tasks`. It returns data (`response_variable`) and takes optional filters:

| Filter | Values |
|---|---|
| `list` | list name(s) |
| `assigned_to` | person entity id(s) or name(s); `include_unassigned` (default `true`) also returns tasks nobody owns |
| `tags` | at least one of these tags |
| `status` | `open` (default), `done`, `all` |
| `due` | `today` (due today or overdue), `overdue`, `week` (next 7 days) |
| `priority` | max. value: `2` = priority 1 or 2 |
| `sort` | `priority` (priority, then due date, then title) or `due` (due date first); default is the stored order |

```yaml
- action: better_todo.get_tasks
  data:
    assigned_to: person.anna
    tags: house
    due: week
  response_variable: result
# result.count, result.tasks[*].title / list / tags / priority / assigned_names /
# state (open, due, overdue, upcoming, done…) / due / due_time / days_overdue /
# due_count / notes / subtasks / task_id
```

### Voice assistants & LLM agents

Better ToDo registers its own **tool set for conversation agents**. In the agent's
settings (Anthropic, OpenAI, Google, Ollama, … → *Control Home Assistant*) tick
**Better ToDo** next to *Assist* — no scripts to maintain. The agent then has five
tools:

| Tool | What it does |
|---|---|
| `list_tasks` | open tasks, filtered by list, person (`me` = the user talking), tags, due (`today`, `overdue`, `week`) or priority — sorted by importance, each with a ready-to-read `speech` line in the user's language |
| `add_task` | title, optional list, due date, time, priority, tags, person, notes |
| `complete_task` | marks a task done; titles are matched loosely |
| `skip_task` | skips the current occurrence of a recurring task (streaks are kept) |
| `update_task` | changes due date, time, priority, tags, person, title, notes or list |

Built for small local models as much as for cloud ones:

- **Dates are resolved by the integration**: `tomorrow`, `friday`, `+3` and
  `2026-10-03` all work (English, German and French words). Anything else is a clear
  error instead of a wrong date — the prompt also tells the agent today's date.
- **Loose matching with an honest answer**: "I called the plumber" finds *Call plumber
  Dupont*; an exact title wins over a substring (*milk* vs *coconut milk*); when several
  tasks fit, the tool answers `ambiguous` with the candidates so the agent asks back.
- **Speech lines**: every task comes with a line like *Call plumber (high priority,
  tags house, overdue since Mon 28 Sep, for Tim)* in English, German or French.
- **Tags** work with or without `#`.

**Who may see what** — *Settings → Devices & Services → Better ToDo → Configure →
Voice assistants*: pick the default list for new tasks, and per person and per area
with an Assist satellite the lists that assistant may read and change (nothing
selected = all lists). The satellite in the kids' room can be limited to their list,
the kitchen one to *General* and *Shopping* — enforced by the integration, whatever the
prompt says. A rule for the person who is talking (typed and app requests carry the
user) wins over the rule for the satellite's area.

> **Don't expose the mirrored `todo.*` entities to Assist** if you rely on these
> scopes. Assist's built-in list tools read and write every exposed to-do list, so an
> agent could reach a restricted list that way. With the mirror entities not exposed,
> all task access goes through the Better ToDo tools and the scopes hold.

#### Without the tool set: scripts exposed to Assist

For agents that don't support HA's LLM APIs, a **script exposed to Assist** becomes a
tool the agent can call: its `fields` are the tool parameters, `response_variable`
hands the result back. Two scripts cover "what are my urgent tasks?" and "add 'call the
plumber' to my tasks, category house, high priority":

```yaml
# Script "Read my tasks" — expose it to Assist (script settings → Voice assistants)
alias: Read my tasks
description: Returns the open tasks of a person, optionally filtered by tag or due date.
fields:
  person:
    description: The person, e.g. person.anna
    selector: { entity: { domain: person } }
  tag:
    description: Optional tag to filter by, e.g. house
    selector: { text: }
  due:
    description: Optional, one of today, overdue, week
    selector: { text: }
sequence:
  - action: better_todo.get_tasks
    data:
      assigned_to: "{{ person }}"
      tags: "{{ tag | default('') }}"
      due: "{{ due | default(none) }}"
    response_variable: result
  - stop: Done
    response_variable: result
```

```yaml
# Script "Add a task" — expose it to Assist
alias: Add a task
description: Adds a task for a person with optional tag and priority (1 = highest).
fields:
  title: { description: Task title, selector: { text: } }
  person: { description: The person, selector: { entity: { domain: person } } }
  tag: { description: Optional tag, selector: { text: } }
  priority: { description: Optional 1-3, selector: { number: { min: 1, max: 5 } } }
sequence:
  - action: better_todo.add_task
    data:
      list: General
      title: "{{ title }}"
      assigned_to: "{{ person }}"
      tags: "{{ tag | default('') }}"
      priority: "{{ priority | default(none) }}"
    response_variable: created
  - stop: Done
    response_variable: created
```

The agent sees the descriptions, fills the fields from what you said and reads the
result back. Tasks are plain data, so every LLM integration that supports Assist's
tools works — local or cloud. Weather-dependent chores don't need a rule at all: make
"water the lawn" recurring *4 days after completion* (active months May–September) and
let an automation call `better_todo.skip_task` whenever rain is forecast.

### Events

| Event | Fired when |
|---|---|
| `better_todo_item_created` | a task is created |
| `better_todo_item_completed` | a task is completed |
| `better_todo_item_due` | a task becomes due (daily at midnight) |
| `better_todo_item_overdue` | a task is overdue (daily at midnight) |
| `better_todo_item_reminder` | a reminder is delivered (event data includes `offset_minutes`; overdue repeats have a negative offset plus `days_overdue`; with a location condition also `zone`, `location_mode` and `delivered_to`) |

Event data includes `task_id`, `title`, `list_id` and `assigned_to` (a **list** of
person entity ids — use `in`, not `==`, when filtering).

In the automation editor, use the *Event* trigger (under *Other triggers*) and enter the
event type, e.g. `better_todo_item_reminder`. As YAML:

```yaml
alias: ToDo reminders, custom style
triggers:
  - trigger: event
    event_type: better_todo_item_reminder
actions:
  - action: notify.mobile_app_your_phone
    data:
      title: "📝 {{ trigger.event.data.title }}"
      message: >-
        Due {{ trigger.event.data.due }}{% if trigger.event.data.due_time %}
        at {{ trigger.event.data.due_time }}{% endif %}
```

## How the mechanics work

- **Overdue never stacks.** A monthly task you ignored for three months is still *one*
  task, showing "3× due". Completing it once advances one occurrence ("2× due" left);
  "complete all" clears the backlog. The schedule anchor never drifts: schedule-based
  tasks stay locked to their rule, after-completion tasks re-anchor to the day you
  actually completed them.
- **Streaks are honest.** Weekly/monthly tasks track a streak of completed periods. A
  missed period resets the streak and counts up "missed"; deliberately **skipping** a
  period freezes the streak instead — skipping is a decision, not a failure.
- **Multi-assignment is shared.** A task assigned to several persons is one shared task:
  everyone sees it, the first completion completes it for all. Rotation is the opposite
  contract: exactly one owner at a time, handed on after each completion — "Start with"
  picks who begins.
- **Lists are cheap.** Create, rename and delete them from the card menu. Deleting a
  list deletes its tasks and removes the mirrored `todo`/`calendar` entities cleanly.

## Data & backups

All data lives in Home Assistant's storage (`.storage/better_todo`) and is included in
normal HA backups. The `todo`/`calendar` entities are read-write mirrors — deleting them
(or toggling them off in the integration options) never touches your task data.

## Roadmap

- Per-list sensors (open/due/overdue per list & person) and statistics
- Sections inside lists, kanban view
- Optional AI integration via HA `ai_task` entities (task images, suggestions)
- External platform sync (CalDAV and similar) — deliberately last

## Feedback

Questions, ideas or bug reports? Open an
[issue](https://github.com/Timmes123/ha-better-todo/issues) or join the discussion in the
[Home Assistant community thread](https://community.home-assistant.io/t/better-todo-flexible-recurring-tasks-habits-household-rotation-for-ha/1022821).

## ☕ Support

If this integration is useful to you and you want to support its development:

[![Ko-fi](https://img.shields.io/badge/Ko--fi-Buy%20me%20a%20coffee-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/timmes123)
[![PayPal](https://img.shields.io/badge/PayPal-Donate-00457C?logo=paypal&logoColor=white)](https://www.paypal.com/paypalme/timmes123)

## License

[MIT](https://github.com/Timmes123/ha-better-todo/blob/main/LICENSE)
