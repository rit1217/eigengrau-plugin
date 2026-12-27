# Issue tracker: Local Markdown in the Wiki

Issues and specs for this repository live as markdown files in the private Eigengrau Wiki at `{{WIKI_PATH}}/efforts/`. One Effort is one folder.

## Conventions

- One Effort per directory: `{{WIKI_PATH}}/efforts/<effort-slug>/`
- The Effort's state is `effort.md` in that folder (goal, Tier, status, next step). Keep it current.
- The spec is `{{WIKI_PATH}}/efforts/<effort-slug>/spec.md`
- Implementation issues are one file per Ticket at `{{WIKI_PATH}}/efforts/<effort-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- Triage state is recorded as a `Status:` line near the top of each issue file
- Comments and conversation history append to the bottom of the file under a `## Comments` heading
- Decisions are not written here. They go to the Ledger, `{{WIKI_PATH}}/decisions.md`, through the `eigengrau:wiki` skill. Link the Ledger id instead.

## When a skill says "publish to the issue tracker"

Create a new file under `{{WIKI_PATH}}/efforts/<effort-slug>/` (creating the directory and its `effort.md` if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per Ticket.

- **Map**: `{{WIKI_PATH}}/efforts/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `{{WIKI_PATH}}/efforts/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `{{WIKI_PATH}}/efforts/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`. A settled answer is also a Decision: record it in the Ledger and cite its id.
