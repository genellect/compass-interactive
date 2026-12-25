# Security and data handling

To report a vulnerability, use the private channel in
[`.github/SECURITY.md`](../.github/SECURITY.md).

## Identity

- **Students** join anonymously. Each participant belongs to one user and one
  lecture, and Row Level Security enforces that boundary.
- **Teachers** sign in with Google and an authenticator app (TOTP). Application
  sessions last at most eight hours and stop working when the underlying sign-in,
  membership or authenticator changes.
- **Displays** use a short-lived token limited to one lecture. It never carries
  teacher permissions.

Student and teacher sign-in use separate clients and storage, so one cannot act as
the other.

## Where secrets live

| Location                | May hold                                                          |
| ----------------------- | ----------------------------------------------------------------- |
| Browser                 | Public Supabase, Turnstile and Worker settings, and feature flags |
| Supabase Edge Functions | OpenAI key, service role and signing keys                         |
| Cloudflare Workers      | Verification keys and storage bindings                            |
| Repository              | None                                                              |

Any variable that starts with `VITE_` is visible to every visitor.

## AI safety

- Every paid call needs teacher permission, an open lecture, remaining budget and a
  free concurrency lane.
- Lecture content is passed to the model as untrusted data.
- Academic answers must cite sources that were verified independently of the model.
  Answers shown automatically are labeled as not yet confirmed by the teacher.

## Data

**Stored:** lecture state, comments, poll answers, optional nicknames, completed
caption windows, AI output and usage, and teacher account metadata.

**Not stored:** audio, PDF contents in the database, student names or numbers,
grades, and Google or TOTP secrets in application tables.

- PDFs and archives stay in a private bucket and are served through short-lived
  tickets.
- Closed lectures are normally readable for 30 days. Access ends at expiry even if
  cleanup has not run yet.
- OpenAI receives only bounded PDF text, transcript and comment windows, live audio
  for captions the teacher starts, and literature excerpts for academic answers.
