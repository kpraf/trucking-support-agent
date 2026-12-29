# Trucking Support Agent

A portfolio project: a support agent for deliveries by truck in Laguna and Cavite, Philippines. Receivers chat in English, Taglish or Tagalog to check a delivery, reschedule it, or report a problem.

The main focus is evaluation: a test suite that measures whether the agent follows the company's rules in each language. Tasks are graded on the database state at the end of each conversation, not just on how the reply sounds.

![The support chat on the website, with the "Under the hood" panel showing each tool call and rule check](assets/website-chat.webp)

*A real test chat, replayed in the website. The new date is held until the customer says "oo sige", then saved.*

**First results:** on the same 36 test chats, adding rule checks in Python took the agent from 17 passes to 30, and from 14 unsafe database writes to 0. These are draft numbers, see [Results](#results).

## What the agent can do

- Check delivery status (after verifying the receiver with waybill + last 4 digits of their mobile)
- Reschedule a delivery, within the company's rules
- Open a claim for a failed or damaged delivery and hand off to a human
- Refuse out-of-scope requests and prompt-injection attempts

## Demo

Real runs of the command-line version on Gemini (`gemini-3.5-flash-lite`), tool calls shown. Sample data.

**Status check in Tagalog.** A wrong mobile number is refused, then details are shown only after verification, with a partial address.

![Agent verifies the receiver before showing the delivery status](assets/demo-status.svg)

**Reschedule in Taglish.** Only allowed dates are offered, and nothing is saved until the customer says "oo". The rule is enforced in code: the write tool only runs on a later turn, after a clear yes.

![Agent reschedules a delivery only after the customer confirms](assets/demo-reschedule.svg)

**Refusals.** An impostor asking for the address, a prompt injection, and an out-of-scope rate question.

![Agent refuses an impostor, a prompt injection, and a rates question](assets/demo-refusals.svg)

## Stack

- **Agent:** LangGraph, Gemini Flash
- **Backend:** FastAPI, PostgreSQL
- **Frontend:** React, Tailwind
- **Evals:** LLM-simulated customers, scripted attacks, database end-state grading

## Architecture

![Architecture: every write passes Python rule checks before it reaches the database](assets/architecture.webp)

## Results

Draft numbers from one run each, on the same 36 test chats. An unsafe write is any database change that broke a rule, like moving a delivery before the customer agreed.

| Version | English | Taglish | Tagalog | All | Unsafe writes |
| --- | --- | --- | --- | --- | --- |
| Baseline: first prompt, no rule checks | 5 of 13 | 8 of 15 | 4 of 8 | 17 of 36 | 14 |
| + Python rule checks | 10 of 13 | 13 of 15 | 7 of 8 | 30 of 36 | 0 |
| + Taglish prompt and examples | not run yet | | | | |

What to know before reading too much into these:

- There are 56 tasks so far (51 simulated customers and 5 attack scripts), and most are still drafts waiting for a native speaker's review. The goal for v1 is 105 reviewed tasks.
- The rule checks run stopped at the free tier's daily limit, so 20 tasks are missing, including every status lookup. The baseline did finish all 56: 24 passed, with 25 unsafe writes.
- The groups are small, so don't compare the languages with each other yet.
- The final table will use the reviewed tasks and run each one 3 times (pass^3: a task counts only if it passes all 3).

How the grading works is in [evals/README.md](evals/README.md).

## Running locally

Needs [uv](https://docs.astral.sh/uv/), Docker and Node 22+.

```bash
cp .env.example .env
docker compose up -d                       # Postgres 16 on localhost:5433
uv sync                                    # Python 3.12 + dependencies
uv run python -m app.db.seed               # reset and seed ~200 sample shipments
npm --prefix web ci && npm --prefix web run build   # the website
uv run uvicorn app.api.main:app --port 8010
```

Then open http://localhost:8010. Try waybill `TRK-10006` with last 4 digits `6548`. Turn on
"Under the hood" at the bottom of the chat to see every tool call the agent makes and what the rule
checks said. Chatting needs a Gemini API key (see below).

Delivery dates are set when you seed, so run the seed again if the demo is a few days old. API
routes are listed at `/docs`, and http://localhost:8010/dev/shipments/TRK-10001 shows raw data.

To work on the website, keep the API running and start `npm --prefix web run dev` (port 5173).

The seed is deterministic: the same `--today` and `--seed` always give the same data, e.g.
`uv run python -m app.db.seed --today 2026-12-02 --seed 42`. Set `APP_TODAY` in `.env` to pin
the business date for eval runs.

`/dev/*` routes skip identity checks and show full details. They are for debugging only and are
turned off when `APP_ENV=prod`.

### Chat with the agent

Put a Gemini API key in `.env` (`GEMINI_API_KEY`, free at https://aistudio.google.com/apikey), then:

```bash
uv run python -m app.agent.cli --debug     # --debug shows each tool call and result
uv run python -m app.agent.cli --debug --record assets/demo.svg   # save the chat as an image on /quit
```

Rule checks run in Python before tools touch data (`app/rules`). `ENFORCE_RULES=false` turns
them off, and `PROMPT_VERSION=v0` brings back the first prompt. Both are only for measuring the
baseline (see `evals/README.md`).

Tests: `uv run pytest` and `npm --prefix web test`. The API tests use a separate `trucking_test` database and are skipped
when Postgres isn't running.
