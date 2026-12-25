# Architecture

COMPASS Interactive connects a teacher, a classroom display and up to about 300
students in one live lecture. The design keeps joining effortless while ownership,
paid AI work and backend load stay bounded.

## Principles

- The browser may be optimistic, but the server decides authorization, expiry and
  spending.
- Students poll one compact, versioned snapshot instead of holding many
  subscriptions.
- PDF bytes, audio and full transcripts never enter the database.
- AI output is optional and stays under the teacher's control.
- `/demo` runs without any backend.

## System

```mermaid
flowchart LR
  Student["Student browser"] -->|"anonymous Auth + versioned RPC"| Supabase["Supabase Auth / Postgres"]
  Teacher["Teacher browser"] -->|"Admin identity and paid-intent controls"| Edge["Supabase Edge Functions"]
  Display["Classroom display"] -->|"scoped display session"| Edge
  Edge -->|"authorized RPC"| Supabase

  Teacher -->|"PDF metadata + Admin session"| Edge
  Teacher -->|"bound PDF stream"| Worker
  Worker -->|"nonce/job coordination"| Edge
  Teacher -.->|"recovery mode only"| Publisher["Local Publisher"]
  Publisher -.->|"mutually exclusive private writer"| R2["Private Cloudflare R2"]
  PowerPoint["PowerPoint for Windows"] -.->|"actual stable slide position"| Presenter["Presenter Bridge on 127.0.0.1"]
  Teacher -.->|"short-lived pairing"| Presenter
  Presenter -.->|"scoped page commit"| Edge
  Student -->|"short-lived archive/PDF access"| Worker["Cloudflare Worker"]
  Worker --> R2

  Edge -->|"bounded explicit calls"| OpenAI["OpenAI API"]
  Edge -->|"one daily operations digest"| Email["Email provider"]
  Supabase -->|"sanitized archive outbox"| Edge
  Edge -->|"machine-authenticated ingest"| Worker
```

## Key decisions

**Snapshots instead of Realtime subscriptions.** Clients fetch a versioned
snapshot about every five seconds, slow down in background tabs and back off on
failure. Comments, polls, slides and captions converge through the same path, so
load grows with one predictable request per student.

**Server time owns the lecture.** Starting a lecture sets a deadline of at most 90
minutes. Manual close and automatic expiry share one idempotent transition, and
every write checks the deadline itself, so a missed scheduled job cannot keep a
lecture alive.

**PDFs bypass the database.** An Edge Function signs a short-lived ticket bound to
one upload. A Cloudflare Worker verifies the ticket, size, type and hash, then
stores an immutable object in a private bucket. Students see it only after the
database and the Worker agree on its version.

**AI spending is reserved before the call.** Each start checks the lecture state,
permission, budget, concurrency lane and an idempotency key. A provider timeout is
recorded as an uncertain outcome and is never retried automatically. Poll drafts
stay private until the teacher uses them.

**Closed lectures become static.** A sanitized archive is exported to private
storage, so later viewers do not touch the live database.

## Code map

| Path                           | Responsibility                                    |
| ------------------------------ | ------------------------------------------------- |
| `src/context`                  | Shared student and display state                  |
| `src/repositories`             | The only place the browser talks to the backend   |
| `src/lib/adminAuth`            | Teacher sign-in, separate from the student client |
| `supabase/functions`           | Admin operations, AI admission, external services |
| `supabase/migrations`          | Schema, RLS policies and RPCs                     |
| `cloudflare/asset-worker`      | PDF upload, range delivery and archives           |
| `cloudflare/presenter-gateway` | Gateway for the PowerPoint integration            |
| `presenter-bridge`             | Windows app that follows the current slide        |
| `publisher`                    | Offline recovery path for PDF publishing          |

`VITE_PHASE*` variables are feature flags. The numbers are the order in which the
features were built.
