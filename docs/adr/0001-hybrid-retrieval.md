# ADR 0001: Hybrid retrieval with reciprocal-rank fusion

**Status:** accepted

Keyword search finds exact terms (plan names, numbers) that embeddings blur; vector search finds paraphrases that
keywords miss. The mode is a request parameter (`keyword`, `vector`, `hybrid`) so the three can be compared on the same questions. Hybrid merges the two ranked lists with reciprocal-rank fusion (k = 60), which needs no score
normalisation between PostgreSQL `ts_rank_cd` and cosine similarity.

Refusal does not use the fused score. Each candidate keeps its raw vector similarity and keyword rank; the answer is
refused when no candidate clears `MIN_RETRIEVAL_SCORE` (vector) or `MIN_KEYWORD_SCORE` (keyword). The prompt adds a second
guard: the model replies `NOT_FOUND` when the passages do not contain the answer.
