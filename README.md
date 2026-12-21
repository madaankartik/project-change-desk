# Project Change Desk

A small multi-tenant web app for a fictional real-estate developer. Design uploads a revised project brief, an LLM lists what changed, a reviewer approves or rejects each change, and the affected departments (e.g. Marketing) get in-app alerts for approved changes.

Two client organisations (**Alpha** and **Beta**) run on the same codebase; each is just a config file + database rows.

## Stack

| Layer | Choice |
|---|---|
| Frontend + API | Next.js 15 (App Router, server components, route handlers), plain JavaScript, Tailwind CSS v4, lucide icons |
| Database | PostgreSQL (Neon in the cloud, any Postgres locally) via `pg`, plain SQL migrations |
| Auth | Email + password (bcrypt), HMAC-signed httpOnly session cookie |
| AI | Any OpenAI-compatible Chat Completions API (OpenAI, Gemini, Groq, OpenRouter…), JSON output |
| PDF text | `unpdf` |
| Tests | Node's built-in test runner (`node:test`), no extra dependencies |
| Hosting | Vercel (app) + Neon (Postgres) |

## Architecture

```
 Browser (server-rendered HTML forms, no client JS needed)
    │  cookie: pcd_session = {userId, expiry} signed with SESSION_SECRET
    ▼
 Next.js on Vercel
    ├─ app/*/page.js            pages (projects, project detail, review, feed)
    ├─ app/api/**/route.js      JSON/form API: login, upload, compare, retry, decision, alerts
    ├─ lib/auth.js              loads user + org from DB on every request
    ├─ lib/policy.js            pure permission rules (unit tested)
    ├─ lib/repo.js              all SQL; every query filtered by org_id
    ├─ lib/ai.js  ───────────►  LLM API (timeout, error → comparison marked failed)
    └─ lib/changes.js           validates AI JSON, flags unverifiable evidence as uncertain
    ▼
 PostgreSQL (Neon)
```

### Data model (`db/migrations/001_init.sql`)

```
organizations (id, slug, name, settings jsonb)        settings = branding, approval rules, limits
users         (id, org_id, email, name, role, password_hash)   role: designer|reviewer|marketing|sales
projects      (id, org_id, name)
document_versions (id, org_id, project_id, version_no, filename, content, uploaded_by, created_at)  append-only
comparisons   (id, org_id, project_id, from_version_id, to_version_id, status, error, raw_response, model, attempts)
changes       (id, org_id, project_id, comparison_id, field, old_value, new_value, evidence_old, evidence_new,
               departments[], suggested_action, uncertain, uncertainty_note, status, is_current)
change_decisions (id, org_id, change_id, reviewer_id, decision, comment, created_at)   history, insert-only
alerts        (id, org_id, change_id, department, message, created_at)
alert_reads   (alert_id, user_id, read_at)                       per-user read state (migration 002)
```

### Workflow

1. **Designer** uploads `.txt` / text `.pdf` → new `document_versions` row with the next version number (old versions are never overwritten).
2. Designer runs **Compare with AI** on two versions → a `comparisons` row is created (`pending`) and the API answers immediately (202). The LLM call runs in the background (Next.js `after()`), and the page polls `GET /api/comparisons/:id` to show *Analysing → Done/Failed* live.
   - Each AI call has a per-attempt timeout; busy/rate-limited/timeout errors (429/5xx) are retried, then `AI_FALLBACK_MODEL` is tried, all inside a total time budget.
   - Success: each change is validated and saved as `changes.status = 'pending'`.
   - Failure: the comparison is kept with `status = 'failed'` and the error; **Retry** re-runs it. A run stuck in `running` (e.g. function killed) can be retried after 2 minutes.
3. **Reviewer** opens *Pending review*, approves or rejects with a comment. Each decision is inserted into `change_decisions`.
4. On approval the change becomes `is_current` for that field, and one `alerts` row per affected department is created.
5. **Marketing** sees the approved-change feed and alerts for `marketing`.

## Security notes

- **Org isolation**: the session only stores the user id. The user's `org_id` and role are loaded from the DB on each request, and every query in `lib/repo.js` includes `AND org_id = $user.org_id`. Requests for another org's project/change/version return **404** (so ids from other orgs aren't even confirmed to exist).
- **Server-side permissions**: upload/compare = designer; approve/reject = roles listed in the org's `approval.approverRoles`. The UI hides buttons, but the API checks again.
- **Approval can't be bypassed**: the decision runs in a transaction with `SELECT … FOR UPDATE`, re-checks org, role and `status = 'pending'` (409 if already decided). Only `decideChange` sets `approved`/`is_current`, and the feed reads only approved changes.
- **AI hallucinations**: the prompt asks for exact quotes as evidence. `parseChanges` checks that each quote really appears in the old/new text; if not (or the department is unknown), the change is marked **uncertain** with a note, shown with a ⚠ badge, and it still needs human approval.
- **Keys**: only in environment variables (`.env` locally, Vercel env settings in the cloud). Never sent to the browser; `.env` is git-ignored.
- **Cost control**: documents are truncated to 20k chars, `temperature 0`, and each org has `limits.maxAiRunsPerDay` (HTTP 429 when exceeded).

## Screens

Login (split layout, demo shortcuts when `DEMO_MODE=true`) · Dashboard (KPIs, pending changes, activity timeline) · Projects (cards) · Project page with tabs: Overview (current approved values), Versions (drag-and-drop upload, history), AI comparisons (run + live status + retry), All changes · Side-by-side comparison with highlighted evidence · Review queue (status/project filters, approve/reject dialog with comment) · Change feed · Alerts (department-scoped, read/unread) · Audit log. Each organisation's colour and logo text come from its config.

## Setup (local)

Requirements: Node 20+, a Postgres database (local or a free Neon database).

```bash
npm install
cp .env.example .env        # then fill in the values
npm run db:migrate          # creates tables
npm run db:seed             # creates Alpha + Beta orgs, projects and demo users
npm run dev                 # http://localhost:3000
```

### Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `SESSION_SECRET` | Long random string for signing session cookies |
| `AI_PROVIDER` | `openai-compatible` (default) or `mock` (rule-based diff, no key needed) |
| `AI_BASE_URL` | e.g. `https://api.openai.com/v1`, `https://generativelanguage.googleapis.com/v1beta/openai`, `https://api.groq.com/openai/v1` |
| `AI_API_KEY` | API key for that provider |
| `AI_MODEL` | e.g. `gpt-4o-mini`, `gemini-2.0-flash`, `llama-3.3-70b-versatile` |
| `AI_FALLBACK_MODEL` | Optional second model used when the main one is busy or failing |
| `AI_TIMEOUT_MS` | Per-attempt AI timeout (default 25000) |
| `AI_TOTAL_BUDGET_MS` | Total time for all attempts (default 50000, below the 60 s function limit) |
| `AI_REASONING_EFFORT` | Optional, e.g. `low`, only for reasoning models that support it |
| `DEMO_MODE` | `true` shows demo-account shortcuts on the login page (demo only) |
| `SEED_PASSWORD` | Password given to seeded demo users (seed script only) |

### Demo accounts (password = your `SEED_PASSWORD`, shared separately)

| Email | Role |
|---|---|
| designer@alpha.test | Alpha Designer |
| reviewer@alpha.test | Alpha Reviewer |
| marketing@alpha.test | Alpha Marketing |
| reviewer@beta.test | Beta Reviewer |

Sample documents are in `samples/`.

## Onboarding a new organisation

Organisations are config, not code. Create a JSON file like `config/orgs/beta.json` (name, branding colour/logo text, approval roles, comment-on-reject rule, daily AI limit, projects, users) and run:

```bash
npm run onboard -- config/orgs/beta.json
```

For 100 organisations: the same code and database serve all of them. Onboarding becomes an admin screen or API that inserts the org row, with optional per-org subdomain/SSO later.

## Tests

```bash
npm test
```

- `tests/access-control.test.js`: org isolation, designer-only upload, reviewer-only approval, cross-org denial (404), non-reviewer denial (403), double-approval (409), org-specific comment rule.
- `tests/ai-parsing.test.js`: JSON extraction, rejecting malformed output, flagging invented changes as uncertain, and the Cedar Heights sample producing exactly 3 changes.
- `tests/ai-retry.test.js`: a busy (503) provider is retried and then the fallback model is used; a bad key (401) is not retried.

Quick manual API checks (after logging in with `curl -c jar`):

```bash
curl -b beta.jar http://localhost:3000/api/projects/1            # Beta → Alpha project: 404
curl -b marketing.jar -H 'content-type: application/json' \
     -d '{"decision":"approved"}' http://localhost:3000/api/changes/1/decision   # 403
```

## Deployment (Vercel + Neon)

1. Create a Neon project, copy its connection string.
2. Run `npm run db:migrate` and `npm run db:seed` locally with `DATABASE_URL` pointing at Neon.
3. Import the GitHub repo in Vercel, add the environment variables above (not `SEED_PASSWORD`), deploy.
4. Compare routes use `maxDuration = 60` so slower model calls don't hit the function limit.

**Diagnosing problems:** failed comparisons keep their error text in the DB and UI; server errors are logged with the comparison id (`[comparison N] failed: …`) in Vercel's function logs. For an outage, check the Vercel/Neon/AI-provider status pages; pending data is never lost because state lives in Postgres.

## AI usage and cost

- One LLM call per comparison: system prompt + two documents in, a JSON list of changes out. For the sample briefs this is roughly 600 input and 300–500 output tokens, so the cost per comparison is a small fraction of a cent on small models. Check the current per-token price of whichever model you configure.
- `AI_PROVIDER=mock` runs a deterministic rule-based diff, used for tests and for demos without a key.

## Known limitations

- Background AI work uses Next.js `after()` within the same function (60 s budget); a real queue (e.g. SQS / Inngest) would be better for very large documents.
- No password reset, user management UI or audit log viewer beyond decision history.
- Scanned PDFs (images) are not supported; only text-based PDFs.

## Time spent and AI assistance

- Hours spent: _fill in_
- Built with help from an AI coding assistant (Claude). Third-party libraries: Next.js, React, pg, bcryptjs, unpdf.
