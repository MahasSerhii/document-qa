# Document Q&A (RAG)

Upload documents or paste a public URL, ask a question, and get a streamed answer with numbered citations that open the exact source passage. When the documents do not contain the answer, the app says so instead of guessing.

[![CI](https://github.com/MahasSerhii/document-qa/actions/workflows/ci.yml/badge.svg)](https://github.com/MahasSerhii/document-qa/actions/workflows/ci.yml)

A local-machine demo: it runs on your computer and is not deployed anywhere.

## Architecture

```mermaid
flowchart LR
  Web[Next.js frontend] -->|REST + SSE| Api[NestJS API]
  Api -->|ingest_jobs table| Worker[Ingestion worker]
  Worker -->|parse, chunk, mask PII, embed| Db[(PostgreSQL + pgvector)]
  Api -->|keyword + vector + RRF| Db
  Api -->|grounded prompt| Llm[LlmProvider]
  Worker --> Llm
```

| Folder      | What it is                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------- |
| `backend/`  | NestJS (Fastify): ingestion, retrieval, streamed chat, cost tracking, budget cap, kill switch |
| `parser/`   | Python (FastAPI + PyMuPDF + Tesseract): reads PDFs, scanned pages and images (OCR)            |
| `frontend/` | Next.js, Tailwind, React Hook Form + Zod, Storybook                                           |
| `docs/adr/` | Architecture decision records                                                                 |
| `guide.md`  | Living log of what exists and what changed                                                    |

## Installation (step by step)

Follow these steps in order. A first run takes about 5 minutes (most of it is downloading packages and the database image). You do not need an API key or an account: the default setup runs fully offline.

### 1. Install the tools

| Tool           | Version                     | Check it with            | Where to get it                                                                                                           |
| -------------- | --------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Node.js        | 20.19 or newer (22 is fine) | `node -v`                | https://nodejs.org (LTS)                                                                                                  |
| Docker Desktop | any recent                  | `docker compose version` | https://www.docker.com/products/docker-desktop                                                                            |
| Git            | any                         | `git --version`          | https://git-scm.com                                                                                                       |
| make           | any                         | `make -v`                | macOS: `xcode-select --install`. Linux: `sudo apt install make`. Windows: use WSL 2 (Ubuntu), or see "Without make" below |

Start Docker Desktop and wait until it says it is running. The app uses it only for PostgreSQL (with pgvector); it runs in a container and nothing else is installed on your computer.

**On Windows?** Follow the full PowerShell guide in [docs/install-windows.md](docs/install-windows.md) (it needs no `make`, and installs Node, Git, Docker, yarn and Ollama with `winget`).

Yarn 1 is needed for the backend (`npm install -g yarn@1.22.22`, check with `yarn -v`); the frontend uses npm, which comes with Node.

### 2. Get the code

```sh
git clone https://github.com/MahasSerhii/document-qa.git
cd document-qa
```

### 3. Choose how the app gets its AI (one `.env` file for everything)

The settings live in one file, `.env`, in the project root. Pick one preset and generate `.env` from it. `.env.example` describes every variable; a preset only changes the few values that differ (`env/*.overrides.env`). If `.env` already exists, add `-- --force` to replace it.

| Preset                     | Command                     | Good for                                                                                         | Needs                                        |
| -------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| **Offline demo** (default) | `npm run env:use -- fake`   | Trying the app in two minutes. Answers are simple extracts of your text, not written by a model. | nothing                                      |
| **Local models (Ollama)**  | `npm run env:use -- ollama` | Real answers, free and private, nothing leaves your computer                                     | Ollama, about 6 GB of disk, 8 GB RAM or more |
| **OpenAI**                 | `npm run env:use -- openai` | Best answers with no heavy download                                                              | your own OpenAI API key                      |

If you skip this step, the first `make dev` creates `.env` from the offline preset for you.

**Ollama preset: extra setup.**

1. Install Ollama (one command per system, or download it from https://ollama.com):

   ```sh
   brew install ollama                              # macOS (Homebrew)
   curl -fsSL https://ollama.com/install.sh | sh    # Linux
   winget install Ollama.Ollama                     # Windows
   ```

2. Make sure it is running. The macOS and Windows apps start it for you; on Linux or in a plain terminal run `ollama serve` (leave it open, or skip this if `ollama list` already works).
3. Download the models. The search model is needed in every case; pick one answer model:

   ```sh
   ollama pull bge-m3          # search model, about 1.2 GB, English and Ukrainian (always needed)

   # pick ONE answer model:
   ollama pull qwen2.5:7b      # default preset: good quality, about 4.7 GB, needs 8 GB RAM
   ollama pull qwen2.5:3b      # light: about 1.9 GB, runs on 4-8 GB RAM, a bit less accurate
   ollama pull llama3.2:3b     # light alternative, about 2 GB, English works best
   ollama pull qwen2.5:1.5b    # very light: about 1 GB, for old laptops, simple questions only
   ```

4. If you chose a light model, tell the app which one: open `.env` and set `LLM_CHAT_MODEL=qwen2.5:3b` (or the model you pulled). Leave `LLM_EMBEDDING_MODEL=bge-m3` and `LLM_EMBEDDING_DIMENSIONS=1024` as they are.
5. Check: `ollama list` shows `bge-m3` and your answer model, and `curl http://127.0.0.1:11434/api/tags` answers with JSON.

The same Mac and Windows steps are in the Quick guide (the **Quick guide** button in the header).

Every model you pull also appears in the **Models** button of the app under Local, so you can switch between them without editing `.env`. Remove a model you no longer need with `ollama rm <name>`.

**OpenAI preset: extra setup.**

1. Create a key at https://platform.openai.com/api-keys and set a spending limit in the OpenAI dashboard.
2. Open `.env` and replace the fake value: `LLM_API_KEY=sk-...your key...`. Never commit this file (it is already in `.gitignore`).

You can also leave the server on the offline preset and choose a model, or enter your own cloud key, later in the app (**Models** button, see below).

### 4. Start the backend (terminal 1)

```sh
cd backend
make dev
```

This installs the backend packages, starts PostgreSQL and the parser in Docker (the first start builds the parser image, a few minutes), creates the database tables, indexes the built-in "About this demo" document and starts the API and the ingestion worker (two processes, both restarted on changes). Wait for the line `api_started` in the output. Leave the terminal open.

Check it: open http://localhost:4000/api/health (it should answer with `"status":"ok"`) or the interactive API docs at http://localhost:4000/api/docs.

### 5. Start the frontend (terminal 2)

```sh
cd frontend
npm run dev
```

The first start installs the frontend packages, which takes a minute. Then open **http://127.0.0.1:3000**. Use `127.0.0.1` or `localhost`, both work.

### 6. Try it

1. The list on the left already holds the built-in "About this demo" document. Ask: _What is this app for?_
2. Upload your own file (PDF, scanned PDF or image, DOCX, TXT, MD or Excel, up to 10 MB) or paste a public web address, and wait until its status says **Ready**.
3. Ask a question about it. Click a number in the answer to open the exact passage the answer is based on.

### 7. Stop and start again

- Stop: press `Ctrl+C` in both terminals, then `cd backend && make stop` to stop PostgreSQL and the parser. Your documents are kept in a Docker volume.
- Start again: repeat steps 4 and 5.
- Start from zero (deletes all documents and chat history): `docker compose down -v` in the project root, then step 4.

### Without make (Windows without WSL)

`make` only chains these commands, so run them yourself from the project root in PowerShell or Git Bash:

```sh
npm run env:use -- fake                # or ollama / openai
docker compose up -d --wait db parser
cd backend
yarn install
yarn db:setup
yarn dev
```

The frontend step is the same as above (`cd frontend`, `npm run dev`). The backend uses yarn (`yarn.lock`) and the frontend uses npm (`package-lock.json`); each has its own `node_modules`, and there is no install at the project root.

### Changing the setup later

- **Switch preset** (for example offline to Ollama): stop the backend, copy the other preset to `.env`, run `make dev`. The two presets use different vector sizes (1536 and 1024), so the next `make dev` rebuilds the search index and removes uploaded documents. Upload them again.
- **Change a port**: edit `API_PORT`, `WEB_ORIGIN` and `NEXT_PUBLIC_API_URL` together (they must agree), restart both apps.
- **Docker ports** 54329 (PostgreSQL) was picked to avoid clashes. If one is taken, change `POSTGRES_PORT` and the port inside `DATABASE_URL`.
- **Memory of the conversation**: `CONTEXT_MESSAGES` (default 5, 0 turns it off, 20 is the maximum) and `CHAT_HISTORY_TTL_HOURS` (default 24).
- **Limits** (file size, number of documents, questions per hour, monthly budget): see the comments in `.env`.

### Troubleshooting

| What you see                                                     | Cause and fix                                                                                                                                                                   |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Cannot connect to the Docker daemon`                            | Docker Desktop is not running. Start it and run `make dev` again.                                                                                                               |
| `port is already allocated`                                      | Another program uses that port. Change `POSTGRES_PORT` (and the port in `DATABASE_URL`) in `.env`.                                                                              |
| The page says "Network error" or "404"                           | The frontend cannot reach the API. Check that the backend is running and that `NEXT_PUBLIC_API_URL` in `.env` matches `API_PORT`. The error message shows the address it tried. |
| Answers are one-line extracts that begin "According to the documents:" | You are on the offline preset. Choose Ollama or OpenAI in step 3, or pick a model with the **Models** button.                                                                   |
| Ollama preset: "model not available" or the toast shows an error | Ollama is not running or a model is missing. Run `ollama list`; it must show `qwen2.5:7b` and `bge-m3`.                                                                         |
| Uploads stay `Pending` forever                                   | Only the API is running while `INGEST_MODE=separate`. Start the backend with `make dev` or `yarn start`, or run `yarn worker` in a second terminal, or set `INGEST_MODE=inline`. |
| Uploaded documents disappeared after a restart                   | You changed the embedding model or its vector size (see "Switch preset"). Upload them again.                                                                                    |
| Install fails with strange module errors                         | `cd backend && make clean && make dev` (backend) or `cd frontend && npm run clean && npm run dev` (frontend). Each cleans only its own folder.                                  |
| `Unsupported engine`                                             | Node is older than 20.19. Install the current LTS from nodejs.org.                                                                                                              |
| Feedback window opens an empty email                             | Your computer has no mail program set for `mailto:` links. Copy the text and write to magas.sergio@gmail.com.                                                                   |

## Useful commands

From `backend/`: `make test`, `make lint`, `make typecheck`, `make cost`, `make stop`. From `backend/` also `yarn eval:real` (optional evaluation with real models). From `frontend/`: `npm run storybook` (http://127.0.0.1:6006), `npm test`, `npm run build`, `npm run e2e`. From the project root: `npm run generate:types` (rebuilds the frontend API types from the backend, see below), `npm test` (everything), `npm run verify` (install, lint, typecheck and tests for both projects), `npm run check:fe` and `npm run check:be` (the author's code-review tool, which needs the `code-review` folder two levels above the project).

API docs (Swagger UI): http://localhost:4000/api/docs, OpenAPI JSON at `/api/docs-json`. They come from the same Zod schemas that validate requests.

How the scripts work: `make dev` is backend only; `npm run dev` in `frontend/` installs the frontend packages itself, then starts Next. The two projects are fully independent, so starting both at once is safe. `npm run install:all` at the root installs both.

Every variable is described in `.env.example`; presets are small override files in `env/`. `LLM_API_KEY` is also sent to Ollama, so a key-protected Ollama proxy works.

## Privacy and disclaimer

This is a demo that you run on your own computer; nothing is hosted and the author receives no data from it. Your documents, questions, answers and the 24-hour conversation memory stay in the Postgres on your machine, and your browser keeps your language, model settings and an anonymous session id. Text leaves your computer only as far as the model you choose needs it (OpenAI, Anthropic, another service; nothing leaves with a local Ollama model), with e-mail addresses and phone numbers masked first. The only thing sent to the author is feedback, and only when you press Submit in the feedback window, which opens an e-mail to magas.sergio@gmail.com that you send yourself. There are no accounts, analytics or tracking cookies. The same text is available in the app under **Privacy** in the footer, in four languages.

The demo is provided as is, without warranty. Answers can be wrong or incomplete: check the cited sources. Do not upload confidential documents or other people's personal data unless you may share them with the model provider you chose.

## API types

The backend owns the API contract. Its response schemas (`backend/src/api/responses`, Zod with a `.meta({ id })` name) become the OpenAPI document, and `npm run generate:types` (from the project root) writes everything the frontend needs from the backend into `frontend/src/generated`: TypeScript types and Zod schemas from the OpenAPI document (`openapi/`), plus a copy of the enums, constants and input validation schemas (`constants/`, `api/requests/`). The generated files are committed and are never edited by hand; CI fails when they are out of date. Run the command after changing a response schema, an endpoint, an enum, a constant or a request schema. It needs no database or running server.

The UI texts (en/uk/cs/de) belong to the frontend only (`frontend/src/locales`); the backend does not use them, so there is nothing to generate. Add a key to `en.ts` and to the other three files.

## Design decisions and trade-offs

- **Hybrid retrieval** with reciprocal-rank fusion, selectable per request so it can be evaluated ([ADR 1](docs/adr/0001-hybrid-retrieval.md)).
- **Citations are built from stored chunks**: the model cites `[n]`, the server maps each marker to a retrieved chunk and quotes a verbatim sentence from it, so a citation can never point at text that does not exist.
- **Refusal in two layers**: retrieval-score thresholds before the model is called, and a `NOT_FOUND` rule in the prompt.
- **Plain SQL through `pg`** instead of Prisma ([ADR 2](docs/adr/0002-raw-sql-instead-of-prisma.md)).
- **Ingestion in a queue** with SSRF-safe URL fetching ([ADR 3](docs/adr/0003-ingestion-queue.md)).
- **Separate backend and frontend folders** and the UI rules ([ADR 4](docs/adr/0004-project-layout-and-ui-rules.md)).

## Privacy and data handling

Uploaded files are stored under a random name only while they are being processed (deleted right after, and by an hourly cleanup).
Extracted text is kept in PostgreSQL until the document is deleted or `DOCUMENT_TTL_DAYS` (default 7) pass; stored questions and answers are deleted after `QUERY_RETENTION_DAYS` (default 30). Emails, phone numbers and IBAN-like strings are masked
before text is sent to the model (configurable with `PII_MASKING_ENABLED`, counts are logged). Dictation uses the browser speech API where
available, which may send audio to the browser vendor; otherwise audio goes to `POST /api/voice/transcribe`, is forwarded
to the speech-to-text provider and is never stored.

## Quality checks

One command installs the packages and runs lint, typecheck and tests: `npm run verify:be` (backend, yarn), `npm run verify:fe` (frontend, `npm ci`) or `npm run verify` for both, from the project root. Inside `backend/` use `yarn verify`, inside `frontend/` use `npm run verify`. The first run needs network access; e2e and `check:fe` / `check:be` stay separate commands.

- **Retrieval evaluation:** `backend/src/tests/eval/` holds five documents (the built-in one plus an English, German, Czech and Ukrainian sample) and answerable and unanswerable questions in all four languages. `retrieval-eval.spec.ts` runs them through the real SQL in PGlite for keyword, vector and hybrid search in every `yarn test` and fails when recall (evidence passage in the top 6), refusal accuracy or the false-refusal rate drops below the floor of that mode. The vector test uses a word-hash embedder, so it checks the SQL, fusion and thresholds, not a real model.
- **Citations:** each `[n]` must point to an existing passage whose word stems overlap with the sentence that cites it and that contains every number and code-like name of that sentence; otherwise the citation is dropped, and an answer with no supported citation is refused.
- **Parser:** `uv run pytest` covers text PDFs, scanned PDFs, images, OCR in English, German, Czech and Ukrainian, the page limit and blank pages.
- **End to end:** `frontend/e2e/` has four Playwright scenarios on the fake provider (upload and cite, refusal, retrieval mode shown, usage dialog and quick guide). It runs in the `e2e` CI job; run it locally with the backend running and the frontend built and started, `npm ci` and `npx playwright install chromium` in `frontend/`, then `npm run e2e` (it reuses the running servers). The test adds a `vault.md` document to your database.
- **Token usage:** each answer shows its tokens and cost; the header "Usage" button shows today and this month for the whole server (`GET /api/usage`), and `make cost` prints a daily report.
- **Dependencies:** Dependabot opens weekly update pull requests (`.github/dependabot.yml`).
- **Ingestion process:** parsing and embedding run in a separate worker process by default (`INGEST_MODE=separate`). `yarn dev` and `yarn start` in `backend/` launch the API and the worker together (`scripts/run-api-and-worker.mjs`); `yarn start:api` starts the API alone, and `yarn worker` the worker alone. Set `INGEST_MODE=inline` to let the API work the queue itself in one process. If you start only the API in separate mode, uploads stay pending.

## Limitations and next steps

- This is a demo for your own computer: the API listens on `127.0.0.1` only, there is no hosting setup (no production compose file, reverse proxy or HTTPS), and no accounts. CI runs lint, typecheck, tests, the parser tests and the end-to-end tests.
- The ownership SQL (documents, search, quotas, expiry) is tested against an in-process PostgreSQL with pgvector (PGlite) and the queue, chat memory and usage SQL is tested the same way. The end-to-end tests run the whole app on real PostgreSQL with pgvector in CI.
- There are no accounts: each browser makes a random visitor id (kept in `localStorage`, sent as `x-session-id`) and sees the built-in document plus its own files only. Clearing the browser data loses access to those files; they are deleted automatically after `DOCUMENT_TTL_DAYS` anyway. The id is a bearer secret, so anyone who gets it can act as that visitor. Limits: `MAX_DOCUMENTS` per visitor, `MAX_TOTAL_DOCUMENTS` overall.
- Read-aloud mode (stretch goal) is not built.
- **Real-model evaluation (optional):** `yarn eval:real` in `backend/` runs the same questions with the embedding model from your `.env` (keyword, vector and hybrid recall and refusals) and asks your chat model to judge whether each answer is supported by its passages. It needs a working provider such as Ollama or OpenAI, makes many model calls, and the verdicts come from a model, so treat them as a signal. It is not part of `yarn test` or CI.
- The retrieval evaluation is a regression guard: five small documents in four languages, keyword and hybrid modes, and vector recall with a simple word-hash embedder. It does not measure your real embedding model or whether LLM answers are faithful.
- Citation checks are lexical: word stems must overlap and every number and code-like name must appear in the passage. They do not prove that a claim is true, and a paraphrase can lose its citation. Without `[n]` markers a source is attached only when one answer sentence passes the same check.
- Czech and Ukrainian are searched with a light ending-stripper and prefix matching (no full stemmer, irregular forms are missed); English and German use the PostgreSQL stemmers.
- The e2e suite has four scenarios on the fake provider (upload and cite, refusal, retrieval mode shown, usage dialog and guide). Playwright is a dev dependency in the lockfile.
- `.github/rulesets/protect-main.json` takes effect only after it is applied to the repository: `gh api --method POST repos/MahasSerhii/document-qa/rulesets --input .github/rulesets/protect-main.json` (needs admin rights), or Settings, Rules, Rulesets, Import.

## Cost and abuse controls

Every LLM call is logged (model, tokens, latency, estimated cost) and stored in `llm_usage`; `make cost` prints daily cost, and the **Usage** button in the header shows today, this month, a 14-day token chart and the models used (`GET /api/usage`). Tokens are counted with `js-tiktoken` (`o200k_base`) to fit each prompt into `MAX_PROMPT_TOKENS` and to estimate usage when a provider reports none; counts for non-OpenAI models are estimates.
Controls: per-visitor and total document quotas, input limits (file size, size after unpacking for Word and Excel files, pages, characters of text, question length, document count), a monthly budget cap that blocks LLM calls
once reached, and a kill switch (`LLM_KILL_SWITCH=true`). Set a hard spending cap in the LLM provider's dashboard as well.

## Choosing the model in the UI

The **Models** button in the header opens a settings window: server default, Local (Ollama, models are listed
from `OLLAMA_BASE_URL`), ChatGPT (OpenAI), Claude (Anthropic) or any OpenAI-compatible service (own address).
Cloud providers need your own API key. The key is kept in the browser tab only (sessionStorage, forgotten when the tab closes), travels in the
`x-llm-api-key` header with each question, is never logged or stored by the server, and calls made with it are not
counted against the monthly budget. A custom address must be public (private networks are refused).
There are no predefined cloud models: once you type your key, the app asks the provider for the models that key can use
(`POST /api/models/list`, the key goes in the same header and is used for that one call) and fills the model list.
`GET /api/models` returns the providers and the local models (see Swagger).

## First-run guide

The Quick guide window explains the three steps (add a document, choose the model, ask). It opens only when you press the **Quick guide** button in the header; nothing is stored about it.

## Chat view

Questions and answers form a conversation. The newest question has an edit (pencil) button: the bubble becomes a text box in place (Enter sends, Esc cancels) and sending replaces that turn with a fresh answer.

## Document parser (Python)

`parser/` is a small FastAPI service (one file, `main.py`). The backend sends PDFs and images to `POST /parse`; it answers with the text of each page. Pages without a text layer (scans, photos) are read with OCR (Tesseract; English, Ukrainian, Czech, German). It starts with `make dev` (Docker) and listens on `PARSER_PORT` (default 8000). PDFs and images are refused when `PARSER_URL` is empty, so keep the service running. Tests: `uv sync && uv run pytest` from the project root (needs the `tesseract` program). Dependencies, Ruff and mypy settings are in the root `pyproject.toml`, pinned in `uv.lock`.

## License

MIT, see [LICENSE](LICENSE).
