# ADR 0003: Ingestion runs in a background worker backed by Postgres

**Status:** accepted (amended 2026-12-09: the queue moved from Redis/BullMQ to a Postgres table)

Uploads return immediately with status `pending`. A worker parses, chunks, embeds and indexes the document, so a slow PDF
or URL never blocks the API and the UI can show progress by polling. Uploaded files are written under a random name in
`UPLOAD_DIR`, deleted by the worker in a `finally` block, and a scheduled job removes anything older than one hour.
URL ingestion checks `robots.txt`, blocks private addresses at connect time (SSRF), follows few redirects and caps size
and time.

The queue is the `ingest_jobs` table. A worker polls it every second and takes one job with
`DELETE ... WHERE id = (SELECT ... FOR UPDATE SKIP LOCKED) RETURNING payload`, so two workers never get the same job and no
extra service is needed. A job is taken once (no automatic retry); if the process dies mid-job, the maintenance task marks
the document as failed after 30 minutes. Conversation memory (`chat_turns`) is a Postgres table too, so the whole app
needs only PostgreSQL.
