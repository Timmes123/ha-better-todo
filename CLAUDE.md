# HA-betterTodo

Custom Home Assistant integration for a flexible, free todo list with its own Lovelace card. Public on GitHub (account: **Timmes123**) and in the HACS default store since v1.0.0. It has real external users.

## Project status (2026-12-20)

- Repo: **github.com/Timmes123/ha-better-todo** (public, MIT). Stable: **v1.2.0**. Pre-release: **v1.3.1** (reminders with a done button, card option to hide tasks until their due time), running on the user's live HA. Check `gh release list` for the current state.
- Tools: git, Python 3.14, Node.js 24, `gh` CLI (at `C:\Program Files\GitHub CLI\gh.exe` — not on PATH in tool shells) authenticated as Timmes123.
- The user's live HA instance is reachable via MCP. Since HA 2026.11 HACS is the built-in **Marketplace**. WS commands can be tested via `ha_call_service(ws_command="better_todo/...")`.
- The dashboard "Better ToDo" (`/better-todo/aufgaben`) and the lists on the live HA hold the user's **real tasks**. Tests use their own clearly named tasks and a temporary view, both removed afterwards.
- CI (hassfest, HACS action, card version = manifest version) must be green before a release.
- All features are original clean-room work; do not name or reference third-party integrations anywhere in the repo (public files!) — user's explicit wish.
- Gotchas learned: hassfest rejects `{...}` braces and UTF-8 BOMs in translation files (PowerShell 5.1 `Set-Content -Encoding utf8` writes a BOM — use `[System.IO.File]::WriteAllText` with `UTF8Encoding($false)`).
- File line endings are mixed (CRLF and LF); keep each file's own, `sed -i` in Git Bash converts CRLF to LF.
- Storage changes must load data of every older version without loss.
- **Feature requirements are specified and agreed** — see `SPEC.md` (the authoritative design document; keep it updated when decisions change). Key decisions: fully custom data model (no HA todo entities as source of truth), 4 task types incl. plan-based vs. completion-based recurrence and weekly/monthly habit tasks with streaks, overdue = single task with "n× fällig" counter (complete one or all; no stacking), rotation assignment with per-task person pool, central feature toggles in the options flow, card shipped by the integration (single HACS repo).

## Hard rule: deployment only via HACS releases

The user explicitly forbade direct file deployment into their Home Assistant (no `ha_write_file` for integration code, no manual copying into `custom_components/`). Every change, including debug iterations, goes the official route:

1. Develop locally in this folder
2. Commit, bump version in `manifest.json` and `CARD_VERSION` in the card (CI checks that they match)
3. Tag + publish a GitHub release with `gh`, always as **pre-release**; stable only by promoting a proven version when the user says so. Since v0.5.0 `hacs.json` has `zip_release: true` / `filename: better_todo.zip`: build the asset with `git archive -o better_todo.zip <tag>:custom_components/better_todo` (tracked files only, contents at zip root), create the release as **draft** with the asset attached, then publish — a release without the asset breaks HACS install/update for that version
4. Update the integration via HACS / Marketplace (can be driven over MCP)
5. Restart HA, verify via logs/entities over MCP, then test every new feature live with a real test task

Slower debugging is accepted; HACS must always be the single source of truth.

## Conventions

- User speaks German — respond in German.
- HA timezone: Europe/Berlin.
- GitHub comments are only posted after the user has seen and approved the exact text.
