# Eigengrau design

Status: settled 2026-12-26, in a grilling session in the RAG repository (effort `eigengrau-design`).
Terms in **bold** are defined in [GLOSSARY.md](../GLOSSARY.md).

## 1. Problem

Before Eigengrau, one repository's memory was spread over about a dozen places, all with different lifetimes and owners:

- built-in auto-memory in `~/.claude/projects/<slug>/memory/`, plus stale copies under old checkout paths;
- per-run folders from three build tools (`.claude/ashura/`, `.claude/pipeline/`, `.claude/sonny-boy/`), each with its own `decisions.tsv`;
- tracked planning output in `docs/plans/` and `docs/wayfinder/`, and an older untracked `.scratch/`;
- handoff notes in `.claude/handoff/`;
- reference docs for Claude in `docs/claude/` and `CODING_STANDARDS.md`.

Nothing tied these together. Decisions made in a grilling session did not reach the build agents, and conflicting decisions sat in different files. The process was unstable too: five overlapping tools (`/dev-pipeline`, sonny-boy, ashura, `implement-spec`, `lean-build`), with no rule for which to start with.

## 2. Goals and non-goals

Goals:

1. One private place, the **Wiki**, for everything Claude must remember about a repository.
2. One **Ledger** holding every **Decision**, with one live entry per **Topic** and a visible history when one changes.
3. One entry point and one fixed chain of steps per **Tier**.
4. Agents that work for long stretches without the user, and stop only for real decisions.
5. Plain Claude sessions, not only Eigengrau runs, read and write the same Wiki.

Non-goals:

- Handing work to a deployment server. This is parked (section 12).
- Sharing the Wiki with teammates. It is private to one machine.
- Documenting how the code works. The code is its own description.

## 3. Principles

- **Tracked versus Wiki.** Git tracks what the code, the tests, the team or the server need. The Wiki holds what Claude needs to remember. In the RAG repository that leaves only `CLAUDE.md` files, `GLOSSARY.md` and `docs/adr/` as Claude-facing tracked files, plus the files code and tests read and the human team docs.
- **No code descriptions.** The Wiki holds structural design, invariants, Decisions and their reasons, plans and progress. It never holds API walkthroughs, directory tours or "how module X works".
- **Link, never copy.** A Wiki page cites a tracked file, a Ledger id or a memory file. It does not restate it.
- **Write in the flow.** The Orchestrator writes at each **Checkpoint**. The **Safety net** only catches what a plain session forgot.
- **Never test your own code.** The **Blind tester** writes tests from the requirements, before the code exists, without seeing it.
- **Light context for judgment.** The **Advisor** reads a small, fixed slice of the Wiki and looks up the rest by Topic.

## 4. Where the Wiki lives

- Path: `<main checkout>/.wiki/`, found from any worktree with `git rev-parse --git-common-dir` (the Wiki sits in the parent of the common git directory).
- Ignored through `.git/info/exclude`, which lives in the common git directory, so it applies to every worktree without a tracked change. A repository may also add `.wiki/` to `.gitignore`.
- One copy per repository on one machine. Worktrees, subagents and plain sessions all reach the same folder.

## 5. Wiki layout

```
.wiki/
  README.md          schema: what lives where, write rules, the no-code-docs rule
  index.md           one line per Effort and per standing page
  decisions.md       the Ledger
  log.md             append-only, newest first: one dated entry per session or turn that recorded something
  coding-standards.md
  design/            structural design pages: boundaries, invariants, why the system is shaped this way
  memory/            the harness's auto-memory directory: MEMORY.md plus topic files
  advisor/           the Advisor's own pages (section 9.3)
  agents/            tracker and domain docs the mattpocock skills read (issue-tracker.md, domain.md)
  efforts/<slug>/
    effort.md        goal, Tier, status, next step, links
    grill.md         grilling rounds: questions, recommendations, answers
    spec.md          M tier
    map.md, issues/  L tier: wayfinder map and Tickets (local-markdown tracker)
    research/
    runs/<run>/      one Run: state.md, subtasks.md, T<n>/plan.md, verify.md, review-<n>.md, pr-body.md
  raw/               immutable archive of migrated material, never edited
```

Pages under `memory/` follow the harness's auto-memory format. Everything else is plain markdown with no required frontmatter except `effort.md`:

```
---
effort: <slug>
tier: S | M | L
status: grilling | specifying | building | verifying | merged | parked
next: <one line>
---
```

## 6. The Ledger

One file, `.wiki/decisions.md`. Each Decision is one section:

```
## D-0042 · memory/location · 2026-12-26
**Decision:** The Wiki lives at <main checkout>/.wiki/, shared by every worktree.
**Why:** Per-checkout folders gave each worktree an empty Wiki.
**Source:** grill, effort eigengrau-design · **ADR:** none
**History:**
- Updated 2026-12-26 (grill, effort eigengrau-design): was "per-checkout .claude/wiki/". Why: worktrees got empty Wikis.
```

Rules:

1. Only the Orchestrator writes the Ledger in an Eigengrau run. A plain session writes it through the `wiki` skill, which enforces the same rules.
2. Before writing, search the Ledger by Topic: `grep -n "· <topic> ·" decisions.md`.
3. One live entry per Topic. On a conflict, replace the **Decision** and **Why** lines in place and append a **History line**. Never delete history.
4. Ids are never reused. A Decision that is withdrawn keeps its id and gets `**Decision:** Withdrawn` plus a History line.
5. A Decision that is hard to reverse, would surprise a future reader, and came from a real trade-off is also written as an ADR in the repository's tracked `docs/adr/`. ADRs are not edited: a reversal writes a new ADR and marks the old one `Superseded by ADR-NNNN`. The Ledger entry links the current ADR.
6. Build-agent decisions (formerly each Run's `decisions.tsv`) go to the Ledger with the Run as their source.

## 7. When the Wiki is written

### 7.1 Checkpoints (Eigengrau runs)

The Orchestrator writes at each of these, before it moves on:

| Checkpoint | Writes |
|---|---|
| A grilling round answered | `grill.md` (the round), Ledger (each settled answer) |
| A design question settled outside grilling | Ledger, and a `design/` page when it changes structure |
| Spec, map, Ticket set or plan written | the artifact in its Effort, `effort.md` status |
| A Run phase ends (launch, verified, merged) | `runs/<run>/state.md`, `effort.md`, `log.md` |
| Effort merged or parked | `effort.md`, `index.md`, `log.md` |

### 7.2 Session start: the MEMORY.md header

No SessionStart hook. The harness already loads `memory/MEMORY.md` every session. `wiki-init` puts a short fixed header at its top, which tells Claude:

- where the Wiki is, and that it holds design, decisions and progress, never code descriptions;
- to read pages on demand, starting from `index.md`, and to search the Ledger by Topic before proposing a Decision;
- to load the `eigengrau:wiki` skill before writing anything to the Wiki;
- to keep this header when editing the index.

### 7.3 The Safety net (Stop hook)

The hook runs at every end of turn in every session where the plugin is enabled:

1. If `stop_hook_active` is true, exit 0. This is the stop that follows our own block, so Claude is never blocked twice in a row.
2. Find the Wiki from `cwd`. If there is none, exit 0.
3. Read the transcript (`transcript_path`) from the marker saved for this `session_id` in `${CLAUDE_PLUGIN_DATA}`.
4. If a tool call since the marker wrote under `.wiki/`, move the marker and exit 0.
5. Block once when, since the marker, any of these happened:
   - the repository changed: a write or edit outside `.wiki/`, or a `git commit`;
   - a planning skill ran: `grilling`, `grill-with-docs`, `to-spec`, `wayfinder`, `domain-modeling`;
   - 3 or more user turns passed.
6. Block reason: "Record this work in the Wiki: log.md, effort.md status, and the Ledger if anything was decided. Load eigengrau:wiki first. If nothing is worth recording, say so and stop." Move the marker.

Subagents do not fire Stop, so build agents never trigger it.

### 7.4 PreCompact

A PreCompact hook cannot make Claude act before compaction. It prints instructions for the compaction summary only: keep every unrecorded Decision (Topic, answer, why), the active Effort and its status, and the Wiki paths written this session.

## 8. Process

### 8.1 One entry point

`/eigengrau <request>` starts the Orchestrator. It proposes a Tier with a one-line reason. The user confirms or changes it with one answer. It then finds or creates the Effort.

### 8.2 Tiers

| Tier | When | Chain |
|---|---|---|
| S | a fix or small change, within one session | coder, verifier, reviewer |
| M | one feature, one session, one branch | grill-with-docs, to-spec, planner, Blind tester, coder, verifier, reviewer |
| L | more than one session, or many Tickets | grill-with-docs, wayfinder (only when the route is unclear), decomposer, then a Run: per Ticket a lead in its own worktree drives planner, Blind tester, coder, verifier, reviewer |

The Advisor joins every grilling round, every supersede and every spec or Ticket-set audit (section 9.3).

### 8.3 Retired

`/dev-pipeline`, sonny-boy, `implement-spec` and the five user-level agents in `~/.claude/agents/` (planner, coder, tester, reviewer, advisor). `to-tickets` leaves the chain: the decomposer writes Tickets. The separate ashura plugin is absorbed into Eigengrau and frozen.

### 8.4 Interop with the mattpocock skills

Those skills learn their tracker from the repository's instructions. `wiki-init` writes `.wiki/agents/issue-tracker.md` (the local-markdown tracker, pointing at `.wiki/efforts/<slug>/`) and `.wiki/agents/domain.md`. It also adds a three-line `## Agent skills` block to the root `CLAUDE.md` that points there. A teammate without a Wiki falls back to the skills' default tracker.

## 9. Agents

### 9.1 Roster

| Agent | Model | Reads | Writes | Never |
|---|---|---|---|---|
| Orchestrator (a skill in the main session) | session model | everything | Ledger, Efforts, log, index | edits code |
| lead | opus | its Ticket, its worktree | Run files for its Ticket | edits code or tests, pushes, merges to main |
| decomposer | opus | spec or map, code (graphify first) | `issues/`, `subtasks.md` | edits code |
| planner | opus | Ticket, code | `T<n>/plan.md` with Seams declared | asks the user directly |
| Blind tester | sonnet | Ticket and its AC, plan's Seams, existing tests and fixtures, coding standards | test files only | reads the implementation, the diff or the coder's notes |
| coder | sonnet | plan, tests | code | edits tests |
| verifier | sonnet | plan, diff, test output | `verify.md`, `pr-body.md` | writes tests |
| reviewer | opus | plan, diff, coding standards | `review-<n>.md` | edits anything |
| Unblocker | opus | plan, diff, code, the BLOCKED report | its advice | edits anything |
| Advisor | opus (try fable if it agrees too easily) | `advisor/`, Ledger by Topic, the proposal | `advisor/` only | decides, talks to the user |

Every agent starts fresh and returns a status block to its caller. Its continuity is in the Wiki, never in a resumed conversation.

### 9.2 Roles in detail

- **lead** owns one worktree and branch per Ticket, runs one writing agent at a time, and restacks its branch after a parent Ticket merges (formerly the integrator's job).
- **planner** no longer grills the user. Its questions go up to the Orchestrator, which asks the Advisor first. Only questions the Ledger does not settle reach the user.
- **Blind tester** writes all tests up front, the acceptance-criteria tests and the edge cases from the requirements. When the plan declares no Seam, it returns `NEED_SEAM` instead of guessing.
- **verifier** reruns the done evidence and the full test command, maps each acceptance criterion to evidence, checks that the diff stays inside the file boundary and that tests came first, and writes `pr-body.md`. It never writes tests.
- **reviewer** checks the diff against `coding-standards.md` and hunts correctness bugs the tests miss. Every finding cites a standard or gives a concrete failure scenario. Spec conformance belongs to the verifier.
- **Unblocker** is spawned only when the coder returns `BLOCKED` or a test-bug versus code-bug call is disputed. It returns advice, `REJECTED: hack`, or `ESCALATE`:
  - Banned fixes: hardcoding expected values, special-casing a test input, skipping or weakening an assertion, swallowing errors, mocking the unit under test.
  - `ESCALATE` when the fix touches files outside the Ticket's boundary, changes a Seam, contradicts the Ledger, needs a new dependency, migration or env change, or means replanning. The Orchestrator brings it to the user with the diagnosis and options, after the Advisor checks it.
- After the user merges, the Orchestrator runs the post-merge upkeep itself (docs, graph refresh, house rules), formerly the integrator's other job.

### 9.3 The Advisor

Called by the Orchestrator, batched:

- (a) once per grilling round, before the round reaches the user;
- (b) when a Ledger write would supersede a live Decision;
- (c) before a spec or Ticket set is final, as an audit against the Ledger;
- (d) on planner questions and Unblocker escalations, to answer what the Ledger already settles.

It returns, per item: **Prior** (live Decisions on the Topic, and whether the proposal conflicts), **Verdict** (agree, or its own recommendation with the reason), **Risk** (what past reversals suggest). The Orchestrator shows the user both recommendations whenever they differ.

Its folder `.wiki/advisor/` holds only what exists nowhere else:

- `principles.md`: the user's decision patterns, each line citing Ledger or memory ids instead of restating them, e.g. "one source of truth over sync (D-0004, D-0012)";
- `watch.md`: open risks, each linked to its Decision.

Each file is capped at 60 lines, and the Advisor prunes as it writes. Per call it loads those two files, the proposal, and the Ledger entries that `grep` finds by Topic, with their History lines. It opens an Effort page only when a Ledger entry links to it. It never loads the whole Wiki, memory or efforts.

## 10. Settings

A plugin cannot ship settings, so `wiki-init` writes them, asking first for anything outside the checkout:

| Setting | Where | Value |
|---|---|---|
| `autoMemoryDirectory` | `.claude/settings.local.json` in each checkout | absolute path to `<main checkout>/.wiki/memory` |
| `enabledPlugins` | same file | Eigengrau on |
| `autoCompactWindow` | user `~/.claude/settings.json`, with consent | `400000` (check with `/status`) |

Every hook first looks for a Wiki and exits 0 when none exists, so enabling the plugin in the wrong place does no harm.

## 11. Plugin components

```
eigengrau/
  .claude-plugin/plugin.json
  .claude-plugin/marketplace.json
  skills/
    eigengrau/SKILL.md        the Orchestrator: Tier routing, Checkpoints, Advisor calls, the Run engine
    wiki/SKILL.md             write conventions for any session: Ledger rules, log, Effort status, no code docs
    wiki-init/SKILL.md        set up a repository: Wiki tree, MEMORY.md header, settings, tracker docs
  agents/                     lead, decomposer, planner, tester, coder, verifier, reviewer, unblocker, advisor
  hooks/hooks.json            Stop and PreCompact
  hooks/stop.mjs, precompact.mjs
  lib/wiki.mjs                find the main checkout and its Wiki (shared by hooks and wiki-init)
  templates/                  README.md, index.md, decisions.md, effort.md, coding-standards.md, MEMORY header, agents/*.md
  tests/                      hook tests against recorded transcripts
```

## 12. Open items

- **Server handoff.** Until a replacement exists, the repository keeps its current rule for dependency, migration or env changes (a gitignored handoff note per change). The Wiki is not the channel.
- **Moved docs.** Reference docs that leave git (`docs/claude/`) are no longer visible to the server's Claude or to teammates. Revisit with the server handoff.
- **Advisor model.** Start on opus. Switch to fable if its verdicts rarely differ from the Orchestrator's.
- **Hook runtime.** Settled 2026-12-27: Node, standard library only. `python3` was missing on Windows while `node` is on every machine that runs Claude Code.
