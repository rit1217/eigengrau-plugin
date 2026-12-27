---
name: wiki
description: Write conventions for the Eigengrau Wiki (.wiki/ at the main checkout). Load before writing anything under .wiki/ - a Decision to the Ledger (decisions.md), a log.md entry, an Effort status, a design page or a memory. Use when recording, replacing or withdrawing a Decision, when the Safety net asks to record work, or when the user says "record", "remember this decision", "log this" in a repository with a Wiki.
---

# Eigengrau Wiki: write conventions

The Wiki is `<main checkout>/.wiki/`. Find it from any worktree:

```bash
echo "$(cd "$(git rev-parse --git-common-dir)/.." && pwd)/.wiki"
```

Its `README.md` lists what lives where. Read `index.md` first to find pages.

## What may be written

The Wiki holds what Claude must remember: structural design, invariants, Decisions and their reasons, plans, progress. It never holds descriptions of how the code works.

Refuse these pages, and say why:

- "How the auth module works", an API walkthrough, a directory tour, a function-by-function summary. The code is its own description.
- A copy of a tracked file, an ADR or a memory. Link it instead.
- `CLAUDE.md`, `GLOSSARY.md`, ADRs, files that code or tests read, team docs. These stay tracked in git.

Allowed, for comparison: "the ingest service never writes to the read model (invariant; D-0017)", "we split billing out because of X", a plan, a spec, a Ticket, a grilling round.

**Link, never copy.** Cite `D-0042`, `docs/adr/0007-x.md`, `efforts/<slug>/spec.md` or a memory file.

## Where each kind of page goes

| Kind | Path |
|---|---|
| Decision | `decisions.md` (the Ledger), rules below |
| Something recorded this turn | `log.md`, one entry |
| Structural design, invariant | `design/<topic>.md`, and its line in `index.md` |
| Effort state | `efforts/<slug>/effort.md` frontmatter |
| Grilling round | `efforts/<slug>/grill.md` |
| Spec (M), map and Tickets (L) | `efforts/<slug>/spec.md`, `map.md`, `issues/NN-<slug>.md` |
| Research notes | `efforts/<slug>/research/` |
| Run files | `efforts/<slug>/runs/<run>/` (written by the Orchestrator and leads) |
| Preference, feedback, reference | `memory/` through the harness's auto-memory; keep the header in `MEMORY.md` |
| Advisor patterns and risks | `advisor/` (Advisor only) |
| Migrated material | `raw/`, never edited |

## The Ledger (`decisions.md`)

Entry format:

```
## D-0042 · memory/location · 2026-12-26
**Decision:** The Wiki lives at <main checkout>/.wiki/, shared by every worktree.
**Why:** Per-checkout folders gave each worktree an empty Wiki.
**Source:** grill, effort eigengrau-design · **ADR:** none
**History:**
- Updated 2026-12-26 (grill, effort eigengrau-design): was "per-checkout .claude/wiki/". Why: worktrees got empty Wikis.
```

Steps for every Decision:

1. Pick the Topic: a short lowercase key with one slash at most (`auth/session-store`). Reuse an existing Topic when the question is the same.
2. Search: `grep -n "· <topic> ·" decisions.md`. Also grep a keyword, in case the same question sits under another Topic.
3. **No live entry:** append a new section at the end. The id is the "Next id" in the file's header line; then increase that header number by one. Leave `**History:**` with no lines.
4. **A live entry exists with the same answer:** change nothing.
5. **A live entry exists with another answer (a conflict):** edit that entry in place. Replace the **Decision** and **Why** lines and the date in the heading. Update **Source** and **ADR**. Append one History line: `- Updated <date> (<source>): was "<old Decision text>". Why: <reason>.` Never delete or rewrite History lines.
6. **Withdraw:** keep the id. Set `**Decision:** Withdrawn`, keep **Why** as the reason for withdrawing, and append a History line with the old answer.
7. Ids are never reused and entries are never deleted.
8. **ADR test:** if the Decision is hard to reverse, would surprise a future reader, and came from a real trade-off, also write an ADR in the tracked `docs/adr/` (next number, the repository's ADR format) and put its id on the **ADR** field. ADRs are never edited: a reversal writes a new ADR and adds `Superseded by ADR-NNNN` to the old one's status line.

In an Eigengrau run only the Orchestrator writes the Ledger. Build agents return their decisions to it.

## `log.md`

Newest first, below the `---` line. One entry per turn or session that recorded something:

```
## 2026-12-27 · <effort slug or "none"> · <what happened, one line>
- <what was written, with links: D-0042, efforts/<slug>/spec.md>
```

Never edit an old entry.

## `effort.md`

```
---
effort: <slug>
tier: S | M | L
status: grilling | specifying | building | verifying | merged | parked
next: <one line>
---
```

Change `status` and `next` when they change, add a dated line under `## Progress`, and keep the Effort's line in `index.md` matching (`- [<slug>](efforts/<slug>/effort.md): <Tier> · <status> · <goal>`).

## When the Safety net asks

The Stop hook asks once when work happened and nothing was recorded. Then:

1. Decide what is worth keeping: a Decision, an Effort status change, a design fact. Ordinary reading and small talk are not.
2. Write it by the rules above, plus one `log.md` entry.
3. If nothing is worth keeping, say "Nothing to record" in one line and stop. Do not write an empty log entry.
