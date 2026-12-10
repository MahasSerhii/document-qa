# 0004. Project layout and UI rules

Status: accepted

## Context

The app is built by one author with an AI assistant, so the structure has to be predictable: a file for a given purpose must have exactly one obvious home, and rules must be checkable by tools instead of memory.

## Decision

Layout
- Three independent projects at the root (`backend`, `frontend`, `parser`) with their own lockfiles. No workspaces, no root `node_modules`, no shared package. The backend owns the API contract and the frontend receives generated types.
- Backend folders are organised by kind (`api`, `services`, `repositories`, `models`, `constants`, `utils`, `providers`, `modules`, `exceptions`, `config`, `scripts`, `tests`). A feature is found by its file prefix.
- Frontend folders: `app`, `components`, `design-system`, `hooks`, `requests`, `contexts`, `locales`, `constants`, `types`, `utils`, `generated`, `tests`. Imports use path aliases.
- Every file stays under 300 lines (locales excepted). Every util has a test. Tests mirror source folders.
- Code carries no comments; explanations belong in the guide, README and `.env.example`.

UI
- One design system with a story per component. Shared Tailwind class strings live in `design-system/styles/*.styles.ts`; colours come from tokens in `globals.css`.
- New needs extend an existing component with a prop or variant (for example `Button` sizes and `spinner`) instead of adding a similar component.
- Conditional JSX uses `<Show>` / `<Hide>`. All visible text goes through `t()` and exists in en, uk, cs and de.
- Buttons are disabled while their async action runs.
- Language: a stored choice wins, then the browser language when supported, then English; `<html lang>` follows the locale; a detected language is not stored.
- Header, spacing and the language dropdown match the author's portfolio site (page container 1360 px, 16 px side padding, 28 px gap, 38 px high pill buttons).

## Consequences

Rules are enforced by ESLint, TypeScript, guard tests (util coverage, locale parity) and the code-review scanner. A change that needs to break a rule must update this record first.
