import { DEFAULT_MAX_PROMPT_TOKENS } from './chat.constants'
import { LOCAL_HOST } from './api.constants'
import { DEFAULT_MAX_DOCUMENT_PAGES, SPREADSHEET_MAX_ROWS } from './documents.constants'

export const DEFAULT_DOCUMENT_TITLE = 'About this demo'
export const DEFAULT_DOCUMENT_FILENAME = 'about-this-demo.md'

const CHUNK_CHARACTERS = 900

export const DEFAULT_DOCUMENT_TEXT = `# About this demo

## What it is
Document Q&A is a portfolio project that answers questions using only the documents in the list on the left. It is a retrieval-augmented generation (RAG) app: it first finds the most relevant passages in your documents, then asks a language model to answer from those passages only. Every answer shows numbered sources, so you can check the exact passage it came from. If the documents do not contain the answer, the app says "I don't know based on these documents" instead of guessing.

You can ask this document anything about the app itself: the tech stack, the features, how a question is answered, why a technology was chosen, the advantages, the limits, privacy, cost control or how to run it.

## How a question is answered
1. Upload or paste: a PDF (also a scanned one), an image (PNG, JPG or WebP), a Word, Excel, Markdown or text file, or the address of a public web page, is accepted at once and gets the status Pending.
2. Ingestion runs in a background queue: the text is extracted (pages without a text layer and images are read with Tesseract OCR), split into passages (chunks of about ${CHUNK_CHARACTERS} characters with a small overlap), emails and phone numbers are masked, and each passage gets an embedding (a list of numbers that captures its meaning). The language of the document is detected (English, German or another one) so keyword search can match word forms. The full text is kept so the document can be previewed.
3. Search: your question is matched against the passages by keywords, by meaning (vectors) or by both (hybrid, the default).
4. Guard: if no passage is similar enough, the app refuses without calling the model at all.
5. Answer: the best passages are sent to the model with strict rules (use only these passages, cite them as [1], [2], reply NOT_FOUND if the answer is missing). The answer streams word by word.
6. Citations: the server maps each [n] to a stored passage and quotes a verbatim sentence from it, so a citation can never point at text that does not exist. The server also checks that the cited passage shares words with the sentence that cites it: every number and code-like name in the sentence must also appear in the passage. An unsupported citation is dropped, and an answer left with no supported citation is refused. Click a number or a source title to open the document with that passage highlighted.

## Tech stack
Frontend: Next.js 15 (App Router) and React 19, TypeScript in strict mode, Tailwind CSS 4, React Hook Form with Zod validation, Storybook 9 for the components, Vitest and Testing Library for tests.
Backend: NestJS 11 on the Fastify adapter, TypeScript, Zod for request validation, Swagger (OpenAPI) generated from the same schemas, Pino logging, yarn as the package manager.
Data: PostgreSQL 16 with the pgvector extension is the only data service. One database holds documents, passages, vectors, usage, the ingestion queue and the conversation memory. There is no Redis. Queries are plain parameterised SQL through the pg driver, with one schema file.
AI: the Vercel AI SDK (version 5) talks to OpenAI, Anthropic (Claude), Ollama for local models, or any OpenAI-compatible service. A built-in offline "fake" provider lets the whole app run without any key.
Documents: a small Python service (FastAPI and PyMuPDF) reads PDFs and images, and runs Tesseract OCR in English, Ukrainian, Czech and German on pages that have no text layer; mammoth reads Word, a spreadsheet parser reads XLS and XLSX (up to ${SPREADSHEET_MAX_ROWS} rows), a Markdown and text reader and a safe web page fetcher complete the set. PDFs and images need this service; it starts together with the backend through make dev.
API contract: the backend owns the Zod schemas and enums, and one command generates the frontend types from its OpenAPI document. The frontend has its own design system (one folder per component, each with a Storybook story) and translations. The parts are separate folders: backend (yarn), frontend (npm) and parser (Python).
Quality: ESLint, Prettier, unit tests for the backend, the frontend and the parser (a test for every utility function is enforced), tests of the SQL against an in-memory PostgreSQL, a golden-question evaluation of retrieval (recall and refusal accuracy) in every test run, Playwright end-to-end tests (four scenarios), a code-review scanner, automatic dependency updates (Dependabot), and an ADR (architecture decision record) for each major decision.

## Features
- Upload PDF, scanned PDF, images (PNG, JPG, WebP), DOCX, XLS, XLSX, Markdown and text files up to 10 MB, or add a public web page by address. Text in scans and images is recognised with Tesseract OCR.
- Streamed answers with numbered citations and a stop button. Under each answer a line shows the search mode and how many passages were checked, plus tokens, cost and time.
- Preview of the whole document with numbered lines and the cited passage highlighted; web pages link to the original page.
- Three retrieval modes: keyword, vector and hybrid.
- Choose the model per question: server default, local Ollama models, ChatGPT, Claude or any OpenAI-compatible service with your own key. After you enter a key, the app asks the provider which models that key can use, so the list is always real and current.
- A Quick guide button in the header opens a short setup guide, including how to install Ollama and its models on Mac and Windows.
- A Usage button in the header shows calls, tokens and cost for today and this month, a 14-day chart of tokens and a bar for each model that was used. The totals are for the whole server.
- Tokens are counted with tiktoken, to keep every prompt within a token budget and to estimate usage when a provider reports none.
- Switch each document on or off as a source of answers, add a short description, search the list.
- Greetings and thanks are answered without searching or calling a model. A repeated question gets a fresh answer, so switching the retrieval mode always runs a new search.
- Chat view with an editable latest question, dictation by microphone, and four languages: English, Ukrainian, Czech and German.
- Cost and abuse controls: usage log, monthly budget, document and file limits (size, pages, extracted text, unpacked size), input limits and a kill switch. Clear error messages appear as toasts, for example when the document limit is reached.
- Privacy: emails and phone numbers are masked before text reaches a model. A Privacy dialog in the footer explains what is stored. A feedback window opens every 10 minutes and prepares an email; nothing is saved on the server.

## Why these choices
Hybrid retrieval: keyword search finds exact terms such as plan names, codes and numbers that embeddings blur, while vector search finds paraphrases that keywords miss. The two ranked lists are merged with reciprocal-rank fusion (k = 60), which needs no score normalisation between full-text rank and cosine similarity. The mode is a request parameter, so the evaluation script can compare all three on the same questions.
Citations built from stored passages: the model only supplies the numbers. Everything shown as a quote is real text from the database, so answers can be verified and cannot invent sources.
Refusal in two layers: retrieval-score thresholds stop weak matches before the model is called (cheaper and safer), and a prompt rule makes the model reply NOT_FOUND when the passages do not contain the answer.
PostgreSQL with pgvector: one database for relational data, full-text search and vectors means one thing to run, back up and secure instead of a separate vector database.
Plain SQL instead of Prisma: nearly every query is a vector or full-text query, which an ORM would run as raw SQL anyway. The few remaining queries are small, and every one lives in a repository file, so an ORM can replace them later without touching services.
Ingestion in a queue: uploads return at once and a worker does the slow work, so a large PDF or a slow web page never blocks the API, and the page shows progress by polling. The queue is a PostgreSQL table claimed with FOR UPDATE SKIP LOCKED, so no extra service is needed. Uploaded files are deleted right after processing. The worker runs as a separate process by default (yarn dev and yarn start launch it together with the API), so a heavy file can never slow down chat streaming; set INGEST_MODE=inline to work the queue inside the API process instead.
Keyword search in each language: PostgreSQL ships word stemming for English and German only, so every document stores the search configuration for its detected language. Czech and Ukrainian documents use prefix matching on a light ending-stripper (a rule list for common endings, not a full stemmer), which approximates stemming for those languages and does not handle irregular forms.
One database for everything: the queue and the conversation memory used to need Redis. Moving them into PostgreSQL removed a service to install and start, and everything stays in one place that is backed up and reset together.
Tesseract OCR in a Python service: scanned PDFs and photos of documents are common, and PyMuPDF with Tesseract reads them locally in four languages, so no file is sent to an outside OCR service. Pages that already have a text layer skip OCR, which keeps ingestion fast.
Safe web page fetching: robots.txt is respected, private and local addresses are blocked at connection time (protection against server-side request forgery), redirects, size and time are capped.
NestJS with Fastify: a modular structure with dependency injection that stays readable as the app grows, on a fast HTTP layer with first-class streaming for answers.
Next.js and Tailwind: a mainstream, well-supported frontend stack; Tailwind plus component variants keep styles consistent and avoid near-duplicate components.
Zod schemas owned by the backend: one definition validates requests, generates the API documentation and, through generated files, gives the frontend its types, so the two sides cannot drift apart.
Vercel AI SDK: one small interface for many model providers, which makes the model a setting and not a rewrite.
Your own key stays in your browser tab: it is kept in session storage, so it is forgotten when the tab closes. It is sent only with your own questions and with the request that lists your models, is never stored or logged by the server, and calls made with it do not use the demo budget.

## Advantages
- Verifiable: every claim has a numbered source that opens at the exact passage.
- Honest: it refuses instead of guessing when the documents do not contain the answer.
- Flexible: works fully offline for development, with local models for free, or with hosted models.
- Safe by default: masking of personal data, safe URL fetching, a budget cap and a kill switch.
- Maintainable: strict TypeScript, generated API types, reusable components with variants, small files, tests, and decision records.
- Transparent about cost: every model call is logged with tokens, latency and estimated price, and the Usage window shows the totals.

## Limits and honest notes
- There are no user accounts, so the limits (number of documents, size of files) are shared by everyone using the same server.
- A preview shows the text extracted from a file, not its original layout. OCR can misread blurry scans or handwriting, and it makes scanned documents slower to process.
- Answer quality depends on the chosen model and on the documents. Small local models can be less accurate than hosted ones.
- Switching the embedding model changes the size of the vectors, so documents must be uploaded again.
- Accuracy is guarded by golden questions over five small documents in four languages (this one plus English, German, Czech and Ukrainian samples): recall and refusal accuracy must not drop in keyword and hybrid mode, and vector recall is checked with a simple built-in word-hash embedder. That is a regression guard, not a large benchmark, and it does not measure the quality of your real embedding model or whether a model answer is faithful, so check the cited sources. An optional command, yarn eval:real, repeats the evaluation with your configured embedding model and asks your chat model to judge whether answers are supported by their passages; it needs a real provider and its verdicts come from a model, so treat them as a signal, not proof.
- Token counts for models other than OpenAI's are estimates, and the citation check compares word stems and requires every number and code-like name in a sentence to appear in the passage; it checks words, not meaning, so a heavily paraphrased answer can lose its citation, and a wrong claim that reuses the passage's words can keep one.

## How to use it
1. Add your own documents: upload a file or paste the address of a public web page.
2. Wait until the document shows the status Ready. The eye button opens a preview.
3. Type a question in the box at the bottom and press Enter. Shift+Enter starts a new line. The microphone button dictates a question. The stop button ends an answer that is being written.
4. To change your latest question, press the pencil next to it. The old answer is replaced by a new one.
5. Use the switch on a document to include or exclude it from the answers. The search box filters the list.

## Retrieval modes
Before answering, the app looks up the most relevant passages. Keyword mode finds your exact words and is best for names, codes and numbers. Vector mode finds passages with a similar meaning even if the words differ. Hybrid mode combines both and is the default because it is usually the most accurate.

## Context size and conversation memory
Each answer is built from two kinds of context. First, the six most relevant passages of your documents (about ${CHUNK_CHARACTERS} characters each, roughly 1,500 tokens in total). Second, the latest 5 messages of the conversation, questions and answers together, so a follow-up such as "and how much does it cost?" is understood. In total a prompt is usually well under 4,000 tokens, which every supported model can read. The prompt is also trimmed to a token budget (MAX_PROMPT_TOKENS, ${DEFAULT_MAX_PROMPT_TOKENS} by default): the oldest remembered messages go first, then the least relevant passages. Both numbers are server settings: RETRIEVAL_TOP_K sets the number of passages and CONTEXT_MESSAGES sets the number of remembered messages (0 turns the memory off, 20 is the maximum). Your browser gets an anonymous id on the first visit (stored in local storage, no sign-in), and the server keeps your conversation in PostgreSQL under that id, so a reload brings it back. A background job removes it 24 hours after your last message (CHAT_HISTORY_TTL_HOURS), and the New chat button erases it at once. A question that was refused adds no answer to the memory. Facts always come from the passages, never from the remembered messages.

## Choosing the model
The model under the question box decides who writes the answer. The server default needs nothing from you. Local models run on the computer where the server runs, through Ollama. ChatGPT, Claude and any OpenAI-compatible service need your own API key, which stays in your browser tab and is never stored by the server. Once the key is entered, the list of models comes from the provider itself. Searching your documents always uses the server's own embedding model, whichever answer model you pick.

## Privacy and limits
Emails and phone numbers found in documents are masked before text is sent to a model. Uploaded files are deleted right after they are processed; the extracted text stays in the database until the document is deleted. By default a file can be up to 10 MB, ${DEFAULT_MAX_DOCUMENT_PAGES} pages and about one million characters of text (Word and Excel files may unpack to at most 50 MB), a question up to 500 characters, and a visitor can store up to 20 documents for 7 days. A monthly budget protects the server model from running up costs. The app is meant to run on your own computer, and the server listens only on that computer's own address (${LOCAL_HOST}): your documents, questions and conversations stay in your local database. The only thing that ever leaves is feedback, and only when you press Submit in the feedback window, which opens an email to the author with your text ready to send. This document is built in: it cannot be deleted or given a description, but you can switch it off.

## How to run it
1. Install Node.js, Git, Docker Desktop and yarn 1 (the backend uses yarn, the frontend npm). On Windows, a step-by-step PowerShell guide is in the docs folder.
2. Choose the AI setup with one command: offline (nothing to download), Ollama (free local models, about 6 GB) or OpenAI (your key).
3. Start the backend with make dev (it starts PostgreSQL and the OCR parser in Docker, then the API and the ingestion worker), then the frontend with npm run dev, and open http://${LOCAL_HOST}:3000.

## Questions to try
- What technologies does this app use, and why?
- How does hybrid retrieval work?
- How are citations kept honest?
- What happens when the documents do not contain the answer?
- Which file types are supported and what are the limits?
- How is my data protected, and where is my API key stored?
- Why is there no Redis, and how does OCR work?
- How do I run it on Windows?
- Where can I see how many tokens I used?
- How are Czech and Ukrainian documents searched?
- How is the quality of the answers checked?
- What are the limitations of this demo?
`
