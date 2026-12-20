"""Companion App payloads for Better ToDo notifications.

Reminders carry a "Mark done" button, a tap target and a stable tag per task.
Only Companion App services understand these fields, every other notify
service keeps receiving a plain title and message.
"""

from __future__ import annotations

from typing import Any
from urllib.parse import urlsplit

from .const import (
    NOTIFICATION_ACTION_DONE_PREFIX,
    NOTIFICATION_TAG_PREFIX,
    SUMMARY_NOTIFICATION_ID,
)

# Button labels for the "Mark done" action, keyed by the manager's _lang().
DONE_ACTION_TITLE = {"de": "Erledigt", "fr": "Terminé", "en": "Mark done"}

# Android notification channel; also its name in the phone's settings.
NOTIFICATION_CHANNEL = "Better ToDo"


def is_companion(service: str) -> bool:
    """True for the notify service of a Companion App device."""
    return service.startswith("mobile_app_")


def done_action_id(task_id: str, due_iso: str) -> str:
    """Action id of the button. It names the occurrence, so a notification
    left over on another phone can never complete the next one."""
    return f"{NOTIFICATION_ACTION_DONE_PREFIX}{task_id}_{due_iso}"


def parse_done_action(action: Any) -> tuple[str, str] | None:
    """(task id, due date) of a 'Mark done' action, None for anything else."""
    if not isinstance(action, str) or not action.startswith(
        NOTIFICATION_ACTION_DONE_PREFIX
    ):
        return None
    task_id, _, due_iso = action[len(NOTIFICATION_ACTION_DONE_PREFIX):].rpartition("_")
    return (task_id, due_iso) if task_id and due_iso else None


def normalize_dashboard(value: Any) -> str:
    """Dashboard path as entered in the options. A pasted full address is
    reduced to its path; empty means: tapping opens no particular view."""
    parts = urlsplit(str(value or "").strip())
    path = parts.path.strip("/")
    if not path:
        return ""
    return f"/{path}" + (f"?{parts.query}" if parts.query else "")


def reminder_payload(
    *, title: str, message: str, task_id: str, due_iso: str, lang: str, dashboard: str
) -> dict[str, Any]:
    """Service data of one task reminder for a Companion App device."""
    data: dict[str, Any] = {
        "tag": f"{NOTIFICATION_TAG_PREFIX}{task_id}",
        "channel": NOTIFICATION_CHANNEL,
        "importance": "high",
        # Wakes a dozing Android phone. Deliberately no "ttl: 0": that would
        # discard the reminder for a phone that is offline at this moment.
        "priority": "high",
        "push": {"interruption-level": "time-sensitive"},
        "actions": [
            {
                "action": done_action_id(task_id, due_iso),
                "title": DONE_ACTION_TITLE.get(lang, DONE_ACTION_TITLE["en"]),
            }
        ],
    }
    if dashboard:
        target = f"{dashboard}{'&' if '?' in dashboard else '?'}bt_task={task_id}"
        data["clickAction"] = target  # Android
        data["url"] = target  # iOS
    return {"title": title, "message": message, "data": data}


def clear_payload(task_id: str) -> dict[str, Any]:
    """Service data that removes a task's reminder from a device."""
    return {
        "message": "clear_notification",
        "data": {"tag": f"{NOTIFICATION_TAG_PREFIX}{task_id}", "priority": "high"},
    }


def summary_payload(*, title: str, message: str) -> dict[str, Any]:
    """Service data of the daily summary: the new one replaces yesterday's."""
    return {
        "title": title,
        "message": message,
        "data": {"tag": SUMMARY_NOTIFICATION_ID, "priority": "high"},
    }
