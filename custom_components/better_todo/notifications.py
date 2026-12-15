"""Companion App notification helpers for Better ToDo reminders.

Builds actionable payloads (Mark done + deep link) and parses the action
ids that the Companion App posts back as ``mobile_app_notification_action``.
"""

from __future__ import annotations

from typing import Any

from .const import (
    CONF_NOTIFICATION_DASHBOARD,
    DEFAULT_NOTIFICATION_DASHBOARD,
    NOTIFICATION_ACTION_DONE_PREFIX,
    NOTIFICATION_TAG_PREFIX,
    SUMMARY_NOTIFICATION_ID,
)

# Button labels for the "Mark done" action, keyed by _lang() codes.
DONE_ACTION_TITLE = {
    "de": "Erledigt",
    "fr": "Terminé",
    "en": "Mark done",
}

# Android Companion notification channel for Better ToDo pushes.
NOTIFICATION_CHANNEL = "Better ToDo rappels"


def notification_tag(task_id: str) -> str:
    """Stable per-task tag so reminders can be replaced and cleared."""
    return f"{NOTIFICATION_TAG_PREFIX}{task_id}"


def done_action_id(task_id: str) -> str:
    """Action id encoded into Companion actionable notifications."""
    return f"{NOTIFICATION_ACTION_DONE_PREFIX}{task_id}"


def parse_done_action(action: str | None) -> str | None:
    """Return the task id if *action* is a Better ToDo 'Mark done' action."""
    if not action or not isinstance(action, str):
        return None
    if not action.startswith(NOTIFICATION_ACTION_DONE_PREFIX):
        return None
    task_id = action[len(NOTIFICATION_ACTION_DONE_PREFIX) :]
    return task_id or None


def task_open_path(dashboard: str | None, task_id: str) -> str | None:
    """Dashboard URL that opens a task (query ``bt_task``).

    Empty / whitespace dashboard disables the deep link.
    """
    path = (dashboard if dashboard is not None else DEFAULT_NOTIFICATION_DASHBOARD).strip()
    if not path:
        return None
    if not path.startswith("/"):
        path = f"/{path}"
    sep = "&" if "?" in path else "?"
    return f"{path}{sep}bt_task={task_id}"


def ensure_immediate_delivery(data: dict[str, Any]) -> dict[str, Any]:
    """Android FCM: deliver now (ttl 0) at high priority unless already set."""
    data.setdefault("ttl", 0)
    if "priority" not in data:
        data["priority"] = "high"
    return data


def reminder_notify_payload(
    *,
    title: str,
    message: str,
    task_id: str,
    lang: str,
    dashboard: str | None,
) -> dict[str, Any]:
    """Full ``notify`` service data for one task reminder.

    Includes a stable ``tag``, a localized Mark-done action, Android/iOS
    immediate-delivery fields, and both Android (``clickAction``) and iOS
    (``url``) tap targets when a dashboard path is configured.
    """
    tag = notification_tag(task_id)
    data: dict[str, Any] = {
        "tag": tag,
        "group": tag,
        "channel": NOTIFICATION_CHANNEL,
        "importance": "high",
        "push": {"interruption-level": "time-sensitive"},
        "actions": [
            {
                "action": done_action_id(task_id),
                "title": DONE_ACTION_TITLE.get(lang, DONE_ACTION_TITLE["en"]),
            }
        ],
    }
    open_path = task_open_path(dashboard, task_id)
    if open_path:
        data["clickAction"] = open_path
        data["url"] = open_path
    ensure_immediate_delivery(data)
    return {"title": title, "message": message, "data": data}


def clear_notify_payload(task_id: str) -> dict[str, Any]:
    """``notify`` service data that dismisses a task's Companion notification."""
    data: dict[str, Any] = {"tag": notification_tag(task_id)}
    ensure_immediate_delivery(data)
    return {
        "message": "clear_notification",
        "data": data,
    }


def summary_notify_payload(*, title: str, message: str) -> dict[str, Any]:
    """``notify`` service data for the daily open-task summary."""
    data: dict[str, Any] = {
        "tag": SUMMARY_NOTIFICATION_ID,
        "group": SUMMARY_NOTIFICATION_ID,
        "channel": NOTIFICATION_CHANNEL,
        "importance": "high",
    }
    ensure_immediate_delivery(data)
    return {"title": title, "message": message, "data": data}


def dashboard_from_options(options: dict | None) -> str:
    """Configured dashboard path, falling back to the default."""
    options = options or {}
    raw = options.get(CONF_NOTIFICATION_DASHBOARD)
    if raw is None:
        return DEFAULT_NOTIFICATION_DASHBOARD
    return str(raw)
