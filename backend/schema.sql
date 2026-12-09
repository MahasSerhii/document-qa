CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  source_type text NOT NULL,
  source_ref text NOT NULL,
  status text NOT NULL,
  error_message text,
  description text,
  content text,
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE documents ADD COLUMN IF NOT EXISTS owner_id uuid;
CREATE INDEX IF NOT EXISTS documents_owner_idx ON documents (owner_id);
DELETE FROM documents WHERE owner_id IS NULL AND NOT is_default;

CREATE UNIQUE INDEX IF NOT EXISTS documents_single_default_idx ON documents ((true)) WHERE is_default;

CREATE TABLE IF NOT EXISTS chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  content text NOT NULL,
  page integer,
  position integer NOT NULL,
  embedding vector({{EMBEDDING_DIMENSIONS}}),
  ts_config regconfig NOT NULL DEFAULT 'english',
  tsv tsvector
);

ALTER TABLE chunks ADD COLUMN IF NOT EXISTS ts_config regconfig NOT NULL DEFAULT 'english';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'chunks' AND column_name = 'tsv' AND is_generated = 'ALWAYS'
  ) THEN
    ALTER TABLE chunks DROP COLUMN tsv;
    ALTER TABLE chunks ADD COLUMN tsv tsvector;
    UPDATE chunks SET tsv = to_tsvector(ts_config, content);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS chunks_document_idx ON chunks (document_id);
CREATE INDEX IF NOT EXISTS chunks_tsv_idx ON chunks USING gin (tsv);
CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS queries (
  id uuid PRIMARY KEY,
  question text NOT NULL,
  mode text NOT NULL,
  answer text NOT NULL,
  outcome text NOT NULL,
  citations jsonb NOT NULL DEFAULT '[]',
  retrieved_chunk_ids uuid[] NOT NULL DEFAULT '{}',
  retrieved_scores double precision[] NOT NULL DEFAULT '{}',
  tokens_in integer NOT NULL,
  tokens_out integer NOT NULL,
  cost_usd double precision NOT NULL,
  latency_ms integer NOT NULL,
  model text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE queries ADD COLUMN IF NOT EXISTS owner_id uuid;
CREATE INDEX IF NOT EXISTS queries_created_idx ON queries (created_at);

CREATE TABLE IF NOT EXISTS document_prefs (
  owner_id uuid NOT NULL,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  is_active boolean NOT NULL,
  PRIMARY KEY (owner_id, document_id)
);

CREATE TABLE IF NOT EXISTS llm_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  model text NOT NULL,
  tokens_in integer NOT NULL,
  tokens_out integer NOT NULL,
  cost_usd double precision NOT NULL,
  latency_ms integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS llm_usage_created_idx ON llm_usage (created_at);

CREATE TABLE IF NOT EXISTS ingest_jobs (
  id bigserial PRIMARY KEY,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS rate_limits;

CREATE TABLE IF NOT EXISTS chat_turns (
  id bigserial PRIMARY KEY,
  session_id text NOT NULL,
  turn jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_turns_session_idx ON chat_turns (session_id, id);
