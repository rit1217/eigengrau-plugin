# Domain Docs

How the engineering skills should consume this repository's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, or
- **`GLOSSARY-MAP.md`** at the repo root if it exists: it points at one `GLOSSARY.md` per context. Read each one relevant to the topic.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in.
- **The Ledger** at `{{WIKI_PATH}}/decisions.md`: search it by Topic (`grep -n "· <topic> ·"`) for live Decisions in the area. It holds every Decision, including those too small for an ADR.
- **Design pages** in `{{WIKI_PATH}}/design/` that cover the area.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill creates `GLOSSARY.md` and ADRs lazily when terms or decisions actually get resolved.

## Where things are written

- Terms go to the tracked `GLOSSARY.md`.
- Every settled Decision goes to the Ledger through the `eigengrau:wiki` skill.
- A Decision that is hard to reverse, surprising, and the result of a real trade-off also becomes a tracked ADR in `docs/adr/`. ADRs are never edited: a reversal writes a new ADR and marks the old one `Superseded by ADR-NNNN`.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag conflicts

If your output contradicts an ADR or a live Ledger Decision, surface it explicitly rather than silently overriding:

> _Contradicts D-0042 (auth/session-store) and ADR-0007, but worth reopening because…_
