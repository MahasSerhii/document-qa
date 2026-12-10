# Document Q&A (RAG): guide

The current state of the app, how to work on it, and a record of bugs and their solutions. Update it with every important change: add the change to the matching section, and add every bug with its cause and fix to "Bugs and solutions". Check that section first when a bug appears. Older history lives in git.

## Rules every change must follow

- Strict TypeScript: enums instead of string unions (3+ members); no `any`; no `unknown` in API code.
- Files stay under 300 lines (locale files excepted). Look for an existing component, helper or util before adding one; add a prop or variant (cva) instead of a near-duplicate component.
- Conditional JSX uses `<Show>` / `<Hide>`; user-facing text goes through `t()` and exists in en, uk, cs and de.
- No comments in code. Explanations live in this guide, the README and `.env.example`. Tool markers stay (`@std-exception`, `eslint-disable`, `@ts-*`, `/// <reference>`).
- `useMemo` / `useCallback` for derived data and handlers; buttons are blocked while their async call runs (`useAsyncAction`).
- Backend errors are typed `AppException` subclasses mapped to one error body.
- Vitest in both projects. Every util has a test: `frontend/src/tests/utils-coverage.test.ts` and `backend/src/tests/utils-coverage.spec.ts` fail when one is missing.
- New files go by kind: backend `src/services|utils|constants|api/...`, frontend components in `src/components`, UI kit in `src/design-system/<Component>/` with its story, tests under `src/tests` mirroring the source folders.
- Before finishing run `npm run verify` (install, lint, typecheck, tests for both) and, with the sibling `code-review` folder present, `npm run check:fe` and `npm run check:be`.

## Structure

- `backend/`: NestJS 11 on Fastify, yarn 1 (`yarn.lock`; never run `npm install` here). One folder per kind in `src/`: `api/` (controllers, requests, responses, filters, docs), `services/`, `repositories/` (SQL only), `models/`, `constants/`, `utils/`, `providers/` (OpenAI, Ollama, fake), `modules/`, `tests/`. `schema.sql` is the only schema file (no migrations; it adjusts in place and `alignEmbeddingDimensions` rebuilds when the vector size changes).
- `frontend/`: Next.js 15, React 19, Tailwind 4, npm (`package-lock.json`). `src/components`, `src/design-system` (one folder per component with a story; barrel `@design-system`), `src/hooks`, `src/requests` (all HTTP calls), `src/contexts`, `src/locales` (en, uk, cs, de), `src/utils`, `src/generated` (do not edit), `src/tests`, `e2e/` (Playwright).
- `parser/`: Python 3.12 FastAPI + PyMuPDF + Tesseract (eng, ukr, ces, deu), one file `main.py`; dependencies in the root `pyproject.toml` and `uv.lock`.
- `scripts/`: `use-env.mjs` (builds `.env` from `.env.example` plus `env/<preset>.overrides.env`), `copy-contract.mjs`, `supervise.mjs` (restarts the frontend dev server after a crash), `run-api-and-worker.mjs` (starts the API and the ingestion worker).
- `docs/`: `adr/` (decision records), `install-windows.md`. `.github/`: CI, Dependabot.
- No root `node_modules`, workspaces or `shared/` folder. The backend owns the API contract: `npm run generate:types` (root) exports OpenAPI, runs `@hey-api/openapi-ts` into `frontend/src/generated/openapi` and copies enums, constants and request schemas into `frontend/src/generated`. Run it after changing any request or response schema, enum or constant.

## Where things live (quick map)

- Enum, constant or limit: `backend/src/constants/*.ts`, then `npm run generate:types`.
- Request shape: `backend/src/api/requests/*.request.ts`; response shape: `backend/src/api/responses/*.response.ts` with `.meta({ id })`; then `npm run generate:types`.
- New text: add the key to `frontend/src/locales/en.ts`, `uk.ts`, `cs.ts` and `de.ts` (a test checks identical keys and placeholders).
- New HTTP call: a function in the matching `frontend/src/requests/*.requests.ts`; never `fetch` in a component or hook.
- UI primitive or variant: `frontend/src/design-system/<Component>/`; shared Tailwind classes in `design-system/styles/*.styles.ts`; theme tokens in `src/app/globals.css`.
- Settings: `.env.example` documents every variable, `backend/src/config/env.schema.ts` validates them, presets are `env/ollama.overrides.env` and `env/openai.overrides.env`.
- The built-in "About this demo" document: `backend/src/constants/default-document.content.ts` (re-indexed at start when its text changes). The golden-question tests use phrases from it, so keep them when editing.

## What the app does today

- **Documents:** upload PDF, scanned PDF, PNG, JPG, WebP, DOCX, XLS/XLSX (5000 rows per sheet), Markdown or text up to 10 MB, or add a public URL (robots.txt respected, SSRF-safe with pinned DNS, redirects, size and time capped). PDFs and images are read by the parser service (text layer first, OCR for pages without one). Text is chunked (about 900 characters, overlap 150), emails and phone numbers masked, passages embedded, everything stored in PostgreSQL with pgvector. The document list has an extension badge, a count, a search box, per-document on/off switch, description (200 characters) and a preview with the cited passage highlighted. Documents are kept `DOCUMENT_TTL_DAYS` (7); stored answers `QUERY_RETENTION_DAYS` (30).
- **Ingestion:** a queue table (`ingest_jobs`, `FOR UPDATE SKIP LOCKED`) worked by a separate worker process by default (`INGEST_MODE=separate`; `inline` works it inside the API). Parsing never runs in the API process in separate mode.
- **Search:** keyword, vector or hybrid (reciprocal-rank fusion, k = 60), chosen per question. Each chunk stores its text-search config (`english`, `german`, `simple`) detected per document; Czech and Ukrainian use prefix matching on a light ending-stripper (`utils/light-stemmer.ts`). Weak matches are refused before the model is called (`MIN_RETRIEVAL_SCORE` 0.30, `MIN_KEYWORD_SCORE` 0.12).
- **Answers:** streamed over SSE. The prompt is fitted to `MAX_PROMPT_TOKENS` (tiktoken `o200k_base`): oldest history first, then the last passages. The model cites `[n]`; the server maps each marker to a stored passage and quotes a verbatim sentence. A citation is kept only if its sentence shares word stems with the passage and every number and code-like name (`MAX_DOCUMENTS`) of the sentence occurs in it; without markers, a source is attached only if one answer sentence passes the same check; no supported citation means the usual "I don't know based on these documents". The final stream event carries `retrieval: { mode, passages }`, shown under each answer with tokens, cost and latency.
- **Conversation:** stored per browser in `chat_turns` (random visitor id in `localStorage`, header `x-session-id`, 24 h idle expiry, `CONTEXT_MESSAGES` default 5). Small talk (greetings, thanks, who are you) is answered in four languages without retrieval or a model. A repeated question is answered afresh (its earlier turn is left out of the prompt). The newest question can be edited in place; New chat clears the history. The answer language follows the language picker.
- **Models:** server default (`fake` offline, `ollama`, `openai`) or a choice per question: local Ollama models (re-read every 15 s), ChatGPT, Claude or any OpenAI-compatible service with the visitor's own key (kept in `sessionStorage`, sent in `x-llm-api-key`, never stored; the model list comes from the provider). Embeddings always use the server's model.
- **Cost and abuse controls:** every model call is logged in `llm_usage`; monthly budget, kill switch, document, file, page, text and unzipped-size limits, per-visitor document quota and a global cap. There is no per-IP rate limit (the app is local). The header Usage button shows today and this month, a 14-day token chart and bars per model (`GET /api/usage`, whole server); `make cost` prints a report.
- **UI:** header with "Book a meeting", Quick guide (opens on the button only), Usage and a language dropdown (EN, CS, DE, UA) styled like the portfolio site; fixed-header modals; toasts with an error number; feedback window every 10 minutes (opens an email, nothing stored); Privacy dialog in the footer; dictation by browser speech or `POST /api/voice/transcribe`.
- **Quality tooling:** ESLint, Prettier, Vitest (backend 298 tests, frontend 174 at last run), Storybook, PGlite tests of the real SQL, golden-question evaluation (see below), Playwright e2e, the code-review scanner, Dependabot, CI (lint, typecheck, tests, audit, parser, Docker build of the parser, e2e, gitleaks).

## Commands

Run from the project root unless a folder is named. Backend uses yarn 1, frontend uses npm, the parser uses uv.

- **One command to install and check:** `npm run verify:be` (`yarn install --frozen-lockfile`, lint, typecheck, tests), `npm run verify:fe` (`npm ci`, lint, typecheck, tests) or `npm run verify` for both. Inside the folders: `yarn verify` and `npm run verify`.
- **Install:** `cd backend && yarn install`; `cd frontend && npm ci` (if `npm install` fails with `Cannot read properties of null (reading 'edgesOut')`, run `rm -rf node_modules && npm ci`); `uv sync` for the parser (needs the `tesseract` program with eng, ukr, ces, deu); `npx playwright install chromium` in `frontend` for e2e.
- **Run:** `cd backend && make dev` (PostgreSQL and parser in Docker, schema, then API and worker with auto-restart), `cd frontend && npm run dev` (http://127.0.0.1:3000). Without make: `yarn db:setup`, then `yarn dev`. `yarn start` runs API and worker from the built code, `yarn start:api` only the API, `yarn worker` only the worker. Choose the AI setup with `npm run env:use -- <fake|ollama|openai>`.
- **Test and check:** backend `yarn lint && yarn typecheck && yarn test`; frontend `npm run lint && npm run typecheck && npm test`, `npm run build`; parser `uv run pytest -q`, `uv run ruff check parser`, `uv run mypy parser/main.py`; `npm run check:fe`, `npm run check:be`, `npm run check:py` (need the sibling `code-review` folder). API contract: `npm run generate:types`.
- **End to end:** start the backend and the built frontend (`npm run build && npm run start`), then `cd frontend && npm run e2e` (reuses running servers; `E2E_SERVERS_RUNNING=1` skips Playwright's own server start). Four scenarios on the fake provider; the test adds a `vault.md` document to your database.
- **Real-model evaluation (optional):** `cd backend && yarn eval:real`. It needs a working provider in `.env`.
- **Audit and reset:** `cd backend && yarn audit --groups dependencies --level high`; `cd frontend && npm audit --omit=dev --audit-level=high`; `yarn db:reset`; `make stop`.

## Evaluation

- `backend/src/tests/eval/`: `corpus.ts` (English handbook, German policy, Czech contract, Ukrainian policy), `golden-questions.ts` (the built-in document), `multilingual-questions.ts`, `eval-index.ts` (indexes everything in PGlite and runs keyword, vector and hybrid search like `RetrievalService`), `hash-embedding.ts` (word-hash embedder built on the light stemmer), `retrieval-metrics.ts`, `faithfulness-judge.ts`.
- `retrieval-eval.spec.ts` runs in every `yarn test` with floors per mode: keyword and hybrid recall at least 0.8 and 0.9, refusal at least 0.9, false refusals at most 0.05; vector only recall at least 0.8; Czech and Ukrainian questions must reach recall and refusal 1 by keywords alone. Measured with the hash embedder: keyword recall 0.84, vector 0.81, hybrid 0.94, refusal 0.92.
- This is a regression guard, not a benchmark: the corpus is small and written for the project, evidence phrases are substrings of it, the vector test uses a word-hash embedder (it tests SQL, fusion and thresholds, not a real model), and LLM faithfulness is not in the offline tests.
- `yarn eval:real` (`real-models-eval.spec.ts`, `vitest.real.config.ts`, excluded from `yarn test`): embeds the corpus with the configured model, prints recall and refusals per mode, answers each question with the chat model and has it judge the answer against the passages (SUPPORTED or UNSUPPORTED). Run against the fake provider it only proves the wiring. Real numbers have not been collected yet; the judge is a model, so treat verdicts as a signal.

- Measured with `yarn eval:real` (bge-m3, qwen2.5:7b, 44 questions): keyword recall 94%, vector 97%, hybrid 100%, no false refusals. Off-topic questions scored up to 0.40 on vector similarity and real ones from 0.41, so the Ollama preset sets `MIN_RETRIEVAL_SCORE=0.40` (the default 0.30 refused nothing with bge-m3). The threshold depends on the embedding model: re-measure after changing it (the eval prints the score table). The judge model supported 81% of answers; it is a 7B model, so read that as a rough signal.

## Known gaps / not verified

- Not run against a real LLM provider in CI; the real-model evaluation has never been run with real models. The e2e scenarios "retrieval mode shown" and "usage dialog and guide" were added after the first local run and need a re-run.
- Czech and Ukrainian: a rule-based ending-stripper, not a real stemmer; irregular forms (fleeting vowels such as `рахунок` and `рахунки`) are missed. A real stemmer would need Hunspell dictionaries in PostgreSQL or a third-party package.
- Citation checks are lexical: they do not prove a claim is true, and a paraphrase can lose its citation.
- Read-aloud stretch goal not built. The Windows guide was written from the scripts and not run on Windows.
- Gitleaks in CI fails once after a force-push (the previous commit no longer exists); the next normal push scans correctly.
- Frontend stays on vitest 3 (vitest 4 breaks `@testing-library/react` resolution under npm here; one moderate dev-only advisory remains).

## Bugs and solutions (check here first)

**Environment and install**
- Two parallel `npm install` runs corrupted `node_modules`: backend and frontend are independent projects; install each in its own folder.
- npm `overrides` did not apply until `node_modules` and the lockfile were deleted and `npm install` re-run. Backend uses yarn `resolutions` now (`esbuild`, `postcss`, `undici`).
- `npm install` failing with `edgesOut`, or a failed run emptying `node_modules`: restore `package.json` and the lockfile, then `rm -rf node_modules && npm ci`.
- zsh: quote `"@playwright/test@^1.51.1"`; the range matches Next 15.5's peer range. Playwright is a dev dependency in the lockfile.
- Moving files with a tar overlay leaves old copies behind on the device; delete the old files or duplicates compile.
- After changing path aliases the Next dev server needs `rm -rf .next` and a restart.
- `@fastify/static` must stay a direct dependency (^10.1.12) so Nest finds one hoisted copy.
- Backend tests cannot run on the Linux device (rollup native module); run them on the Mac or in CI.

**Backend and data**
- With `LLM_PROVIDER=fake` in `.env`, every question was refused even with a local chat model: embeddings still come from the server provider, and fake vectors carry no meaning. Use real embeddings (`env:use -- ollama`), reset the DB, upload again. Tokens in about 1600 and out 3 mean the model refused; check what was retrieved before blaming the model.
- After switching the embedding model the table still had `vector(1536)` and every ingestion failed: `alignEmbeddingDimensions` now rebuilds the column and re-indexes.
- CORS allowed only GET, POST, DELETE, so PATCH requests (document switch, description) failed in the browser while the API was fine. Allowed methods are in `main.ts`; the dev origin allows both `localhost` and `127.0.0.1`.
- Quadratic HTML text extraction froze the API on unclosed tags: a stack-free `Tokenizer` loop; a test fails if 200k unclosed tags take over 1.5 s.
- The Custom model URL was checked only for literal private IPs: it now goes through `guardedFetch` (pinned DNS, no redirects). SSRF checks must run at connection time.
- A data-modifying CTE cannot see its own inserted row: "insert, then trim" must be two statements.
- A full server-wide document cap answered with the per-visitor "too many documents" error: `CAPACITY_REACHED` error code added.
- Keyword search matched only exact forms in Czech and Ukrainian because the config was hard-coded to `english`: per-chunk `ts_config` plus prefix queries.
- A citation only had to match a passage number: `isSupported` checks stems, numbers and identifiers.
- Off-topic questions scored up to 0.09 on keyword relevance and passed a 0.05 gate: `MIN_KEYWORD_SCORE` is 0.12.
- An answer without `[n]` markers looked invented: `resolveCitations` attaches sources only when an answer sentence is supported; otherwise the answer is refused.
- Knip-style dead-code checks flag request types in `backend/src/api/requests` as unused, but `copy-contract.mjs` ships them to the frontend; run the frontend `tsc` after un-exporting anything there.
- Importing `pdf-parse` in a test opened its own demo file (the package is gone; PDFs go through the parser).

**Frontend**
- Hydration warning from a browser extension on `<html>`: `suppressHydrationWarning` on `<html>` only.
- A 404 with no error body showed "Network error": `ApiError` keeps the answering URL; the error number includes it.
- A stream whose final event does not match the schema leaves the answer on "Searching..." forever (the parser drops invalid events silently). Cause seen: the new frontend with an old running backend. Fix: new optional fields are `nullish` in the contract, and `useChat` dispatches `Ended`, which turns a reply that never got its `done` event into an error. After contract changes rebuild and restart the backend before e2e.
- Switching the retrieval mode looked like it did nothing: the answer did not say which mode was used and a repeated question put its earlier answer into the prompt. The answer now shows "Search: <mode>, N passages checked" and `withoutRepeatedQuestion` leaves the earlier turn out.
- A layout (server component) importing `ToastProvider` from a barrel failed at build with "Element type is invalid": use the client entry `contexts/ToastContext.tsx`.
- `Show when={a && !b}` passes `true` instead of the text to a render-function child: use `when={cond ? null : value}`.
- Textarea showed two focus rings: `Textarea` has a `bare` variant without ring and border classes.
- The send button showed a spinner instead of its icon: `Button` has a `spinner` prop; the round send button passes `spinner={false}`.
- Tailwind 4 no longer sets `cursor: pointer` on buttons: `CLICKABLE` is part of Button, Switch and Select.
- The "i" popup ran off the right edge: `InfoPopover` measures itself and switches to right alignment.
- The whole modal scrolled, so title and close button disappeared: the panel is `overflow-hidden`, the header is fixed and only the body scrolls.
- `TS2882` for the `globals.css` side-effect import: `frontend/src/types/css.d.ts`.
- A dialog that renders `ErrorNotice` needs `ToastProvider` in its test ("useToast must be used inside ToastProvider").
- `eslint.config.mjs` ignores must stay in their own object, or `storybook-static` gets linted.
- The code-review scan reads `LOCAL_ALIASES` from the ESLint config in its working folder, so `check:fe` and `check:be` change into the project first. It also lists colors from `frontend/storybook-static` (not source).

**Parser, tests and CI**
- Czech and Ukrainian OCR tests read garbage because the test image used Pillow's default font (no diacritics or Cyrillic): the test draws with DejaVu or Arial, skips when none exists, and CI installs `fonts-dejavu-core`. When a test that renders text fails with garbled output, look at the generated image first.
- E2E selectors: the list shows the title without extension (`vault`), so filter rows by `hasText: 'vault'`.
- Playwright without `E2E_SERVERS_RUNNING` starts `yarn --cwd ../backend start` and `npm run start`, which need a built backend, a built frontend and a running database and parser.
- Rewriting history with `git filter-branch --all` also rewrote `origin/main` and the backup branch; restore refs from `refs/original`. Commits made for the user carry no co-author lines.

## Decisions (short; full texts in `docs/adr/`)

- One database for everything: PostgreSQL with pgvector holds documents, vectors, usage, the ingestion queue and chat memory (Redis, BullMQ and the rate-limit counters were removed). Plain SQL through `pg`, one `schema.sql`.
- Local demo only: the API binds to `127.0.0.1`, no hosting setup, no accounts, no per-IP rate limit. Kept on purpose: per-browser visitor id, document and file limits, retention cleanup, SSRF guard, kill switch, monthly budget. The visitor id is a bearer secret, not a login.
- Backend on yarn 1, frontend on npm; no root workspace.
- Citations are built from stored chunks; refusal in two layers (score thresholds, then `NOT_FOUND` in the prompt).
- API keys live in `sessionStorage` (the visitor pastes the key again in a new tab session); other settings in `localStorage`.
- Swagger is always on locally at `/api/docs`.

## Changelog (latest first)
- 2026-12-10: filled ADR 0004 (layout and UI rules); full playbook for similar projects in `../playbook/` (requirements, structure, mistakes, evaluation, API and config, UI).
- 2026-12-10: language handling. `<html lang>` stayed `en` after switching language and the first visit ignored the browser language. `I18nProvider` now sets `document.documentElement.lang` on every change and, without a stored choice, uses the first supported language of `navigator.languages` (`utils/browser-locale.ts`). A detected language is not stored, only the user's choice is. Tests: `browser-locale.test.ts`, `I18nContext.test.tsx`. Not seen before in this guide.
- 2026-12-10: score gap check. `yarn eval:real` now also prints the highest unanswerable score, the lowest answerable score, the margin and the middle of the gap, and warns when `MIN_RETRIEVAL_SCORE` does not separate them. Reason: the 0.40 threshold sits next to the highest off-topic score (0.40) and the lowest real one (0.41), and the gate is `>=`. Not yet re-run on real models; run it after any model change and move the threshold to the middle of the gap if the margin is thin.

- 2026-12-09: header matches the portfolio site: language pill with globe, code and chevron and a dropdown menu (`DropdownMenu` in the design system, `LOCALE_NAMES`), 38px small buttons, 1360px container and 28px gaps. Docs (README, guide, About) rewritten as current state.
- 2026-12-09: `npm run verify`, `verify:be`, `verify:fe` (install and check in one command).
- 2026-12-09: ingestion in a separate worker by default; `scripts/run-api-and-worker.mjs`; `yarn start:api`.
- 2026-12-09: `yarn eval:real` (real embeddings and an LLM judge); multilingual corpus for the offline evaluation; per-mode floors.
- 2026-12-09: stricter citation checks (numbers and identifiers); light Czech and Ukrainian ending-stripper; Playwright in the lockfile; four e2e scenarios.
- 2026-12-09: "Search: mode, N passages" line under each answer; repeated questions answered afresh; `Ended` handling for streams without a final event.
- 2026-12-09: Usage dialog in the header (totals, 14-day chart, per-model bars); fixed modal headers; Quick guide opens on the button only; "Don't show this again" removed.
- 2026-12-09: token counting with tiktoken and prompt fitting; golden-question evaluation; parser tests for German, Czech, Ukrainian; Dependabot; `pdf-parse` removed.
- 2026-12-09: Redis removed; ownership per visitor; file limits; rate limit and hosting setup removed; real model lists from providers; Windows install guide.
- 2026-12-08: first working version: documents, hybrid retrieval, streamed answers with citations, model picker, four languages, privacy and feedback, parser service, design system.
