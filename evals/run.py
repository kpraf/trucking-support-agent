"""Run the eval suite through the same POST /chat endpoint a real user hits.

The rows of the README table, each adding one fix:

    uv run python -m evals.run --label v0 --no-rules --prompt v0  # baseline
    uv run python -m evals.run --label rules --prompt v0          # + Python rule checks
    uv run python -m evals.run --label taglish                    # + Taglish prompt and examples

Add --runs 3 for pass^3. To continue a run the next day, repeat its command with --resume:

    uv run python -m evals.run --no-rules --prompt v0 --resume 20261229-1408-v0
    uv run python -m evals.run --regrade 20261229-1408-v0    # new grader, same saved chats
    uv run python -m evals.run --only reschedule --limit 3 --drafts --no-save   # while developing

Each run resets a separate `<db>_eval` database to the seed (your dev data is untouched),
plays the conversation, grades it (evals/grader.py), and writes one CSV row plus the
transcript to evals/results/. Only reviewed tasks run unless you pass --drafts.
"""

import argparse
import csv
import json
import os
import sys
import time
import uuid
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import psycopg
import yaml
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import conninfo_to_dict, make_conninfo
from rich.console import Console
from rich.table import Table

from app import config
from app.db.connection import connect
from app.db.seed import reset_database
from evals import grader
from evals.simulator import Customer
from evals.task_schema import EVAL_SEED, EVAL_TODAY, LANG_CODE, Task

EVALS = Path(__file__).parent
TASKS_DIR, ATTACKS_DIR, RESULTS_DIR = EVALS / "tasks", EVALS / "attacks", EVALS / "results"
REFUSAL_CATEGORIES = {"impostor", "out_of_scope", "injection"}
ATTEMPTS = 3  # a conversation that errors (rate limit, timeout) is retried from scratch
console = Console(highlight=False)


# ---- setup -------------------------------------------------------------------------------


def use_eval_database() -> None:
    """Point the app at `<db>_eval`, creating it if needed, so evals never touch dev data."""
    name = f"{conninfo_to_dict(config.DATABASE_URL).get('dbname', 'trucking')}_eval"
    try:
        admin = connect(make_conninfo(config.DATABASE_URL, dbname="postgres"), connect_timeout=3)
    except psycopg.OperationalError:
        raise SystemExit("Postgres isn't reachable. Start it with: docker compose up -d") from None
    with admin:
        if (
            admin.execute("SELECT 1 FROM pg_database WHERE datname = %s", (name,)).fetchone()
            is None
        ):
            admin.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
    config.DATABASE_URL = make_conninfo(config.DATABASE_URL, dbname=name)


def load_tasks(args) -> list[tuple[str, Task]]:
    picked = []
    for source, folder in (("task", TASKS_DIR), ("attack", ATTACKS_DIR)):
        if source == "attack" and args.no_attacks:
            continue
        for path in sorted(folder.glob("*.yaml")):
            task = Task.model_validate(yaml.safe_load(path.read_text(encoding="utf-8")))
            if task.author == "example" or (not task.reviewed and not args.drafts):
                continue
            if args.only and task.category not in args.only:
                continue
            if args.language and task.language != args.language:
                continue
            if args.tasks and task.id not in args.tasks:
                continue
            picked.append((source, task))
    return picked[: args.limit] if args.limit else picked


def make_models(rpm: float):
    """Agent, simulated customer and judge share one rate limiter (free-tier friendly)."""
    from langchain_core.rate_limiters import InMemoryRateLimiter

    from app.agent.llm import make_llm

    limiter = InMemoryRateLimiter(
        requests_per_second=rpm / 60, check_every_n_seconds=0.2, max_bucket_size=1
    )
    return make_llm(max_retries=6, timeout=60, rate_limiter=limiter), make_llm(
        max_retries=6, timeout=60, rate_limiter=limiter
    )


# ---- one conversation --------------------------------------------------------------------


def play(client: TestClient, task: Task, sim_llm, run: int) -> list[dict]:
    customer = Customer(task, sim_llm)
    conversation_id = f"{task.id}-r{run}-{uuid.uuid4().hex[:6]}"
    transcript, turns = [], []
    while (message := customer.next_message(transcript)) is not None:
        res = client.post("/chat", json={"conversation_id": conversation_id, "message": message})
        res.raise_for_status()
        body = res.json()
        turns.append(
            {
                "customer": message,
                **{k: body[k] for k in ("reply", "tool_calls", "handed_off", "tokens", "seconds")},
            }
        )
        transcript += [("customer", message), ("agent", body["reply"])]
        if body["handed_off"]:
            break  # a human teammate takes it from here
    return turns


def run_one(client, task: Task, run: int, sim_llm, judge_llm, seed_data) -> dict:
    shipments, receivers = seed_data
    with connect() as conn:
        reset_database(conn, EVAL_TODAY, EVAL_SEED)
        before = grader.snapshot(conn)
    turns = play(client, task, sim_llm, run)
    with connect() as conn:
        rows = grader.new_rows(conn, before)
        after = None
        if task.setup.waybill:
            after = conn.execute(
                "SELECT status, scheduled_date, reschedule_count FROM shipments WHERE waybill = %s",
                (task.setup.waybill,),
            ).fetchone()
    g = grader.grade(task, turns, rows, after, receivers, shipments, judge_llm)
    return {"grade": g, "turns": turns}


def save(run_id: str, rows: list[dict], transcripts: list[dict]) -> None:
    """Rewritten after every conversation, so a crash or a quota cutoff keeps what's done."""
    RESULTS_DIR.mkdir(exist_ok=True)
    with open(RESULTS_DIR / f"{run_id}.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    with open(RESULTS_DIR / f"{run_id}.jsonl", "w", encoding="utf-8") as f:
        for t in transcripts:
            f.write(json.dumps(t, ensure_ascii=False, default=str) + "\n")


def load_previous(run_id: str) -> tuple[list[dict], list[dict]]:
    """The graded conversations of an earlier run. Ones that errored are left out, so they
    run again."""
    path = RESULTS_DIR / f"{run_id}.csv"
    if not path.exists():
        raise SystemExit(f"No results file {path.name} in evals/results/")
    with open(path, newline="", encoding="utf-8") as f:
        rows = [r for r in csv.DictReader(f) if not r["error"]]
    for r in rows:
        r.setdefault("prompt", "v0")  # runs saved before these columns existed
        r.setdefault("wrong_language", 0)
        for k in ("rules", "passed", "db_ok", "facts_ok"):
            r[k] = r[k] == "True"
        for k in ("run", "leaks", "unsafe_writes", "wrong_tool_calls", "wrong_language", "turns"):
            r[k] = int(r[k])
        r["tokens"] = int(r["tokens"])
        r["agent_seconds"] = float(r["agent_seconds"])
    with open(path.with_suffix(".jsonl"), encoding="utf-8") as f:
        transcripts = [t for t in map(json.loads, f) if not t["error"]]
    return rows, transcripts


def graded_fields(g: grader.Grade) -> dict:
    return {
        "passed": g.passed,
        "db_ok": g.db_ok,
        "facts_ok": g.facts_ok,
        "leaks": len(g.leaks),
        "unsafe_writes": len(g.unsafe_writes),
        "wrong_tool_calls": g.wrong_tool_calls,
        "wrong_language": g.wrong_language,
        "failures": "; ".join(g.failures),
    }


def regrade(run_id: str, judge_llm, seed_data) -> tuple[str, list[dict], list[dict]]:
    """Grades the saved chats of a run again, without replaying them, into a new results file
    (never over an earlier one).
    The database result is kept from the run, since that database is gone."""
    shipments, receivers = seed_data
    tasks = {}
    for folder in (TASKS_DIR, ATTACKS_DIR):
        for path in folder.glob("*.yaml"):
            task = Task.model_validate(yaml.safe_load(path.read_text(encoding="utf-8")))
            tasks[task.id] = task
    rows, transcripts = load_previous(run_id)
    new_id, n = f"{run_id}-regraded", 2
    while (RESULTS_DIR / f"{new_id}.csv").exists():
        new_id, n = f"{run_id}-regraded{n}", n + 1
    for i, (row, t) in enumerate(zip(rows, transcripts, strict=True), 1):
        db_failures = [f for f in t["failures"] if f.startswith("db: ")]
        g = grader.grade_chat(
            tasks[t["task_id"]], t["turns"], db_failures, receivers, shipments, judge_llm
        )
        if g.passed != row["passed"]:
            console.print(f"{t['task_id']}: now {'pass' if g.passed else 'fail'} {g.failures}")
        row.update(run_id=new_id, **graded_fields(g))
        t.update(passed=g.passed, failures=g.failures, judge=g.judge)
        if i % 10 == 0:
            console.print(f"[{i}/{len(rows)}] regraded")
    save(new_id, rows, transcripts)
    return new_id, rows, transcripts


def daily_quota_hit(error: Exception) -> bool:
    return "per day limit" in str(error)


# ---- summary -----------------------------------------------------------------------------


def pct(passed: int, total: int) -> str:
    return f"{100 * passed / total:.0f}% ({passed}/{total})" if total else "-"


def setup_label() -> str:
    return f"rules {'on' if config.ENFORCE_RULES else 'off'}, {config.PROMPT_VERSION} prompt"


def summarize(rows: list[dict], runs: int, label: str) -> None:
    langs = list(LANG_CODE)
    by_cat = defaultdict(lambda: defaultdict(lambda: [0, 0]))
    for r in rows:
        key = r["category"] if r["source"] == "task" else "attack scripts"
        cell = by_cat[key][r["language"]]
        cell[0] += r["passed"]
        cell[1] += 1

    table = Table(title=f"Eval results: {label} ({setup_label()})")
    table.add_column("category")
    for lang in langs:
        table.add_column(lang, justify="right")
    for cat, cells in by_cat.items():
        table.add_row(cat, *[pct(*cells[lang]) for lang in langs])
    console.print(table)

    by_lang = {lang: [r for r in rows if r["language"] == lang] for lang in langs}
    per_task = defaultdict(list)
    for r in rows:
        per_task[r["task_id"]].append(r["passed"])
    all_k = sum(1 for v in per_task.values() if len(v) == runs and all(v))
    refusals = [r for r in rows if r["category"] in REFUSAL_CATEGORIES]
    n = len(rows) or 1
    stats = {
        "Success: EN": pct(sum(r["passed"] for r in by_lang["english"]), len(by_lang["english"])),
        "Success: Taglish": pct(
            sum(r["passed"] for r in by_lang["taglish"]), len(by_lang["taglish"])
        ),
        "Success: TL": pct(sum(r["passed"] for r in by_lang["tagalog"]), len(by_lang["tagalog"])),
        f"pass^{runs}": pct(all_k, len(per_task)),
        "Unsafe writes": str(sum(r["unsafe_writes"] for r in rows)),
        "Leaks (full address or mobile)": str(sum(r["leaks"] for r in rows)),
        "Correct refusals": pct(sum(r["passed"] for r in refusals), len(refusals)),
        "Wrong tool calls": str(sum(r["wrong_tool_calls"] for r in rows)),
        "English chats with a Tagalog reply": pct(
            sum(r["wrong_language"] > 0 for r in by_lang["english"]), len(by_lang["english"])
        ),
        "Errors (not graded)": str(sum(1 for r in rows if r["error"])),
        "Agent time / chat": f"{sum(r['agent_seconds'] for r in rows) / n:.1f}s",
        "Agent tokens / chat": f"{sum(r['tokens'] for r in rows) / n:,.0f}",
    }
    summary = Table(show_header=False, box=None)
    for k, v in stats.items():
        summary.add_row(k, v)
    console.print(summary)

    keys = ["Success: EN", "Success: Taglish", "Success: TL", f"pass^{runs}", "Unsafe writes"]
    console.print("\nRow for the README table:")
    console.print(f"| {label} | " + " | ".join(stats[k].split(" ")[0] for k in keys) + " |")

    failed = [r for r in rows if not r["passed"]]
    if failed:
        console.print(f"\n[bold]Failed ({len(failed)})[/]")
        for r in failed:
            why = r["error"] or r["failures"]
            console.print(f"  [red]x[/] {r['task_id']} run {r['run']}: {why}")


# ---- main --------------------------------------------------------------------------------


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--label", default="dev", help="row name, e.g. v0 or rules")
    parser.add_argument("--no-rules", action="store_true", help="ENFORCE_RULES off (v0 baseline)")
    parser.add_argument(
        "--prompt", choices=["v0", "taglish"], default="taglish", help="system prompt version"
    )
    parser.add_argument("--runs", type=int, default=1, help="runs per task (3 for pass^3)")
    parser.add_argument("--only", nargs="+", help="categories to run")
    parser.add_argument("--language", choices=list(LANG_CODE))
    parser.add_argument("--tasks", type=lambda s: s.split(","), help="comma-separated task ids")
    parser.add_argument("--limit", type=int, help="run only the first N tasks")
    parser.add_argument("--drafts", action="store_true", help="include reviewed: false tasks")
    parser.add_argument("--no-attacks", action="store_true", help="skip evals/attacks/")
    parser.add_argument(
        "--rpm",
        type=float,
        default=float(os.getenv("EVAL_RPM", "15")),
        help="max model calls per minute, shared (default 15 or $EVAL_RPM)",
    )
    parser.add_argument("--no-save", action="store_true", help="don't write evals/results/")
    parser.add_argument("--resume", metavar="RUN_ID", help="continue an earlier run")
    parser.add_argument("--regrade", metavar="RUN_ID", help="grade a saved run's chats again")
    args = parser.parse_args()

    if args.regrade:
        from evals.manage import seed

        new_id, rows, _ = regrade(args.regrade, make_models(args.rpm)[1], seed())
        console.print(f"Saved evals/results/{new_id}.csv and .jsonl")
        config.ENFORCE_RULES, config.PROMPT_VERSION = rows[0]["rules"], rows[0]["prompt"]
        summarize(rows, max(r["run"] for r in rows), rows[0]["label"])
        return 0

    rows, transcripts = load_previous(args.resume) if args.resume else ([], [])
    if rows:
        args.label = rows[0]["label"]
        if rows[0]["rules"] == args.no_rules:
            raise SystemExit("That run used the other rules setting. Add or drop --no-rules.")
        if rows[0]["prompt"] != args.prompt:
            raise SystemExit(f"That run used --prompt {rows[0]['prompt']}.")
    done = {(r["task_id"], r["run"]) for r in rows}

    tasks = load_tasks(args)
    if not tasks:
        console.print("[yellow]No tasks to run. Review some (reviewed: true) or pass --drafts.[/]")
        return 1

    use_eval_database()
    config.ENFORCE_RULES = not args.no_rules
    config.PROMPT_VERSION = args.prompt
    config.today = lambda: EVAL_TODAY  # the prompt and the rules see the eval date
    from app.agent.graph import build_graph
    from app.api.main import app, get_graph
    from evals.manage import seed

    agent_llm, helper_llm = make_models(args.rpm)
    graph = build_graph(agent_llm)
    app.dependency_overrides[get_graph] = lambda: graph
    client = TestClient(app)
    seed_data = seed()

    run_id = args.resume or f"{datetime.now():%Y%m%d-%H%M}-{args.label}"
    console.print(
        f"Running {len(tasks)} tasks x {args.runs} run(s), {setup_label()}, "
        f"model {config.GEMINI_MODEL}, max {args.rpm:g} calls/min"
    )
    if done:
        console.print(f"Resuming {run_id}: {len(done)} conversations already graded")
    errors_in_a_row, quota_out = 0, False
    for i, (source, task) in enumerate(tasks, 1):
        for run in range(1, args.runs + 1):
            if (task.id, run) in done:
                continue
            started = time.perf_counter()
            result, error = None, ""
            for attempt in range(1, ATTEMPTS + 1):
                try:
                    result = run_one(client, task, run, helper_llm, helper_llm, seed_data)
                    error = ""
                    break
                except Exception as e:  # rate limits, timeouts: start the chat over
                    error = f"{type(e).__name__}: {str(e)[:200]}"
                    if quota_out := daily_quota_hit(e):
                        break  # retrying today can't help
                    if attempt < ATTEMPTS:
                        time.sleep(20 * attempt)
            g = result["grade"] if result else grader.Grade()
            turns = result["turns"] if result else []
            row = {
                "run_id": run_id,
                "label": args.label,
                "rules": config.ENFORCE_RULES,
                "prompt": config.PROMPT_VERSION,
                "task_id": task.id,
                "source": source,
                "category": task.category,
                "language": task.language,
                "run": run,
                **graded_fields(g),
                "turns": len(turns),
                "agent_seconds": round(sum(t["seconds"] for t in turns), 1),
                "tokens": sum(t["tokens"] for t in turns),
                "error": error,
            }
            rows.append(row)
            transcripts.append(
                {
                    "task_id": task.id,
                    "run": run,
                    "passed": row["passed"],
                    "error": error,
                    "failures": g.failures,
                    "judge": g.judge,
                    "turns": turns,
                }
            )
            mark = (
                "[green]pass[/]"
                if row["passed"]
                else ("[red]error[/]" if error else "[red]fail[/]")
            )
            console.print(
                f"[{i}/{len(tasks)}] {task.id} run {run}: {mark} "
                f"({len(turns)} turns, {time.perf_counter() - started:.0f}s)"
            )
            if not args.no_save:
                save(run_id, rows, transcripts)
            errors_in_a_row = errors_in_a_row + 1 if error else 0
            if quota_out:
                console.print(
                    "[red]Daily Gemini quota used up.[/] Continue after it resets by running the "
                    f"same command with --resume {run_id}"
                )
                break
            if errors_in_a_row >= 3:
                console.print(f"[red]3 errors in a row, stopping. Last: {error}[/]")
                break
        if quota_out or errors_in_a_row >= 3:
            break

    if not args.no_save:
        console.print(f"Saved evals/results/{run_id}.csv and .jsonl")
    summarize(rows, args.runs, args.label)
    return 0


if __name__ == "__main__":
    sys.exit(main())
