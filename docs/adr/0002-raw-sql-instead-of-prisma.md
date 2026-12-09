# ADR 0002: Parameterised SQL with `pg` instead of Prisma

**Status:** accepted, deviates from the brief ("Prisma, with raw SQL for vector and full-text queries")

Almost every query in this app is vector or full-text, which Prisma runs as raw SQL anyway. The remaining CRUD is five
small statements. A thin `PgService` (typed rows, parameters only, never string concatenation) plus one `schema.sql` file
(no migrations: the data is local and can be recreated) keeps the data layer small and fully visible. Prisma or Drizzle can replace the repositories later without
touching services, because every query lives in a `*.repository.ts` file.
