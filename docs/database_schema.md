# Database

`supabase/migrations/` is the source of truth. This page maps the main tables to
their purpose.

| Area      | Main tables                                                                 | Purpose                                             |
| --------- | --------------------------------------------------------------------------- | --------------------------------------------------- |
| Lecture   | `lecture_sessions`, `lecture_lifecycle_events`                              | State, deadline and audit trail                     |
| Students  | `participants`, `comments`, `comment_likes`, `polls`, `poll_responses`      | Rows owned by one anonymous user within one lecture |
| Sync      | `lecture_live_state`, `comment_like_totals`, `poll_option_totals`           | Versions and cached totals for snapshots            |
| PDF       | `lecture_pdf_documents`, `lecture_pdf_publications`                         | Metadata and publication state, never file contents |
| AI        | `lecture_ai_control`, `ai_usage_ledger`, `ai_realtime_provider_calls`       | Budgets, reservations and provider calls            |
| AI output | `lecture_ai_summaries`, `lecture_ai_summary_revisions`, `ai_poll_proposals` | Drafts and immutable revisions                      |
| Archive   | `lecture_archive_state`, `lecture_archive_exports`                          | Retention and the export queue                      |

## Access rules

- Row Level Security is enabled on every exposed table.
- Student operations derive ownership from `auth.uid()`. An ID sent by the browser
  is never proof of ownership.
- Privileged functions live in a private schema with a fixed `search_path` and
  minimal grants.
- The service role is used only by Edge Functions.

## Changing the schema

Migrations are append-only. After adding one:

```bash
npx supabase db start
npm run test:db
```

Then regenerate `src/types/database.ts` from the output of
`npx supabase gen types --lang typescript --local --schema public`.
