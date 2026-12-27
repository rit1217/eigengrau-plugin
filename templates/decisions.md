# Ledger

Every Decision about this repository, one live entry per Topic. Next id: D-0001.

Rules (full text in the `eigengrau:wiki` skill):

1. Search by Topic before writing: `grep -n "· <topic> ·" decisions.md`.
2. One live entry per Topic. On a conflict, replace the **Decision** and **Why** lines in place and append a History line. Never delete history.
3. Ids are never reused. A withdrawn Decision keeps its id: `**Decision:** Withdrawn`, plus a History line.
4. A Decision that is hard to reverse, would surprise a future reader, and came from a real trade-off also becomes an ADR in `docs/adr/`. Link it on the **ADR** field.
5. Topics are short lowercase keys with one slash at most, such as `wiki/location` or `auth/session-store`.

Entry format:

```
## D-0001 · <topic> · <YYYY-MM-DD>
**Decision:** <the settled answer, one or two sentences>
**Why:** <the reason>
**Source:** <grill | spec | plan | run <run> | session>, effort <slug> · **ADR:** <none | ADR-NNNN>
**History:**
- Updated <YYYY-MM-DD> (<source>): was "<old answer>". Why: <reason>.
```

Leave **History:** with no lines until the entry is first updated.

---
