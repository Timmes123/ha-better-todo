"""Data manager for Better ToDo: storage, CRUD, recurrence handling."""

from __future__ import annotations

import copy
import logging
import uuid
from datetime import date, datetime, time, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import engine
from homeassistant.components import persistent_notification

from .const import (
    CONF_EXCLUDED_PERSONS,
    CONF_NOTIFICATION_DASHBOARD,
    CONF_NOTIFY_TARGETS,
    CONF_NOTIFY_UNASSIGNED_ALL,
    CONF_PRIORITY_LEVELS,
    CONF_SUMMARY_ENABLED,
    CONF_SUMMARY_PERSISTENT,
    CONF_SUMMARY_TIME,
    CONF_TIME_FORMAT,
    DEFAULT_FEATURES,
    DEFAULT_PRIORITY_LEVELS,
    DEFAULT_REMINDER_TIME,
    DEFAULT_SUMMARY_TIME,
    DOMAIN,
    EVENT_COMPLETED,
    EVENT_CREATED,
    EVENT_DUE,
    EVENT_OVERDUE,
    EVENT_REMINDER,
    FILTER_BOOL_KEYS,
    FILTER_KEYS,
    FILTER_SORTS,
    LOCATION_MODE_INSIDE,
    LOCATION_MODES,
    MAX_FILTER_GROUP_NAME,
    MAX_FILTER_GROUPS,
    MAX_HISTORY,
    MAX_PRIORITY,
    PRIORITY_LEVEL_CHOICES,
    SIGNAL_UPDATE,
    SUMMARY_NOTIFICATION_ID,
    SUMMARY_PERIOD_LEAD,
    TASK_TYPE_AFTER_COMPLETION,
    TASK_TYPE_PERIOD,
    TASK_TYPE_SCHEDULED,
    TASK_TYPE_SIMPLE,
    TASK_TYPES,
    TIME_FORMAT_12,
)
from .notifications import (
    clear_payload,
    is_companion,
    normalize_dashboard,
    parse_done_action,
    reminder_payload,
    summary_payload,
)

_LOGGER = logging.getLogger(__name__)

STORAGE_VERSION = 1
SAVE_DELAY = 2.0


class BetterTodoError(Exception):
    """Raised for invalid operations on the todo data."""


class BetterTodoManager:
    """Owns all Better ToDo data and mutations."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self._store: Store = Store(hass, STORAGE_VERSION, DOMAIN)
        self.data: dict[str, Any] = {"lists": [], "tasks": [], "history": []}
        # Integration version, set by async_setup_entry; the card compares it
        # with its own build to spot a stale (cached) card after an update.
        self.version: str | None = None
        self._fired_reminders: set[tuple[str, str, str, int]] = set()
        # Reminders held back by a location condition, keyed by task id:
        # {"due": iso, "time": "HH:MM", "offset": int, "persons": [ids] | None}
        # (persons None = unassigned task, delivered on the first match).
        self._pending_location: dict[str, dict] = {}
        self._summary_sent: date | None = None
        self._persistent_active = False
        self._last_tick: datetime | None = None
        # Reminders currently shown on phones, keyed by task id:
        # {"due": iso, "services": [Companion notify services]}. Persisted, so
        # they can still be cleared and answered after a restart.
        self._active_pushes: dict[str, dict] = {}

    # ------------------------------------------------------------- storage

    async def async_load(self) -> None:
        stored = await self._store.async_load()
        if stored:
            self.data = stored
            self.data.setdefault("lists", [])
            self.data.setdefault("tasks", [])
            self.data.setdefault("history", [])
        # Shared card filters (added in 1.2.0; older data simply has none).
        # Stored values are untrusted: anything invalid is dropped.
        self.data["filter_groups"] = self._load_filter_groups(
            self.data.get("filter_groups")
        )
        # Restore reminder/summary bookkeeping so a restart neither loses
        # reminders that fell into the downtime nor re-sends fired ones.
        # Stored meta is untrusted like everything else: corrupt values fall
        # back to a fresh state instead of failing setup or the minute tick.
        meta = self.data.get("meta") or {}
        try:
            self._fired_reminders = self._load_fired_reminders(
                meta.get("fired_reminders") or []
            )
        except (ValueError, TypeError):
            self._fired_reminders = set()
        pending = meta.get("pending_location")
        self._pending_location = (
            {str(k): v for k, v in pending.items() if isinstance(v, dict)}
            if isinstance(pending, dict)
            else {}
        )
        pushes = meta.get("active_pushes")
        self._active_pushes = (
            {
                str(k): {"due": v.get("due"), "services": [str(s) for s in v["services"]]}
                for k, v in pushes.items()
                if isinstance(v, dict) and isinstance(v.get("services"), list)
            }
            if isinstance(pushes, dict)
            else {}
        )
        try:
            self._summary_sent = engine.parse_date(meta.get("summary_sent"))
        except (ValueError, TypeError):
            self._summary_sent = None
        last_tick = meta.get("last_tick")
        try:
            parsed = dt_util.parse_datetime(last_tick) if isinstance(last_tick, str) else None
        except (ValueError, TypeError):
            parsed = None
        # A naive timestamp would make `now - window_start` raise on every
        # tick; better to fall back to the default 10-minute window.
        self._last_tick = parsed if parsed and parsed.tzinfo else None
        if self.normalize():
            self._schedule_save()

    def _meta(self) -> dict:
        return self.data.setdefault("meta", {})

    async def async_save_now(self) -> None:
        await self._store.async_save(self.data)

    def _schedule_save(self) -> None:
        self._store.async_delay_save(lambda: self.data, SAVE_DELAY)

    @callback
    def notify(self) -> None:
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    def _save_notify(self) -> None:
        self._schedule_save()
        self.notify()
        self._refresh_persistent()

    # ------------------------------------------------------------- helpers

    @property
    def features(self) -> dict[str, bool]:
        options = self.entry.options or {}
        return {key: bool(options.get(key, default)) for key, default in DEFAULT_FEATURES.items()}

    @property
    def priority_levels(self) -> int:
        try:
            levels = int((self.entry.options or {}).get(CONF_PRIORITY_LEVELS) or 0)
        except (ValueError, TypeError):
            levels = 0
        return levels if levels in PRIORITY_LEVEL_CHOICES else DEFAULT_PRIORITY_LEVELS

    @property
    def excluded_persons(self) -> set[str]:
        """Person entities that must not be assigned (options)."""
        excluded = (self.entry.options or {}).get(CONF_EXCLUDED_PERSONS) or []
        return {str(p) for p in excluded} if isinstance(excluded, list) else set()

    def _today(self) -> date:
        return dt_util.now().date()

    def _list(self, list_id: str) -> dict | None:
        return next((l for l in self.data["lists"] if l["id"] == list_id), None)

    def _task(self, task_id: str) -> dict:
        task = next((t for t in self.data["tasks"] if t["id"] == task_id), None)
        if task is None:
            raise BetterTodoError(f"Task {task_id} not found")
        return task

    def normalize(self) -> bool:
        """Roll period tasks over into the current period and migrate legacy
        fields (assigned_to: str -> list, unpinned monthly day). Returns True
        on change."""
        today = self._today()
        changed = False
        for task in self.data["tasks"]:
            if task.get("type") == TASK_TYPE_PERIOD:
                try:
                    if engine.rollover(task, today):
                        changed = True
                except (ValueError, TypeError):
                    # Corrupt period_start must not fail setup; the task
                    # shows as state "error" via computed_state instead.
                    _LOGGER.exception("Task %s has an invalid period_start", task.get("id"))
            assigned = task.get("assigned_to")
            if isinstance(assigned, str):
                task["assigned_to"] = [assigned] if assigned else []
                changed = True
            elif assigned is None:
                task["assigned_to"] = []
                changed = True
            # Migration: pin the intended day-of-month for stored monthly/
            # yearly rules so short months stop shifting the day permanently.
            if task.get("type") == TASK_TYPE_SCHEDULED and task.get("schedule"):
                try:
                    anchor = engine.parse_date(task.get("due_date"))
                except (ValueError, TypeError):
                    anchor = None
                if anchor and engine.pin_monthly_day(task["schedule"], anchor):
                    changed = True
        return changed

    def computed_state(self, task: dict, today: date) -> dict:
        """compute_state that can never take the whole data set down: a task
        with invalid stored data reports state 'error' instead of raising."""
        try:
            return engine.compute_state(task, today)
        except Exception:  # noqa: BLE001 - one bad task must not break all
            _LOGGER.exception(
                "Task %s (%r) has invalid data", task.get("id"), task.get("title")
            )
            return {"state": "error"}

    # ------------------------------------------------------------- serialization

    def serialized_data(self) -> dict:
        if self.normalize():
            self._schedule_save()
        today = self._today()
        return {
            "features": self.features,
            "lists": sorted(self.data["lists"], key=lambda l: l.get("order", 0)),
            "tasks": [
                {**task, "computed": self.computed_state(task, today)}
                for task in self.data["tasks"]
            ],
            "persons": self._persons(),
            "zones": self._zones(),
            "priority_levels": self.priority_levels,
            "filter_groups": self.data.get("filter_groups") or {},
            "version": self.version,
        }

    def _zones(self) -> list[dict]:
        """HA zones for the location condition (home first, then by name)."""
        zones = [
            {"entity_id": state.entity_id, "name": state.name}
            for state in self.hass.states.async_all("zone")
        ]
        return sorted(
            zones, key=lambda z: (z["entity_id"] != "zone.home", (z["name"] or "").casefold())
        )

    def _persons(self) -> list[dict]:
        excluded = self.excluded_persons
        return [
            {
                "entity_id": state.entity_id,
                "name": state.name,
                "user_id": state.attributes.get("user_id"),
                "picture": state.attributes.get("entity_picture"),
            }
            for state in sorted(
                self.hass.states.async_all("person"), key=lambda s: s.name or ""
            )
            if state.entity_id not in excluded
        ]

    # ------------------------------------------------------------- persons

    @staticmethod
    def _task_persons(task: dict) -> set[str]:
        persons = set(task.get("assigned_to") or [])
        rotation = task.get("rotation")
        if isinstance(rotation, dict):
            persons.update(rotation.get("persons") or [])
        return persons

    def tasks_with_persons(self, person_ids) -> list[dict]:
        """Tasks in which any of the given persons is assigned or part of
        the rotation pool."""
        wanted = set(person_ids)
        return [t for t in self.data["tasks"] if self._task_persons(t) & wanted]

    def persons_in_tasks(self, person_ids) -> list[str]:
        """The given persons that appear in at least one task."""
        wanted = set(person_ids)
        used: set[str] = set()
        for task in self.data["tasks"]:
            used |= self._task_persons(task) & wanted
        return sorted(used)

    def remove_persons(self, person_ids) -> int:
        """Remove persons from every task's assignment and rotation pool
        (the completion history stays as it was). Returns the number of
        changed tasks.

        Rotation: if the current person is removed, the next remaining one
        in pool order takes over; a pool left with one person becomes a
        plain assignment to that person."""
        removed = set(person_ids)
        changed = 0
        for task in self.data["tasks"]:
            if not self._task_persons(task) & removed:
                continue
            changed += 1
            rotation = task.get("rotation")
            pool = list(rotation.get("persons") or []) if isinstance(rotation, dict) else []
            if pool:
                try:
                    index = int(rotation.get("index") or 0) % len(pool)
                except (ValueError, TypeError):
                    index = 0
                remaining = [p for p in pool if p not in removed]
                # The current person, or the next one after them who stays.
                order = [pool[(index + k) % len(pool)] for k in range(len(pool))]
                current = next((p for p in order if p not in removed), None)
                if len(remaining) >= 2:
                    rotation["persons"] = remaining
                    rotation["index"] = remaining.index(current)
                    task["assigned_to"] = [current]
                else:
                    task["rotation"] = None
                    task["assigned_to"] = remaining
            else:
                task["assigned_to"] = [
                    p for p in (task.get("assigned_to") or []) if p not in removed
                ]
        # Held location reminders no longer wait for removed persons.
        pending_changed = False
        for task_id, pending in list(self._pending_location.items()):
            persons = pending.get("persons")
            if isinstance(persons, list) and set(persons) & removed:
                left = [p for p in persons if p not in removed]
                if left:
                    pending["persons"] = left
                else:
                    del self._pending_location[task_id]
                pending_changed = True
        if pending_changed:
            self._persist_reminder_state()
        if changed:
            self._save_notify()
        return changed

    # ------------------------------------------------------------- shared filters

    @staticmethod
    def _clean_filter(key: str, value):
        """Validate one shared-filter value; raises BetterTodoError."""
        if key not in FILTER_KEYS:
            raise BetterTodoError(f"Unknown filter '{key}'")
        if key in FILTER_BOOL_KEYS:
            if not isinstance(value, bool):
                raise BetterTodoError(f"Filter '{key}' must be true or false")
            return value
        if key == "tags":
            if isinstance(value, str):
                value = value.split(",")
            if not isinstance(value, (list, tuple)):
                raise BetterTodoError("Filter 'tags' must be a list")
            tags: list[str] = []
            for tag in value:
                tag = str(tag).strip().lstrip("#").strip()
                if tag and tag not in tags:
                    tags.append(tag)
            return tags
        if key == "sort":
            if value not in FILTER_SORTS:
                raise BetterTodoError(f"Unknown sort mode '{value}'")
            return value
        # person: "all", "me_unassigned" or a person entity id
        if not isinstance(value, str) or not value.strip() or len(value) > 255:
            raise BetterTodoError("Filter 'person' must be a person entity id or 'all'")
        return value.strip()

    @staticmethod
    def _filter_group_name(group) -> str:
        name = str(group or "").strip()
        if not name or len(name) > MAX_FILTER_GROUP_NAME:
            raise BetterTodoError(
                f"Filter group name must be 1-{MAX_FILTER_GROUP_NAME} characters"
            )
        return name

    def _load_filter_groups(self, stored) -> dict[str, dict]:
        groups: dict[str, dict] = {}
        if not isinstance(stored, dict):
            return groups
        for name, filters in stored.items():
            if not isinstance(filters, dict) or len(groups) >= MAX_FILTER_GROUPS:
                continue
            clean = {}
            for key, value in filters.items():
                try:
                    clean[key] = self._clean_filter(key, value)
                except BetterTodoError:
                    continue
            try:
                name = self._filter_group_name(name)
            except BetterTodoError:
                continue
            if clean:
                groups[name] = clean
        return groups

    def set_filters(self, group, filters: dict | None, reset: bool = False) -> dict:
        """Change the shared filter state of a card sync group.

        `filters` holds only the keys to change; a value of None removes
        that override again (cards fall back to their own default). With
        `reset` every existing override is dropped first. Returns the new
        state of the group."""
        name = self._filter_group_name(group)
        groups: dict[str, dict] = self.data.setdefault("filter_groups", {})
        current = {} if reset else dict(groups.get(name) or {})
        for key, value in (filters or {}).items():
            if key not in FILTER_KEYS:
                raise BetterTodoError(f"Unknown filter '{key}'")
            if value is None:
                current.pop(key, None)
            else:
                current[key] = self._clean_filter(key, value)
        if current == (groups.get(name) or {}):
            return current
        if current:
            if name not in groups and len(groups) >= MAX_FILTER_GROUPS:
                raise BetterTodoError("Too many filter groups")
            groups[name] = current
        else:
            groups.pop(name, None)
        self._schedule_save()
        self.notify()
        return current

    # ------------------------------------------------------------- lists

    def save_list(self, data: dict) -> dict:
        name = (data.get("name") or "").strip()
        if not name:
            raise BetterTodoError("List name must not be empty")
        list_id = data.get("id")
        existing = self._list(list_id) if list_id else None
        if existing:
            existing.update(
                {
                    "name": name,
                    "icon": data.get("icon", existing.get("icon")),
                    "color": data.get("color", existing.get("color")),
                }
            )
            result = existing
        else:
            result = {
                "id": uuid.uuid4().hex,
                "name": name,
                "icon": data.get("icon"),
                "color": data.get("color"),
                "order": len(self.data["lists"]),
            }
            self.data["lists"].append(result)
        self._save_notify()
        return result

    def delete_list(self, list_id: str) -> None:
        self.data["lists"] = [l for l in self.data["lists"] if l["id"] != list_id]
        for task in self.data["tasks"]:
            if task["list_id"] == list_id:
                self._dismiss_push(task["id"])
        self.data["tasks"] = [t for t in self.data["tasks"] if t["list_id"] != list_id]
        self._save_notify()

    def find_or_create_list(self, name: str) -> dict:
        name = name.strip()
        for lst in self.data["lists"]:
            if lst["name"].casefold() == name.casefold():
                return lst
        return self.save_list({"name": name})

    # ------------------------------------------------------------- tasks

    def save_task(self, data: dict) -> dict:
        title = (data.get("title") or "").strip()
        if not title:
            raise BetterTodoError("Task title must not be empty")
        list_id = data.get("list_id")
        if not list_id or self._list(list_id) is None:
            raise BetterTodoError("Task must belong to an existing list")
        typ = data.get("type") or TASK_TYPE_SIMPLE
        if typ not in TASK_TYPES:
            raise BetterTodoError(f"Unknown task type: {typ}")
        if typ == TASK_TYPE_SCHEDULED and not (data.get("due_date") and data.get("schedule")):
            raise BetterTodoError("Scheduled tasks need due_date and schedule")
        if typ == TASK_TYPE_AFTER_COMPLETION and not (data.get("due_date") and data.get("interval")):
            raise BetterTodoError("After-completion tasks need due_date and interval")

        task_id = data.get("id")
        existing = None
        if task_id:
            existing = next((t for t in self.data["tasks"] if t["id"] == task_id), None)

        # Work on a deep copy: validation canonicalizes nested dicts in
        # place, so a rejected payload must never touch the stored task —
        # not even its schedule/rotation sub-objects.
        task = copy.deepcopy(existing) if existing is not None else self._new_task()
        editable = (
            "list_id", "title", "notes", "type", "priority", "subtasks",
            "assigned_to", "rotation", "visible_from", "due_date", "due_time",
            "lead_days", "schedule", "interval", "period", "order",
            "tags", "reminders", "overdue_repeat", "ended", "location",
        )
        for key in editable:
            if key in data:
                task[key] = data[key]

        self._validate_task(task)
        # Excluded persons cannot be newly assigned (a task that still holds
        # one from before stays editable).
        excluded = self.excluded_persons
        if excluded:
            before = self._task_persons(existing) if existing is not None else set()
            blocked = sorted((self._task_persons(task) - before) & excluded)
            if blocked:
                raise BetterTodoError(
                    f"Excluded from assignment: {', '.join(blocked)}"
                )

        # A leading '#' (as typed in the card) is not part of the tag.
        task["tags"] = sorted(
            {
                tag
                for tag in (str(t).strip().lstrip("#").strip() for t in (task.get("tags") or []))
                if tag
            }
        )

        # Normalize subtasks and rotation structures.
        task["subtasks"] = [
            {
                "id": st.get("id") or uuid.uuid4().hex,
                "title": (st.get("title") or "").strip(),
                "done": bool(st.get("done")),
            }
            for st in (task.get("subtasks") or [])
            if (st.get("title") or "").strip()
        ]
        assigned = task.get("assigned_to")
        if isinstance(assigned, str):
            assigned = [assigned]
        seen: set[str] = set()
        task["assigned_to"] = [
            p for p in (str(p).strip() for p in (assigned or []))
            if p and not (p in seen or seen.add(p))
        ]
        rotation = task.get("rotation")
        if rotation and rotation.get("persons"):
            rotation["index"] = int(rotation.get("index") or 0) % len(rotation["persons"])
            # With rotation active the task is assigned to exactly the
            # current person in the pool.
            task["assigned_to"] = [rotation["persons"][rotation["index"]]]
        else:
            task["rotation"] = None

        if typ == TASK_TYPE_PERIOD:
            if task.get("period") not in ("week", "month"):
                task["period"] = "week"
            if not task.get("period_start"):
                task["period_start"] = engine.period_start(
                    task["period"], self._today()
                ).isoformat()
            engine.rollover(task, self._today())

        if existing is None:
            self.data["tasks"].append(task)
            self._fire(EVENT_CREATED, task, None)
        else:
            self.data["tasks"][self.data["tasks"].index(existing)] = task
            # A changed due date/time or reminder set is a new reminder
            # schedule: previously fired keys must not suppress it.
            if any(
                existing.get(k) != task.get(k)
                for k in ("due_date", "due_time", "reminders", "overdue_repeat", "location")
            ):
                self._forget_fired_reminders(task["id"])
            if any(existing.get(k) != task.get(k) for k in ("due_date", "due_time")):
                self._dismiss_push(task["id"])  # it shows the old due date
        self._save_notify()
        return task

    def _validate_task(self, task: dict) -> None:
        """Validate and canonicalize task content before it is persisted.

        Invalid schedules, dates or intervals raise BetterTodoError here —
        once stored they would poison every later compute_state call.
        """
        for key in ("due_date", "visible_from"):
            value = task.get(key)
            if value is None or value == "":
                task[key] = None
                continue
            try:
                task[key] = engine.parse_date(value).isoformat()
            except (ValueError, TypeError) as err:
                raise BetterTodoError(f"Invalid {key}: {value!r}") from err
        due_time = task.get("due_time")
        if due_time:
            parsed = self._parse_hhmm(due_time)
            if parsed is None:
                raise BetterTodoError(f"Invalid due_time: {due_time!r}")
            task["due_time"] = f"{parsed[0]:02d}:{parsed[1]:02d}"
        else:
            task["due_time"] = None
        try:
            if task.get("schedule"):
                engine.validate_schedule(task["schedule"])
                if task.get("due_date"):
                    engine.pin_monthly_day(
                        task["schedule"], engine.parse_date(task["due_date"])
                    )
            if task.get("interval"):
                engine.validate_interval(task["interval"])
        except (ValueError, TypeError, KeyError) as err:
            raise BetterTodoError(f"Invalid schedule/interval: {err}") from err
        try:
            task["reminders"] = sorted(
                {int(r) for r in (task.get("reminders") or []) if int(r) >= 0}
            )[:5]
        except (ValueError, TypeError) as err:
            raise BetterTodoError("Invalid reminders") from err
        repeat = task.get("overdue_repeat")
        if repeat in (None, "", 0):
            task["overdue_repeat"] = None
        else:
            try:
                repeat = int(repeat)
            except (ValueError, TypeError) as err:
                raise BetterTodoError("Invalid overdue_repeat") from err
            if repeat < 1:
                raise BetterTodoError("overdue_repeat must be at least 1 minute")
            task["overdue_repeat"] = repeat
        for key in ("lead_days", "priority", "order"):
            value = task.get(key)
            if value in (None, ""):
                task[key] = None
                continue
            try:
                task[key] = int(value)
            except (ValueError, TypeError) as err:
                raise BetterTodoError(f"Invalid {key}: {value!r}") from err
        priority = task.get("priority")
        if priority is not None and not 1 <= priority <= MAX_PRIORITY:
            raise BetterTodoError(f"priority must be between 1 and {MAX_PRIORITY}")
        location = task.get("location")
        if location in (None, "", {}):
            task["location"] = None
        else:
            if not isinstance(location, dict):
                raise BetterTodoError("Invalid location")
            zone = str(location.get("zone") or "").strip()
            mode = str(location.get("mode") or LOCATION_MODE_INSIDE).strip()
            if not zone:
                task["location"] = None
            else:
                if not zone.startswith("zone."):
                    raise BetterTodoError(f"location.zone must be a zone entity, got {zone!r}")
                if mode not in LOCATION_MODES:
                    raise BetterTodoError(f"location.mode must be one of {LOCATION_MODES}")
                task["location"] = {"zone": zone, "mode": mode}
        subtasks = task.get("subtasks")
        if subtasks is not None and (
            not isinstance(subtasks, list)
            or any(not isinstance(st, dict) for st in subtasks)
        ):
            raise BetterTodoError("subtasks must be a list of objects")
        rotation = task.get("rotation")
        if rotation is not None and not isinstance(rotation, dict):
            raise BetterTodoError("Invalid rotation")
        if isinstance(rotation, dict):
            persons = rotation.get("persons")
            if persons is not None and (
                not isinstance(persons, list)
                or any(not isinstance(p, str) or not p.strip() for p in persons)
            ):
                raise BetterTodoError("rotation.persons must be a list of person ids")
            try:
                int(rotation.get("index") or 0)  # probe only; save_task normalizes
            except (ValueError, TypeError) as err:
                raise BetterTodoError("Invalid rotation.index") from err

    @staticmethod
    def _parse_hhmm(value) -> tuple[int, int] | None:
        """Parse 'HH:MM[:SS]' into (hour, minute); None when invalid."""
        try:
            hour, minute = (int(x) for x in str(value).split(":")[:2])
        except (ValueError, TypeError):
            return None
        if not (0 <= hour <= 23 and 0 <= minute <= 59):
            return None
        return hour, minute

    def _new_task(self) -> dict:
        return {
            "id": uuid.uuid4().hex,
            "list_id": None,
            "title": "",
            "notes": "",
            "type": TASK_TYPE_SIMPLE,
            "status": "open",
            "completed_at": None,
            "priority": None,
            "subtasks": [],
            "assigned_to": [],
            "rotation": None,
            "visible_from": None,
            "due_date": None,
            "due_time": None,
            "lead_days": None,
            "tags": [],
            "reminders": [],
            "overdue_repeat": None,
            "location": None,
            "occurrence_count": 0,
            "ended": False,
            "schedule": None,
            "interval": None,
            "period": None,
            "period_start": None,
            "period_done": False,
            "period_skipped": False,
            "streak": 0,
            "misses": 0,
            "prev_misses": 0,
            "order": len(self.data["tasks"]),
            "created_at": dt_util.now().isoformat(),
        }

    def delete_task(self, task_id: str) -> None:
        self._task(task_id)  # raises if unknown
        self.data["tasks"] = [t for t in self.data["tasks"] if t["id"] != task_id]
        self._forget_fired_reminders(task_id)
        self._dismiss_push(task_id)
        self._save_notify()

    def reorder_tasks(self, list_id: str, task_ids: list[str]) -> None:
        """Apply a manual order to the tasks of one list."""
        position = {task_id: index for index, task_id in enumerate(task_ids)}
        for task in self.data["tasks"]:
            if task["list_id"] == list_id and task["id"] in position:
                task["order"] = position[task["id"]]
        self._save_notify()

    def reorder_lists(self, list_ids: list[str]) -> None:
        """Apply a manual order to the lists."""
        position = {list_id: index for index, list_id in enumerate(list_ids)}
        # A list missing from the payload (e.g. created concurrently by
        # another user) keeps a stable position after the reordered ones.
        rest = sorted(
            (l for l in self.data["lists"] if l["id"] not in position),
            key=lambda l: l.get("order", 0),
        )
        for offset, lst in enumerate(rest):
            position[lst["id"]] = len(list_ids) + offset
        for lst in self.data["lists"]:
            lst["order"] = position[lst["id"]]
        self._save_notify()

    def toggle_subtask(self, task_id: str, subtask_id: str, done: bool) -> None:
        task = self._task(task_id)
        for subtask in task.get("subtasks") or []:
            if subtask["id"] == subtask_id:
                subtask["done"] = done
                self._save_notify()
                return
        raise BetterTodoError(f"Subtask {subtask_id} not found")

    # ------------------------------------------------------------- actions

    def complete_task(self, task_id: str, complete_all: bool = False, by: str | None = None) -> None:
        task = self._task(task_id)
        today = self._today()
        typ = task.get("type", TASK_TYPE_SIMPLE)

        if typ == TASK_TYPE_SIMPLE:
            if task.get("status") == "done":
                return  # already done: no duplicate history entry or event
            task["status"] = "done"
            task["completed_at"] = dt_util.now().isoformat()
        elif typ == TASK_TYPE_SCHEDULED:
            anchor = engine.parse_date(task["due_date"]) or today
            new_anchor, consumed = engine.complete_anchor(
                anchor, task.get("schedule") or {}, today, complete_all
            )
            task["due_date"] = new_anchor.isoformat()
            task["occurrence_count"] = int(task.get("occurrence_count") or 0) + consumed
            if engine.schedule_ended(task, new_anchor):
                task["ended"] = True
            self._rotate(task)
            self._reset_subtasks(task)
        elif typ == TASK_TYPE_AFTER_COMPLETION:
            task["due_date"] = engine.add_interval(today, task.get("interval") or {}).isoformat()
            self._rotate(task)
            self._reset_subtasks(task)
        elif typ == TASK_TYPE_PERIOD:
            rolled = engine.rollover(task, today)
            if task.get("period_done"):
                if rolled:
                    self._save_notify()  # the rollover itself must persist
                return  # already done this period
            task["prev_misses"] = int(task.get("misses") or 0)
            task["period_done"] = True
            task["period_skipped"] = False
            task["streak"] = int(task.get("streak") or 0) + 1
            task["misses"] = 0

        self._history_add(task, "complete", by)
        self._fire(EVENT_COMPLETED, task, by)
        self._dismiss_push(task_id)
        self._save_notify()

    def uncomplete_task(self, task_id: str) -> None:
        task = self._task(task_id)
        typ = task.get("type", TASK_TYPE_SIMPLE)
        if typ == TASK_TYPE_SIMPLE:
            if task.get("status") != "done":
                return  # nothing to undo; keep history untouched
            task["status"] = "open"
            task["completed_at"] = None
            self._remove_last_complete(task_id)
        elif typ == TASK_TYPE_PERIOD:
            rolled = engine.rollover(task, self._today())
            if not task.get("period_done"):
                if rolled:
                    self._save_notify()  # the rollover itself must persist
                return  # period already rolled over (or never completed)
            task["period_done"] = False
            task["streak"] = max(0, int(task.get("streak") or 0) - 1)
            task["misses"] = int(task.get("prev_misses") or 0)
            # Only a completion from the current period may be dropped —
            # older entries belong to closed periods and must stay.
            self._remove_last_complete(task_id, since=task.get("period_start"))
        else:
            raise BetterTodoError("Only simple and period tasks can be uncompleted")
        self._save_notify()

    def _remove_last_complete(self, task_id: str, since: str | None = None) -> None:
        """Drop the newest 'complete' history entry so statistics stay accurate."""
        for entry in reversed(self.data["history"]):
            if entry["task_id"] == task_id and entry["action"] == "complete":
                if since and str(entry.get("at") or "")[:10] < since:
                    return
                self.data["history"].remove(entry)
                return

    def clear_completed(self, list_ids: list[str] | None = None) -> int:
        """Delete all tasks in the given lists (or all lists) whose display
        state is 'done': completed simple tasks and ended recurring tasks."""
        today = self._today()

        def _done(task: dict) -> bool:
            if list_ids and task["list_id"] not in list_ids:
                return False
            return self.computed_state(task, today).get("state") == "done"

        doomed = {t["id"] for t in self.data["tasks"] if _done(t)}
        if not doomed:
            return 0
        for task_id in doomed:
            self._dismiss_push(task_id)
        self.data["tasks"] = [t for t in self.data["tasks"] if t["id"] not in doomed]
        self._save_notify()
        return len(doomed)

    def skip_task(self, task_id: str, by: str | None = None) -> None:
        task = self._task(task_id)
        today = self._today()
        typ = task.get("type", TASK_TYPE_SIMPLE)
        if typ == TASK_TYPE_SCHEDULED:
            anchor = engine.parse_date(task["due_date"]) or today
            task["due_date"] = engine.advance(anchor, task.get("schedule") or {}).isoformat()
        elif typ == TASK_TYPE_AFTER_COMPLETION:
            task["due_date"] = engine.add_interval(today, task.get("interval") or {}).isoformat()
        elif typ == TASK_TYPE_PERIOD:
            engine.rollover(task, today)
            task["period_skipped"] = True
            task["period_done"] = False
        else:
            raise BetterTodoError("Simple tasks cannot be skipped")
        self._history_add(task, "skip", by)
        self._dismiss_push(task_id)
        self._save_notify()

    def _rotate(self, task: dict) -> None:
        rotation = task.get("rotation")
        if rotation and rotation.get("persons"):
            rotation["index"] = (int(rotation.get("index") or 0) + 1) % len(rotation["persons"])
            task["assigned_to"] = [rotation["persons"][rotation["index"]]]

    @staticmethod
    def _reset_subtasks(task: dict) -> None:
        for subtask in task.get("subtasks") or []:
            subtask["done"] = False

    # ------------------------------------------------------------- history / events

    def _history_add(self, task: dict, action: str, by: str | None) -> None:
        self.data["history"].append(
            {
                "id": uuid.uuid4().hex,
                "task_id": task["id"],
                "title": task["title"],
                "list_id": task["list_id"],
                "action": action,
                "at": dt_util.now().isoformat(),
                "by": by,
            }
        )
        if len(self.data["history"]) > MAX_HISTORY:
            self.data["history"] = self.data["history"][-MAX_HISTORY:]

    def _fire(self, event: str, task: dict, by: str | None) -> None:
        self.hass.bus.async_fire(
            event,
            {
                "task_id": task["id"],
                "title": task["title"],
                "list_id": task["list_id"],
                "type": task.get("type"),
                "assigned_to": task.get("assigned_to"),
                "by": by,
            },
        )

    # ------------------------------------------------------------- daily tick

    async def async_minute_tick(self, now=None) -> None:
        """Fire pending task reminders (checked once per minute).

        The window since the last tick is persisted, so reminders that fall
        into an HA downtime are caught up on the next tick after restart
        (capped at 48 h) instead of being lost. Already-fired keys are
        persisted (debounced): delivery is at-least-once — only a hard crash
        within the save debounce right after a reminder can repeat it.

        meta["last_tick"] is only updated in memory here; it reaches disk
        piggybacked on every real save plus once per daily tick, which keeps
        the idle system free of periodic full-store writes."""
        now = now or dt_util.now()
        today = now.date()
        window_start = self._last_tick or now - timedelta(minutes=10)
        if now - window_start > timedelta(hours=48):
            window_start = now - timedelta(hours=48)
        self._last_tick = now
        self._meta()["last_tick"] = now.isoformat()
        fired_any = False
        await self._async_maybe_send_summary(now, window_start)
        for task in self.data["tasks"]:
            reminders = task.get("reminders") or []
            repeat = task.get("overdue_repeat") or 0
            if not reminders and not repeat:
                continue
            computed = self.computed_state(task, today)
            due_iso = computed.get("due")
            if not due_iso or computed.get("state") in ("done", "hidden", "error"):
                continue
            due_date = engine.parse_date(due_iso)
            time_str = task.get("due_time") or DEFAULT_REMINDER_TIME
            hour, minute = self._parse_hhmm(time_str) or (9, 0)
            due_dt = datetime.combine(due_date, time(hour, minute), tzinfo=now.tzinfo)
            for offset in reminders:
                offset = int(offset)
                key = (task["id"], due_iso, time_str, offset)
                if key in self._fired_reminders:
                    continue
                fire_at = due_dt - timedelta(minutes=offset)
                if window_start < fire_at <= now:
                    self._fired_reminders.add(key)
                    fired_any = True
                    _LOGGER.debug(
                        "Reminder for %r (due %s %s, %d min before) fires",
                        task["title"], due_iso, time_str, offset,
                    )
                    await self._async_deliver_reminder(task, due_iso, time_str, offset)
            if repeat:
                # Overdue nudge: the latest due + k * interval that has passed.
                # Only that one fires - a 1-minute interval after a long HA
                # downtime must not turn the catch-up window into a burst of
                # thousands of pushes. Stored as a negative offset so the dedup
                # key and the event payload keep their shape; only the newest
                # nudge key per task is kept so the store does not grow.
                step = timedelta(minutes=repeat)
                k = int((now - due_dt) / step)
                fire_at = due_dt + k * step
                offset = -k * repeat
                key = (task["id"], due_iso, time_str, offset)
                if k >= 1 and fire_at > window_start and key not in self._fired_reminders:
                    self._fired_reminders = {
                        f for f in self._fired_reminders
                        if not (f[0] == task["id"] and f[3] < 0)
                    }
                    self._fired_reminders.add(key)
                    fired_any = True
                    _LOGGER.debug(
                        "Overdue nudge for %r (due %s %s, %d min after) fires",
                        task["title"], due_iso, time_str, -offset,
                    )
                    await self._async_deliver_reminder(task, due_iso, time_str, offset, now, due_dt)
        if fired_any:
            self._persist_reminder_state()

    # ------------------------------------------------- location condition

    def _person_in_zone(self, person_id: str, zone_id: str) -> bool | None:
        """True/False when the person's location is known, None otherwise."""
        state = self.hass.states.get(person_id)
        if state is None or state.state in ("unknown", "unavailable", ""):
            return None
        if zone_id == "zone.home":
            return state.state == "home"
        zone = self.hass.states.get(zone_id)
        if zone is None:
            return None
        return state.state == zone.name

    def _condition_met(self, task: dict, person_id: str) -> bool:
        location = task.get("location") or {}
        inside = self._person_in_zone(person_id, location.get("zone", ""))
        if inside is None:
            return True  # unknown location: deliver rather than swallow
        return inside if location.get("mode") == LOCATION_MODE_INSIDE else not inside

    def _split_by_location(
        self, task: dict, persons: list[str] | None
    ) -> tuple[list[str] | None, list[str] | None]:
        """(ready, waiting) for a task with a location condition.

        Assigned task: per person. Unassigned task (persons None): any
        configured person counts; ready None = deliver to all targets,
        waiting None = nobody matches yet."""
        if persons is None:
            targets = self.entry.options.get(CONF_NOTIFY_TARGETS) or {}
            excluded = self.excluded_persons
            candidates = [p for p in targets if p not in excluded] or [
                s.entity_id for s in self.hass.states.async_all("person")
                if s.entity_id not in excluded
            ]
            if not candidates or any(self._condition_met(task, p) for p in candidates):
                return None, []
            return [], None
        ready = [p for p in persons if self._condition_met(task, p)]
        waiting = [p for p in persons if p not in ready]
        return ready, waiting

    async def _async_deliver_reminder(
        self, task: dict, due_iso: str, time_str: str, offset: int, now=None, due_dt=None
    ) -> None:
        """Fire the reminder event and push - immediately, or once the
        location condition of the task is met."""
        due_date = engine.parse_date(due_iso)
        if not task.get("location"):
            self._fire_reminder_event(task, due_iso, offset, now, due_dt)
            await self._async_notify_reminder(task, due_date, offset, now, due_dt)
            return
        persons = list(task.get("assigned_to") or []) or None
        ready, waiting = self._split_by_location(task, persons)
        if ready is None or ready:
            self._fire_reminder_event(task, due_iso, offset, now, due_dt, ready)
            await self._async_notify_reminder(task, due_date, offset, now, due_dt, ready)
        if waiting is None or waiting:
            # Only the newest held reminder per task survives: a later one
            # (or an overdue nudge) supersedes an older, still undelivered one.
            self._pending_location[task["id"]] = {
                "due": due_iso,
                "time": time_str,
                "offset": offset,
                "persons": waiting,
                "held_at": (now or dt_util.now()).isoformat(),
            }
            _LOGGER.debug(
                "Reminder for %r held until %s %s (%s)",
                task["title"], task["location"].get("mode"), task["location"].get("zone"),
                waiting or "any person",
            )
        else:
            self._pending_location.pop(task["id"], None)

    @callback
    def async_person_changed(self, event) -> None:
        """A person entity changed state: release held reminders."""
        if not self._pending_location:
            return
        self.hass.async_create_task(self._async_flush_pending())

    async def _async_flush_pending(self) -> None:
        now = dt_util.now()
        today = now.date()
        changed = False
        for task_id, pending in list(self._pending_location.items()):
            task = next((t for t in self.data["tasks"] if t["id"] == task_id), None)
            drop = task is None or not task.get("location")
            if not drop:
                computed = self.computed_state(task, today)
                due_iso = computed.get("due")
                time_str = task.get("due_time") or DEFAULT_REMINDER_TIME
                # Completed, hidden or re-scheduled meanwhile: the held
                # reminder is obsolete - exactly what a location condition
                # promises ("already ticked off before arriving -> silence").
                drop = (
                    computed.get("state") in ("done", "hidden", "error")
                    or due_iso != pending.get("due")
                    or time_str != pending.get("time")
                )
            if drop:
                del self._pending_location[task_id]
                changed = True
                continue
            persons = pending.get("persons")
            ready, waiting = self._split_by_location(task, persons)
            if ready is None or ready:
                offset = int(pending.get("offset") or 0)
                due_date = engine.parse_date(pending["due"])
                hour, minute = self._parse_hhmm(pending["time"]) or (9, 0)
                due_dt = datetime.combine(due_date, time(hour, minute), tzinfo=now.tzinfo)
                _LOGGER.debug("Held reminder for %r released (%s)", task["title"], ready or "any")
                self._fire_reminder_event(task, pending["due"], offset, now, due_dt, ready)
                await self._async_notify_reminder(task, due_date, offset, now, due_dt, ready)
                changed = True
                if waiting:
                    pending["persons"] = waiting
                else:
                    del self._pending_location[task_id]
            elif waiting is not None and waiting != persons:
                pending["persons"] = waiting
                changed = True
        if changed:
            self._persist_reminder_state()

    def _fire_reminder_event(
        self, task, due_iso, offset, now=None, due_dt=None, delivered_to=None
    ) -> None:
        data = {
            "task_id": task["id"],
            "title": task["title"],
            "list_id": task["list_id"],
            "assigned_to": task.get("assigned_to"),
            "due": due_iso,
            "due_time": task.get("due_time"),
            "offset_minutes": offset,
        }
        if offset < 0 and now is not None and due_dt is not None:
            data["days_overdue"] = (now.date() - due_dt.date()).days
        location = task.get("location")
        if location:
            data["zone"] = location.get("zone")
            data["location_mode"] = location.get("mode")
            # The persons this delivery is for (a subset of assigned_to when
            # the others are still waiting for their location to match).
            data["delivered_to"] = (
                list(delivered_to) if delivered_to is not None else task.get("assigned_to")
            )
        self.hass.bus.async_fire(EVENT_REMINDER, data)

    def _fire_moment(self, key: tuple) -> datetime:
        """The moment a fired-reminder key refers to (for pruning)."""
        try:
            due = engine.parse_date(str(key[1]))
            hour, minute = self._parse_hhmm(str(key[2])) or (9, 0)
            due_dt = datetime.combine(due, time(hour, minute), tzinfo=dt_util.now().tzinfo)
            return due_dt - timedelta(minutes=int(key[3]))
        except (ValueError, TypeError, IndexError):
            return dt_util.now()  # unparsable: keep, it costs nothing

    def _load_fired_reminders(self, stored: list) -> set[tuple[str, str, str, int]]:
        """Restore the fired-reminder keys, migrating the pre-v0.7.9 format.

        Keys used to be (task_id, offset, due_date) without the due time;
        since v0.7.9 they are (task_id, due_date, due_time, offset). Old keys
        get the task's current due time so a restart right after the update
        does not re-send reminders that fired within the catch-up window."""
        due_times = {
            t["id"]: t.get("due_time") or DEFAULT_REMINDER_TIME
            for t in self.data["tasks"]
        }
        keys: set[tuple[str, str, str, int]] = set()
        for key in stored:
            if len(key) == 4:
                keys.add((str(key[0]), str(key[1]), str(key[2]), int(key[3])))
            elif len(key) == 3 and key[0] in due_times:
                keys.add((str(key[0]), str(key[2]), due_times[key[0]], int(key[1])))
            else:
                _LOGGER.debug("Dropping fired-reminder key %s", key)
        return keys

    def _forget_fired_reminders(self, task_id: str) -> None:
        """Let a task's reminders fire again, e.g. after its time was edited.
        A reminder held back by the location condition is dropped as well."""
        keep = {k for k in self._fired_reminders if k[0] != task_id}
        held = self._pending_location.pop(task_id, None) is not None
        if keep != self._fired_reminders or held:
            self._fired_reminders = keep
            self._persist_reminder_state()

    def _persist_reminder_state(self) -> None:
        self._meta()["fired_reminders"] = [list(key) for key in self._fired_reminders]
        self._meta()["pending_location"] = dict(self._pending_location)
        self._schedule_save()

    async def _async_notify_reminder(
        self, task: dict, due_date, offset: int, now=None, due_dt=None, persons=None
    ) -> None:
        """Send the reminder to the notify services configured in the options.

        Assigned persons get their own target; unassigned tasks go to every
        configured target when that option is enabled. No targets configured
        means the events remain the only signal (as before).
        """
        targets = self.entry.options.get(CONF_NOTIFY_TARGETS) or {}
        assigned = task.get("assigned_to") or []
        recipients = assigned if persons is None else [p for p in assigned if p in persons]
        services = [targets[p] for p in recipients if targets.get(p)]
        if not assigned and self.entry.options.get(CONF_NOTIFY_UNASSIGNED_ALL):
            services = list(targets.values())
        if not services:
            _LOGGER.debug(
                "No notify target for %r (assigned to %s, targets %s); "
                "only the %s event was fired",
                task["title"], assigned or "nobody", sorted(targets), EVENT_REMINDER,
            )
            return
        lang = self._lang()
        if lang == "de":
            date_str = due_date.strftime("%d.%m.%Y")
        elif lang == "fr":
            date_str = due_date.strftime("%d/%m/%Y")
        else:
            date_str = due_date.isoformat()
        due_time = task.get("due_time")
        days = (now.date() - due_dt.date()).days if now and due_dt else 0
        if lang == "de":
            if offset < 0:
                title = "Aufgabe überfällig"
                since = f"seit {days} Tag{'en' if days != 1 else ''} " if days > 0 else ""
                message = f"{task['title']} — {since}überfällig, fällig am {date_str}"
            else:
                title = "Aufgabe fällig" if offset == 0 else "Erinnerung"
                message = f"{task['title']} — fällig am {date_str}"
            if due_time:
                message += f" um {self._fmt_time(due_time, lang)}"
        elif lang == "fr":
            if offset < 0:
                title = "Tâche en retard"
                since = f" depuis {days} jour{'s' if days != 1 else ''}" if days > 0 else ""
                message = f"{task['title']} — en retard{since}, prévue le {date_str}"
            else:
                title = "Tâche à faire" if offset == 0 else "Rappel"
                message = f"{task['title']} — prévue le {date_str}"
            if due_time:
                message += f" à {self._fmt_time(due_time, lang)}"
        else:
            if offset < 0:
                title = "Task overdue"
                since = f"{days} day{'s' if days != 1 else ''} " if days > 0 else ""
                message = f"{task['title']} — {since}overdue, was due {date_str}"
            else:
                title = "Task due" if offset == 0 else "Reminder"
                message = f"{task['title']} — due {date_str}"
            if due_time:
                message += f" at {self._fmt_time(due_time, lang)}"
        plain = {"title": title, "message": message}
        services = list(dict.fromkeys(services))
        companions = [s for s in services if is_companion(s)]
        actionable = plain
        if companions:
            due_iso = due_date.isoformat()
            actionable = reminder_payload(
                **plain,
                task_id=task["id"],
                due_iso=due_iso,
                lang=lang,
                dashboard=normalize_dashboard(
                    self.entry.options.get(CONF_NOTIFICATION_DASHBOARD)
                ),
            )
            shown = self._active_pushes.get(task["id"], {}).get("services", [])
            self._active_pushes[task["id"]] = {
                "due": due_iso,
                "services": list(dict.fromkeys([*shown, *companions])),
            }
            self._persist_active_pushes()
        for service in services:
            try:
                await self.hass.services.async_call(
                    "notify", service, actionable if is_companion(service) else plain
                )
            except Exception:  # noqa: BLE001 - one broken target must not stop the rest
                _LOGGER.exception("Could not send reminder via notify.%s", service)

    # ------------------------------------------------ reminders on phones

    def _persist_active_pushes(self) -> None:
        self._meta()["active_pushes"] = dict(self._active_pushes)
        self._schedule_save()

    @callback
    def _dismiss_push(self, task_id: str) -> None:
        """Remove a task's reminder from exactly the phones that got one."""
        push = self._active_pushes.pop(task_id, None)
        if push is None:
            return
        self._persist_active_pushes()
        self.hass.async_create_task(
            self._async_clear_push(task_id, push["services"])
        )

    async def _async_clear_push(self, task_id: str, services: list[str]) -> None:
        for service in services:
            if not self.hass.services.has_service("notify", service):
                continue  # device removed meanwhile
            try:
                await self.hass.services.async_call(
                    "notify", service, clear_payload(task_id)
                )
            except Exception:  # noqa: BLE001 - one broken target must not stop the rest
                _LOGGER.exception("Could not clear reminder via notify.%s", service)

    async def async_notification_action(self, event) -> None:
        """"Mark done" was pressed on a reminder in the Companion App."""
        parsed = parse_done_action(event.data.get("action"))
        if parsed is None:
            return  # some other integration's or automation's button
        task_id, due_iso = parsed
        by = None
        if event.context.user_id:
            user = await self.hass.auth.async_get_user(event.context.user_id)
            by = user.name if user else None
        # No await from here on: two phones answering at the same moment must
        # not both pass the check below.
        task = next((t for t in self.data["tasks"] if t["id"] == task_id), None)
        push = self._active_pushes.get(task_id)
        current = self.computed_state(task, self._today()).get("due") if task else None
        if (
            task is None
            or push is None
            or push["due"] != due_iso
            or (current and current != due_iso)
        ):
            _LOGGER.debug(
                "Ignoring 'done' for task %s due %s: already handled", task_id, due_iso
            )
            return
        self.complete_task(task_id, by=by)

    # --------------------------------------------------- daily summary

    def _summary_entries(self, today: date) -> list[tuple[dict, str, dict]]:
        """Open tasks for the daily summary: due/overdue tasks always, period
        tasks only once their period is about to end."""
        entries: list[tuple[dict, str, dict]] = []
        for task in self.data["tasks"]:
            computed = self.computed_state(task, today)
            state = computed.get("state")
            if state in ("due", "overdue"):
                entries.append((task, state, computed))
            elif state == "period_open":
                period = task.get("period") or "week"
                try:
                    start = engine.parse_date(task.get("period_start")) or engine.period_start(period, today)
                except (ValueError, TypeError):
                    start = engine.period_start(period, today)
                days_left = (engine.next_period(period, start) - today).days
                if days_left <= SUMMARY_PERIOD_LEAD.get(period, 2):
                    entries.append((task, "period", computed))
        return entries

    def _summary_line(self, task: dict, kind: str, computed: dict, lang: str) -> str:
        if kind == "overdue":
            n = int(computed.get("due_count") or 1)
            if n > 1:
                suffix = {"de": f"{n}× fällig", "fr": f"à faire {n}×"}.get(lang, f"{n}× due")
            else:
                suffix = {"de": "überfällig", "fr": "en retard"}.get(lang, "overdue")
        elif kind == "due":
            due_time = task.get("due_time")
            if due_time:
                at = self._fmt_time(due_time, lang)
                suffix = {
                    "de": f"heute {at}", "fr": f"aujourd'hui à {at}",
                }.get(lang, f"today {at}")
            else:
                suffix = {"de": "heute fällig", "fr": "à faire aujourd'hui"}.get(lang, "due today")
        else:
            week = (task.get("period") or "week") == "week"
            if lang == "de":
                suffix = "noch diese Woche" if week else "noch diesen Monat"
            elif lang == "fr":
                suffix = "d'ici la fin de la semaine" if week else "d'ici la fin du mois"
            else:
                suffix = "this week" if week else "this month"
        return f"- {task['title']} ({suffix})"

    def _fmt_time(self, hhmm: str, lang: str) -> str:
        """A due time for notification texts in the configured clock format:
        24 h '14:30' (German '14:30 Uhr'), 12 h '2:30 PM'."""
        parsed = self._parse_hhmm(hhmm)
        if parsed is None:
            return str(hhmm)
        hour, minute = parsed
        if (self.entry.options or {}).get(CONF_TIME_FORMAT) == TIME_FORMAT_12:
            return f"{(hour % 12) or 12}:{minute:02d} {'AM' if hour < 12 else 'PM'}"
        text = f"{hour:02d}:{minute:02d}"
        return f"{text} Uhr" if lang == "de" else text

    def _lang(self) -> str:
        """Notification language: 'de', 'fr' or 'en' (fallback)."""
        lang = (self.hass.config.language or "en").lower()
        for code in ("de", "fr"):
            if lang.startswith(code):
                return code
        return "en"

    async def _async_maybe_send_summary(self, now, window_start) -> None:
        options = self.entry.options
        if not options.get(CONF_SUMMARY_ENABLED):
            return
        time_str = options.get(CONF_SUMMARY_TIME) or DEFAULT_SUMMARY_TIME
        hour, minute = self._parse_hhmm(time_str) or (8, 0)
        fire_at = datetime.combine(now.date(), time(hour, minute), tzinfo=now.tzinfo)
        if not (window_start < fire_at <= now):
            return
        if self._summary_sent == now.date():
            return
        self._summary_sent = now.date()
        self._meta()["summary_sent"] = now.date().isoformat()
        self._schedule_save()
        await self._async_send_summary(now.date())

    async def _async_send_summary(self, today: date) -> None:
        options = self.entry.options
        entries = self._summary_entries(today)
        lang = self._lang()
        targets = options.get(CONF_NOTIFY_TARGETS) or {}
        per_service: dict[str, list[str]] = {}
        for task, kind, computed in entries:
            line = self._summary_line(task, kind, computed, lang)
            assigned = task.get("assigned_to") or []
            services = [targets[p] for p in assigned if targets.get(p)]
            if not assigned and options.get(CONF_NOTIFY_UNASSIGNED_ALL):
                services = list(targets.values())
            for service in dict.fromkeys(services):
                per_service.setdefault(service, []).append(line)
        for service, lines in per_service.items():
            n = len(lines)
            if lang == "de":
                title = "1 offene Aufgabe" if n == 1 else f"{n} offene Aufgaben"
            elif lang == "fr":
                title = "1 tâche ouverte" if n == 1 else f"{n} tâches ouvertes"
            else:
                title = "1 open task" if n == 1 else f"{n} open tasks"
            try:
                message = "\n".join(lines)
                await self.hass.services.async_call(
                    "notify",
                    service,
                    summary_payload(title=title, message=message)
                    if is_companion(service)
                    else {"title": title, "message": message},
                )
            except Exception:  # noqa: BLE001 - one broken target must not stop the rest
                _LOGGER.exception("Could not send summary via notify.%s", service)
        self._refresh_persistent(force=True)

    @callback
    def _refresh_persistent(self, force: bool = False) -> None:
        """Keep the HA notification-center summary in sync with the data.

        Created/replaced at summary time (force=True); afterwards updated on
        every data change and dismissed once nothing is open any more.
        """
        options = self.entry.options
        if not (options.get(CONF_SUMMARY_ENABLED) and options.get(CONF_SUMMARY_PERSISTENT)):
            return
        if not self._persistent_active and not force:
            return
        lang = self._lang()
        entries = self._summary_entries(self._today())
        if not entries:
            persistent_notification.async_dismiss(self.hass, SUMMARY_NOTIFICATION_ID)
            self._persistent_active = False
            return
        lines = [self._summary_line(t, k, c, lang) for t, k, c in entries]
        persistent_notification.async_create(
            self.hass,
            "\n".join(lines),
            title={"de": "Offene Aufgaben", "fr": "Tâches ouvertes"}.get(lang, "Open tasks"),
            notification_id=SUMMARY_NOTIFICATION_ID,
        )
        self._persistent_active = True

    async def async_daily_tick(self, _now=None) -> None:
        """Midnight housekeeping: roll periods, fire due/overdue events."""
        # Prune fired-reminder keys once their fire moment is safely in the past
        # (older than the 48 h restart catch-up window can ever look back).
        # Overdue nudges carry negative offsets, so the fire moment - not the
        # due date - is what must be old enough.
        cutoff = dt_util.now() - timedelta(days=7)
        pruned = {k for k in self._fired_reminders if self._fire_moment(k) >= cutoff}
        if pruned != self._fired_reminders:
            self._fired_reminders = pruned
            self._persist_reminder_state()
        self.normalize()
        today = self._today()
        for task in self.data["tasks"]:
            computed = self.computed_state(task, today)
            state = computed.get("state")
            if state == "due":
                self._fire(EVENT_DUE, task, None)
            elif state == "overdue":
                self._fire(EVENT_OVERDUE, task, None)
        # One save per day also bounds how stale the persisted last_tick can
        # get on an idle system (the catch-up window tolerates up to 48 h).
        self._schedule_save()
        self.notify()
