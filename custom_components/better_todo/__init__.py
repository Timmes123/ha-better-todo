"""The Better ToDo integration."""

from __future__ import annotations

import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import (
    TrackStates,
    async_track_state_change_filtered,
    async_track_time_change,
)
from homeassistant.loader import async_get_integration

from .const import (
    DOMAIN,
    EVENT_MOBILE_APP_NOTIFICATION_ACTION,
    FEATURE_CALENDAR,
    FEATURE_TODO_MIRROR,
)
from .frontend import async_setup_frontend
from .llm_api import async_register_llm_api
from .manager import BetterTodoManager
from .services import async_register_services, async_remove_services
from .websocket_api import async_register_websocket

_LOGGER = logging.getLogger(__name__)

PLATFORMS_KEY = f"{DOMAIN}_platforms"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Better ToDo from a config entry."""
    manager = BetterTodoManager(hass, entry)
    await manager.async_load()
    hass.data[DOMAIN] = manager

    async_register_websocket(hass)
    async_register_services(hass)
    # "Better ToDo" as a tool set for Assist conversation agents; the entry
    # unload (every options save) unregisters it again.
    try:
        entry.async_on_unload(async_register_llm_api(hass))
    except HomeAssistantError as err:
        _LOGGER.warning("Better ToDo LLM API not registered: %s", err)

    features = manager.features
    platforms = []
    if features.get(FEATURE_TODO_MIRROR):
        platforms.append("todo")
    if features.get(FEATURE_CALENDAR):
        platforms.append("calendar")
    hass.data[PLATFORMS_KEY] = platforms
    if platforms:
        await hass.config_entries.async_forward_entry_setups(entry, platforms)

    integration = await async_get_integration(hass, DOMAIN)
    version = str(integration.version)
    manager.version = version

    async def _setup_frontend(_event=None) -> None:
        await async_setup_frontend(hass, version)

    if hass.is_running:
        hass.async_create_task(_setup_frontend())
    else:
        # A once-listener removes itself after firing. Handing its unsubscribe
        # to async_on_unload would then make every entry unload (each options
        # save) log "Unable to remove unknown job listener".
        pending = {"unsub": None}

        async def _on_started(event) -> None:
            pending["unsub"] = None
            await _setup_frontend(event)

        pending["unsub"] = hass.bus.async_listen_once(
            EVENT_HOMEASSISTANT_STARTED, _on_started
        )

        def _cancel_started_listener() -> None:
            if pending["unsub"] is not None:
                pending["unsub"]()
                pending["unsub"] = None

        entry.async_on_unload(_cancel_started_listener)

    # Options changes reload the entry via OptionsFlowWithReload (config_flow).
    entry.async_on_unload(
        async_track_time_change(
            hass, manager.async_daily_tick, hour=0, minute=0, second=30
        )
    )
    entry.async_on_unload(
        async_track_time_change(hass, manager.async_minute_tick, second=0)
    )
    # Reminders with a location condition wait for the person to enter or
    # leave their zone; person entities are the signal for that.
    entry.async_on_unload(
        async_track_state_change_filtered(
            hass, TrackStates(False, set(), {"person"}), manager.async_person_changed
        ).async_remove
    )
    # Companion App actionable notification: "Mark done" on a task reminder.
    entry.async_on_unload(
        hass.bus.async_listen(
            EVENT_MOBILE_APP_NOTIFICATION_ACTION, manager.async_notification_action
        )
    )

    manager.notify()
    _LOGGER.info("Better ToDo %s loaded", version)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    platforms = hass.data.pop(PLATFORMS_KEY, [])
    if platforms:
        await hass.config_entries.async_unload_platforms(entry, platforms)
    async_remove_services(hass)
    manager: BetterTodoManager | None = hass.data.pop(DOMAIN, None)
    if manager:
        await manager.async_save_now()
    return True
