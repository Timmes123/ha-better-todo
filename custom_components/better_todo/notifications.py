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
)

# Button labels for the "Mark done" action, keyed by _lang() codes.
DONE_ACTION_TITLE = {
    "de": "Erledigt",
    "fr": "Terminé",
    "en": "Mark done",
}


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


def reminder_notify_payload(
    *,
    title: str,
    message: str,
    task_id: str,
    lang: str,
    dashboard: str | None,
) -> dict[str, Any]:
    """Full ``notify`` service data for one task reminder.

    Includes a stable ``tag``, a localized Mark-done action, and both
    Android (``clickAction``) and iOS (``url``) tap targets when a dashboard
    path is configured.
    """
    tag = notification_tag(task_id)
    data: dict[str, Any] = {
        "tag": tag,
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
    return {"title": title, "message": message, "data": data}


def clear_notify_payload(task_id: str) -> dict[str, Any]:
    """``notify`` service data that dismisses a task's Companion notification."""
    return {
        "message": "clear_notification",
        "data": {"tag": notification_tag(task_id)},
    }


def dashboard_from_options(options: dict | None) -> str:
    """Configured dashboard path, falling back to the default."""
    options = options or {}
    raw = options.get(CONF_NOTIFICATION_DASHBOARD)
    if raw is None:
        return DEFAULT_NOTIFICATION_DASHBOARD
    return str(raw)
