# Eigengrau build plan

Builds the plugin described in [design.md](design.md). Each step ends with a check that proves it. Do the steps in order; each one assumes the ones before it.

Sources to port from:

- ashura 0.1.0: `~/.claude/plugins/marketplaces/ashura-skills/` (the user's repository `rit1217/ashura-skills`). The skill, `references/templates.md`, `principles.md` and nine agents.
- mattpocock-skills 1.3.1: `~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/engineering/setup-matt-pocock-skills/issue-tracker-local.md` and `domain.md`, as templates for `.wiki/agents/`.

## Step 1. Scaffold the plugin

- `plugin.json` (name `eigengrau`, version `0.1.0`), and a `marketplace.json` that lists the plugin with `source: "./"`, so the repository is its own marketplace.
- Empty `skills/`, `agents/`, `hooks/`, `templates/`, `tests/`.

Check: add the folder as a local marketplace, install the plugin, and see it listed in `/plugin` with no load errors.

## Step 2. Templates

Write the files `wiki-init` copies: `README.md` (the Wiki schema, including the no-code-docs rule), `index.md`, `decisions.md` (header and the entry format of design section 6), `log.md`, `effort.md`, `coding-standards.md` (a starter the user edits), the `MEMORY.md` header (design 7.2, at most 15 lines), and `agents/issue-tracker.md` and `agents/domain.md`, which point the mattpocock skills at `.wiki/efforts/<slug>/`.

Check: each template reads correctly with its placeholders filled for a sample repository.

## Step 3. `wiki-init` skill

It runs in the current checkout:

1. Resolve the main checkout from `git rev-parse --git-common-dir`.
2. If `<main>/.wiki/` is missing, create the tree from the templates and add `.wiki/` to `<common git dir>/info/exclude`.
3. Write or merge `.claude/settings.local.json` in the current checkout: `autoMemoryDirectory` and `enabledPlugins`. Merge into the existing JSON and never drop keys.
4. Put the header at the top of `.wiki/memory/MEMORY.md`, and keep any existing index lines below it.
5. Ask before writing `autoCompactWindow: 400000` to the user's `~/.claude/settings.json`.
6. Ask before adding the `## Agent skills` block to the root `CLAUDE.md`.
7. Never move existing material. Migration is a separate, project-specific job.

Check: in a throwaway repository with one extra worktree, run it in both. Both resolve the same `.wiki/`. `git status` stays clean in both. A new session in the worktree shows the header through `/memory`. Running it twice changes nothing.

## Step 4. `wiki` skill

The write conventions any session loads before writing to the Wiki: the Ledger rules (design 6), `log.md` entry format, `effort.md` status values, where each kind of page goes, the no-code-docs rule with examples of refused pages, and "link, never copy".

Check: a plain session asked to "record that we chose X for topic Y, replacing Z" produces a correct in-place update with a History line.

## Step 5. Hooks

- `hooks/stop.mjs` (Node) as in design 7.3. It keeps state per session in `${CLAUDE_PLUGIN_DATA}/sessions/<session_id>.json` and reads only the part of the transcript after its marker.
- `hooks/precompact.mjs` as in design 7.4.
- `hooks/hooks.json` wiring both, with `${CLAUDE_PLUGIN_ROOT}` quoted.
- Both exit 0 at once when no Wiki is found.

Check, with `tests/` running against recorded transcript fixtures:

- read-only turns do not block;
- a code edit without a Wiki write blocks once, and the follow-up stop with `stop_hook_active` passes;
- an edit plus a Wiki write passes;
- a `grilling` Skill call blocks;
- three discussion turns block;
- a repository without a Wiki passes;
- the PreCompact output stays under 10,000 characters.

## Step 6. Agents

Port from ashura and sharpen as in design 9:

| New | From | Change |
|---|---|---|
| lead | lead | also restacks (from integrator); Run paths under `.wiki/efforts/<effort>/runs/` |
| decomposer | decomposer | writes local-markdown Tickets in `issues/` too |
| planner | planner | no user grilling; must declare Seams; questions go up |
| tester | tester (red mode) | blind: the allowed and forbidden inputs of design 9.1; returns `NEED_SEAM` |
| coder | coder | never edits tests; BLOCKED report format unchanged |
| verifier | verifier plus tester (verify mode) | no test writing; AC-to-evidence map |
| reviewer | reviewer | coding standards plus correctness; each finding cites a standard or a failure scenario |
| unblocker | advisor | banned-fix list; `ESCALATE` conditions |
| advisor | new | design 9.3: inputs, return shape, 60-line caps |

Check: each agent file names its inputs, outputs, the files it may write and its never-list, and no two agents claim the same job.

## Step 7. Orchestrator skill (`/eigengrau`)

- Tier proposal and confirmation, and finding or creating the Effort.
- The S, M and L chains of design 8.2, with the Checkpoint writes of design 7.1.
- Advisor calls (a) to (d), batched, showing both recommendations when they differ.
- The Run engine, ported from ashura's phases (setup, decompose, launch, supervise, handoff gate, integrate, close, pause and resume), with paths moved into the Effort and `decisions.tsv` replaced by Ledger writes.
- Escalations and Unblocker results surfaced to the user.

Check: dry runs in the throwaway repository:

- S: a one-line fix reaches review, and `log.md` gets an entry;
- M: a small feature produces `grill.md`, Ledger entries, `spec.md`, tests written before code, and a verify report;
- L: two Tickets with one blocking edge run in two worktrees, restack, and merge into the working branch.

## Step 8. Dogfood and freeze ashura

Use Eigengrau for one real M-tier change in the RAG repository after its migration. When it works, archive the ashura repository with a pointer to Eigengrau.

Check: the change ships without the user touching the Wiki by hand.
