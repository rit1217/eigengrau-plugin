# Run engine (L tier) and shared build steps

Ported from ashura 0.1.0. Paths moved into the Effort; `decisions.tsv` replaced by Ledger writes; the integrator's jobs moved to the lead (restack) and the Orchestrator (post-merge upkeep).

## Paths

- `top` = `git rev-parse --show-toplevel`; `wiki` = the main checkout's `.wiki`.
- `effort` = `<wiki>/efforts/<slug>/`.
- `run` = `YYYYMMDD-<slug>`; `run_dir` = `<effort>/runs/<run>/` with `state.md`, `subtasks.md`, `qa.md`.
- `task_dir` = `<run_dir>/T<n>/` with `plan.md`, `research.md`, `qa.md`, `status.md`, `review-<k>.md`, `verify.md`, `pr-body.md`.
- `wt` = `<top>/.claude/worktrees/eg-<run>-T<n>`; branch `eg/<run>/T<n>-<slug>`.
- M tier uses one worktree `<top>/.claude/worktrees/eg-<slug>`, branch `eg/<slug>`, `task_dir` = `<effort>/build/`.

## Phase 0. Setup

1. `working` = `git branch --show-current`. Detached, `main` or `master`: warn that Ticket branches merge into a working branch, never straight into main, and ask for a working branch name (offer to create it).
2. `git status --porcelain` not empty: warn that worktrees branch from the committed HEAD, so uncommitted work is not in them. Ask: commit first, or continue. Never stash or commit for the user.
3. Add `.claude/worktrees/` to `<common git dir>/info/exclude` if missing.
4. Create `run_dir` and `state.md` from the template below.
5. Environment, one line each in `state.md`:
   - OS: `uname -s` (`Darwin`, `Linux`, `MINGW*`/`MSYS*` = Windows Git Bash).
   - interpreter and test commands: infer from the repository (Makefile, pyproject, pytest.ini, package.json scripts, `CLAUDE.md`). Not clear: ask the user once, in one box.
   - `graphify-out/graph.json`: yes or no. `.claude/commands/document-update.md`: yes or no.
6. House rules: copy into `state.md` every rule from `CLAUDE.md` files and your loaded memory that agents must follow (commit and PR attribution lines, commit style, version rules, invariants, handoff duties). Agents do not see your memory.

## Phase 1. Decompose

1. Post two lines: the goal in your own words; the smallest change that meets it.
2. Spawn `eigengrau:decomposer` with the requirements verbatim, your two lines, `effort_dir`, `run_dir`, `ledger`.
3. `QUESTIONS`: Advisor call (d), ask what is not settled, answers to `<run_dir>/qa.md`, a fresh decomposer with `qa_log`.
4. `TICKETS`: Advisor call (c) on the Ticket set. Show the table and one line per blocking edge. AskUserQuestion: Approve (Recommended) or Revise ("Other" text goes to a fresh decomposer). Record its `decisions:` in the Ledger. Status `building`.
5. One Ticket only: still use a worktree. The user's checkout stays untouched until the merge.

## Phase 2. Launch

- Ready: no `Blocked by`, or every blocking Ticket is `MERGED`. A Ticket blocked by one that is `VERIFIED` but not merged may stack on that branch: base-ref = the parent's branch. Otherwise base-ref = `working`.
- Per ready Ticket: `git worktree add -b <branch> "<wt>" <base-ref>`, create `task_dir`.
- Three active leads at most; the rest wait in `state.md` under `## Queue`.
- Spawn all ready leads in one message, `run_in_background: true`, agent `eigengrau:lead`, with the kickoff below. Record each agent id in `state.md`.
- The first lead returns `no Agent tool`: set `mode: flat` and follow Flat mode.
- Checkpoint: `state.md`, `effort.md`, `log.md` ("Run <run> launched: T1, T2").

## Phase 3. Supervise

On each lead notification, read only its STATUS block:

| STATUS | Action |
|---|---|
| `QUESTIONS` | Advisor (d) on the batch; settled items answered from the Ledger; the rest go to the user; answers to `<task_dir>/qa.md`; SendMessage the lead `ANSWERS in qa.md round <k>` |
| `PLAN_READY` | AC and Test design gate |
| `ESCALATE` | Advisor (d); show the user the Ticket, the Unblocker's diagnosis, options and both recommendations; answer to `qa.md`; SendMessage the lead |
| `READY_FOR_MERGE` | record its `decisions:` in the Ledger; spawn a fresh `eigengrau:verifier` (background); `VERIFIED`: add to the handoff batch; `NOT_VERIFIED`: SendMessage the lead the failing lines |
| `CONFLICT` | show files and why; the user decides |
| `PAUSED` | record; nothing else |
| `FAILED` | retry by cause, two at most (a fresh lead, `mode: resume`), then ask the user: replan, drop or take over |

After each event: update `state.md`, launch newly ready Tickets, and post the status board only when a tracked field changed.

## AC and Test design gate

Per Ticket (four per box at most): the AC list, the Seams (one line each), the Test design table (id, AC, level, given/when/then, terse), done evidence, file boundary, plan path. AskUserQuestion: Approve (Recommended), Show full plan, or Revise ("Other"). Approve: SendMessage the lead `APPROVED` (M: continue yourself). Revise: `REVISE: <user text>`. Show full plan: print it, ask again.

## Handoff gate and local merge (batched)

1. For each `VERIFIED` Ticket show: one-line summary, branch, `git -C "<wt>" diff --stat <base-ref>...HEAD`, `git -C "<wt>" log --oneline <base-ref>..HEAD`, the test result line, AC-to-evidence lines and `## Manual checks` from `verify.md`, open MINOR and UNVERIFIED findings, and the `pr-body.md` path.
2. AskUserQuestion per batch: Merge all into `<working>` (Recommended), Merge some (name them), or Hold.
3. On approval, merge in dependency order (a parent before its children), in the main checkout on `working`:
   - `git -C "<top>" rev-parse --abbrev-ref HEAD` must equal `working`, and the tree must be clean. Otherwise stop and tell the user; never switch branches over the user's work.
   - `git -C "<top>" merge --no-ff <branch> -m "merge(T<n>): <title>"`.
   - A conflict: `git merge --abort`, show the files, and ask the user.
4. Set the Ticket `MERGED` in `state.md`, close its issue file (`Status: resolved`), then stack upkeep.
5. Checkpoint: `state.md`, `effort.md`, `log.md`.

Never push. Never merge into `main` or `master`.

## Stack upkeep (on `status`, on resume, after each merge)

For each Ticket stacked on a parent branch that is now merged into `working` (`git merge-base --is-ancestor <parent-branch> <working>`), and not merged itself: SendMessage its lead (or spawn a fresh `eigengrau:lead`) with `mode: restack`, `onto: <working>`. `READY_FOR_MERGE`: verifier, then the handoff gate again. `CONFLICT`: show files and why; the user decides.

## Phase 4. Post-merge upkeep (Orchestrator, after the last merge)

Ask first. Then, in `<top>` on `working`: follow `.claude/commands/document-update.md` if it exists, else run `graphify update .` if a graph exists, plus the House rules that apply at branch level (a version bump, a handoff note for a dependency, migration or environment change). Show `git diff --stat`, ask to commit, commit with House rules attribution. Never push.

## Phase 5. Close

Report in one block: what landed against the goal, each Ticket (branch, merged), what was dropped and why, Decisions still waiting. Offer worktree cleanup, listing exact paths; on yes, `git worktree remove "<wt>"` each (branches kept). `state.md` phase `closed`, Effort status `merged` (or `parked`), `index.md`, `log.md`.

## Pause and resume

- `pause`: SendMessage each active lead `PAUSE`. Each finishes its step, makes a `wip:` commit, writes `status.md`, returns `PAUSED`. Set `phase: paused`, Effort `next:` line, `log.md`.
- `resume [effort]`: read `effort.md`, `state.md`, each Ticket's `status.md`, `git -C "<wt>" log --oneline -5` and `status --short`. Spawn a fresh `eigengrau:lead` with `mode: resume` per unfinished Ticket. Re-ask only queued questions with no answer in `qa.md`. Record any `## Decisions` lines in `status.md` that are not yet in the Ledger.

## Flat mode

Background leads cannot nest agents on this install. Run the lead procedure (`${CLAUDE_PLUGIN_ROOT}/agents/lead.md`, L0 to L7) per Ticket yourself: spawn its agents in the background named `T<n>-<role>`, keep one writer per worktree, keep every rule there. You still never edit code or tests.

## Templates

### state.md

```markdown
# Run <run> · effort <slug>
phase: setup | decompose | running | paused | closed
mode: nested | flat
working: <branch>
top: <abs path>

## Goal
<two lines: goal restated; smallest change>

## Environment
os: <Darwin | Linux | WSL | Windows-GitBash>
interpreter: <abs path>
tests: <command(s)>
graphify: yes | no
document-update: yes | no

## House rules
- <rule copied from CLAUDE.md or memory>

## Tickets
| T | title | issue | branch | base | wt | lead id | status |
|---|---|---|---|---|---|---|---|

## Queue

## Question queue
```

Ticket status: queued, plan, tests, code, review, READY_FOR_MERGE, VERIFIED, MERGED, paused, failed, dropped.

### Lead kickoff

```
You are eigengrau:lead for T<n> "<title>" in run <run>, effort <slug>.
mode: new | resume | restack
worktree: <wt abs path>
branch: <branch>
base_ref: <working or parent branch>
onto: <working>                      (restack only)
task_dir: <task_dir abs path>
state: <run_dir>/state.md            (read Environment and House rules)
ticket: <effort>/issues/<NN>-<slug>.md
qa_log: <task_dir>/qa.md
standards: <wiki>/coding-standards.md
ledger: <wiki>/decisions.md
Return only your STATUS block (first line STATUS: <TOKEN>, 15 lines at most).
```

### Status board

```
| T | title | status | waiting on |
|---|---|---|---|
```
