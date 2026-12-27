# Wiki of {{REPO_NAME}}

This folder is the Wiki: everything Claude must remember about this repository. It is private to this machine, ignored by git through `.git/info/exclude`, and shared by every worktree of the repository. It was set up by the Eigengrau plugin on {{DATE}}.

Load the `eigengrau:wiki` skill before writing anything here.

## What lives where

| Path | Holds |
|---|---|
| `index.md` | One line per Effort and per standing page. Start reading here. |
| `decisions.md` | The Ledger: every Decision, one live entry per Topic. |
| `log.md` | Append-only, newest first: one dated entry per session or turn that recorded something. |
| `coding-standards.md` | The standards the reviewer checks every diff against. |
| `design/` | Structural design: boundaries, invariants, why the system is shaped this way. |
| `memory/` | The harness's auto-memory: `MEMORY.md` plus topic files. |
| `advisor/` | The Advisor's own pages: `principles.md` and `watch.md`, 60 lines each at most. |
| `agents/` | Tracker and domain docs that planning skills read: `issue-tracker.md`, `domain.md`. |
| `efforts/<slug>/` | One Effort: `effort.md`, `grill.md`, `spec.md`, `map.md`, `issues/`, `research/`, `runs/`. |
| `raw/` | Immutable archive of migrated material. Never edited. |

## Rules

1. **No code descriptions.** This Wiki holds design, invariants, Decisions and their reasons, plans and progress. It never holds API walkthroughs, directory tours or "how module X works". The code is its own description.
2. **Link, never copy.** Cite a tracked file, a Ledger id (`D-0042`) or a memory file. Do not restate it.
3. **One live Decision per Topic.** Search the Ledger by Topic before writing: `grep -n "· <topic> ·" decisions.md`. A conflict updates the entry in place and appends a History line. History is never deleted. Ids are never reused.
4. **Tracked files stay tracked.** `CLAUDE.md`, `GLOSSARY.md`, `docs/adr/`, files that code and tests read, and team docs stay in git. The Wiki never replaces them.
5. **Record in the flow.** Write at each Checkpoint, not at the end of the day.
