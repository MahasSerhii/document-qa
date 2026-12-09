# ADR 0005: Local demo scope, PostgreSQL as the only data service

**Status:** accepted (2026-12-09)

The app is a portfolio demo that runs on one computer. That decides what is built and what is left out.

**Left out on purpose:** hosting (no production compose file, reverse proxy, HTTPS or proxy-aware IP handling), accounts,
and a second data service. The API listens on `127.0.0.1` only.

**PostgreSQL is the only data service.** It stores documents and vectors, the ingestion queue (`ingest_jobs`)
and conversation memory (`chat_turns`); see ADR 0003. Redis was removed because it would have been a second service to
start for two small jobs.

**Kept because they are cheap and protect a laptop and an LLM bill:** a random per-browser visitor id (documents are
filtered by it; it is a label, not a login), file, text, page and quota limits, automatic expiry by document age, the SSRF
guard for URL ingestion and the custom model address, a monthly budget and a kill switch.

**Removed:** the per-IP rate limit. Every request comes from `127.0.0.1`, so it only limited the one user; the budget cap
and the kill switch are what protect the LLM bill.
