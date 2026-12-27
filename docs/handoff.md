# Eigengrau handoff

Start here. This is the one document to take into the new `eigengrau` repository. It says what the plugin is, what was decided and why, what to build first, and what is still open. Full detail is in [design.md](design.md), the build steps are in [plan.md](plan.md), and the terms are in [GLOSSARY.md](../GLOSSARY.md).

The name: eigengrau is the dark grey you see with your eyes closed. Close your eyes and let the agents work.

## What it is

A Claude Code plugin with three jobs:

1. **One memory per repository.** A gitignored Wiki at the root of the main checkout, shared by every worktree. It holds memory, every Decision, design, Efforts and their progress. It never holds prose that explains how the code works.
2. **One process.** `/eigengrau <request>` proposes a Tier (S, M or L) and runs the fixed chain of steps for it. The main session is the Orchestrator: the only role that talks to the user and the only writer of the Ledger.
3. **Agents that need the user rarely.** A blind tester, a coder, a verifier and a reviewer do the build. An Advisor answers what the Ledger already settles. An Unblocker gets the coder unstuck without hacks, and escalates anything structural to the user.

## Decisions that shape everything

| Topic | Decision | Why |
|---|---|---|
| wiki/scope | The Wiki holds what Claude must remember. Git keeps `CLAUDE.md`, `GLOSSARY.md`, ADRs, files code and tests read, and team docs | One private source of truth, without breaking the code, the tests or the team |
| wiki/content | No code-describing docs: design, invariants, decisions, plans, progress only | Code is its own description; prose about it goes stale |
| wiki/location | `<main checkout>/.wiki/`, found through `git rev-parse --git-common-dir`, ignored through `.git/info/exclude` | Per-checkout folders gave each worktree an empty Wiki |
| memory/auto | The harness's auto-memory writes into `.wiki/memory/` (`autoMemoryDirectory`) | No second memory system to keep in sync |
| ledger/shape | One `decisions.md`; one live entry per Topic; a conflict updates in place and appends a History line | Every decision in one place, with its history visible |
| ledger/adr | Hard-to-reverse, surprising trade-offs also become tracked ADRs; ADRs are superseded, never edited | The team keeps the decisions it needs |
| write/when | The Orchestrator writes at fixed Checkpoints; a block-once Stop hook is the Safety net for plain sessions | In-flow writes are accurate; the hook catches the rest without loops |
| write/trigger | The Safety net fires on a repo change, a planning skill, or 3 user turns without a Wiki write | Grilling and discussion change no files but still need recording |
| start/awareness | A fixed header at the top of `MEMORY.md`; no SessionStart hook | `MEMORY.md` loads every session already |
| process/tiers | S: coder, verifier, reviewer. M: grill, spec, plan, test, code, verify, review. L: grill, optional wayfinder, decomposer, then a Run of per-Ticket leads in worktrees | One stable chain per size |
| process/retired | `/dev-pipeline`, sonny-boy, `implement-spec`, `to-tickets` in the chain, the five user-level agents; ashura is absorbed | Five overlapping tools caused the instability |
| agents/testing | The tester is blind: it writes all tests from the requirements and the declared Seam, never seeing the code | Never test your own code |
| agents/review | The reviewer checks coding standards plus correctness; the verifier checks the spec | The blind tester cannot see the code, so a code-reading bug hunter stays |
| agents/unblocker | Advice only; hacks are rejected; anything structural becomes an Escalation for the user | The coder runs on Sonnet; the Unblocker on Opus gives fresh eyes and neutral rulings on disputed tests |
| agents/advisor | Reviews each proposed Decision against the Ledger; owns `.wiki/advisor/` (two pages of 60 lines at most); loads only those pages plus Ledger matches by Topic | Second opinion without a big context |
| settings | `wiki-init` writes `autoMemoryDirectory` and `enabledPlugins` per checkout, and `autoCompactWindow: 400000` at user scope with consent | Plugins cannot ship settings |

## Build order

Follow [plan.md](plan.md): scaffold, templates, `wiki-init`, the `wiki` skill, hooks with tests, agents, the Orchestrator, then dogfood. Hooks and `wiki-init` come before the agents, because every later step writes to the Wiki.

## What to carry over from ashura

Port the Run engine and the nine agents from `rit1217/ashura-skills`. Keep:

- worktree per Ticket under `.claude/worktrees/`;
- one writing agent at a time in a worktree;
- the handoff gate;
- local auto-merge of verified Tickets into the working branch;
- never pushing, never merging to main.

Change the Run paths, the `decisions.tsv` writes and the agent roster as plan step 6 lists.

## Open items

- **Server handoff** after a push to main has no replacement yet. The Wiki is not the channel.
- **Docs that leave git** (for example `docs/claude/` in RAG) are no longer visible to the server's Claude or to teammates.
- **Advisor model:** opus first, fable if it agrees too easily.
- **Hook runtime:** settled 2026-12-27: Node, standard library only (`python3` is missing on Windows).

## First adopter

The RAG repository migrates after the plugin works. Its plan is in `D:\GitHub Project\RAG\.claude\eigengrau-migration.md` and is specific to that repository; it does not belong in the plugin repository.
