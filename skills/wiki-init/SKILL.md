---
name: wiki-init
description: Set up the Eigengrau Wiki for the current git repository - creates the private .wiki/ tree at the main checkout, ignores it in every worktree, points auto-memory at it, writes the MEMORY.md header and the tracker docs. Run once per checkout (main and each worktree). Use for /eigengrau:wiki-init, or when a repository has no .wiki/ and the user wants Eigengrau there.
argument-hint: "[--plugin-key name@marketplace]"
disable-model-invocation: true
---

# Eigengrau wiki-init

Set up one repository for Eigengrau. The script does every file change; you only ask for consent and report.

## 1. Run the script

```bash
node "${CLAUDE_SKILL_DIR}/init.mjs" $ARGUMENTS
```

It works in the current checkout and is safe to run again: a second run reports `"changes": []`.

It does, in order:

1. Finds the main checkout from `git rev-parse --git-common-dir`. Outside git it stops with an error: tell the user and stop.
2. Creates any missing part of `<main>/.wiki/` from the plugin's templates, and adds `/.wiki/` to `<common git dir>/info/exclude`. Existing files are never overwritten.
3. Merges `autoMemoryDirectory` (`<main>/.wiki/memory`) and `enabledPlugins` (`eigengrau@eigengrau: true`) into this checkout's `.claude/settings.local.json`, keeping every other key. If that file is not git-ignored, it is added to `info/exclude`.
4. Puts the Eigengrau header at the top of `.wiki/memory/MEMORY.md` and keeps existing index lines below it.

If the plugin was installed from a marketplace with another name, pass `--plugin-key eigengrau@<marketplace>`. Check `/plugin` when unsure.

## 2. Ask for the two writes outside the checkout

Read the JSON report. Ask only what `pending` marks `ask`, in one AskUserQuestion box:

- **autoCompactWindow** (`userAutoCompactWindow`): "Write `autoCompactWindow: 400000` to your user `~/.claude/settings.json`? It lets long Orchestrator sessions run longer before compacting. It applies to every project." Options: Write it (Recommended) / Skip.
- **Agent skills block** (`claudeMdAgentSkills`): "Add a three-line `## Agent skills` block to the root `CLAUDE.md`, so planning skills use the Wiki as their tracker? It is a tracked change." Options: Add it (Recommended) / Skip. When the report says `no root CLAUDE.md`, say that the file will be created.

Then run the script once more with the flags for what the user approved: `--user-compact`, `--claude-md`. Never pass a flag the user did not approve.

## 3. Report

In three lines at most: the Wiki path, what changed (from `changes`), and what to do next:

- a new session (or `/memory`) shows the header;
- run this skill again in every other worktree of the repository;
- `/eigengrau <request>` starts planned work.

If `existingMaterial` lists folders (old ashura, pipeline, sonny-boy or planning output), name them and say that moving them is a separate migration job. Never move them here.
