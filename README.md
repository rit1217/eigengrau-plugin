# Eigengrau

> *"Close your eyes and let your agent work."*

Eigengrau is a Claude Code plugin. It gives one repository a single private memory, the Wiki, and one development process run by one Orchestrator. Planning skills, build agents and plain sessions all read and write decisions in one place.

The name: eigengrau is the dark grey you see with your eyes closed.

Design: [docs/design.md](docs/design.md). Build plan: [docs/plan.md](docs/plan.md). Terms: [GLOSSARY.md](GLOSSARY.md).

## How it works

Eigengrau has three jobs:

1. **One memory per repository.** A private, gitignored Wiki at the root of the main checkout, shared by every worktree.
2. **One process.** `/eigengrau <request>` picks a Tier and runs a fixed chain of steps for it.
3. **Agents that rarely need you.** Build agents work from files, and only real decisions reach the user.

```mermaid
flowchart LR
    U([You]) <--> O[Orchestrator<br/>main session]
    O -->|spawns| A[Build agents<br/>planner · tester · coder<br/>verifier · reviewer · lead]
    O -->|asks first| AD[Advisor]
    O -->|only writer| L[(Ledger<br/>decisions.md)]
    O -->|Checkpoints| W[(Wiki<br/>.wiki/)]
    A -->|plans, reports| W
    AD -->|reads by Topic| L
    S[Plain sessions] -->|eigengrau:wiki skill| W
    H{{Stop hook<br/>Safety net}} -.->|asks once to record| S
```

### One Wiki for every checkout

The Wiki lives at `<main checkout>/.wiki/`. Every worktree finds it through `git rev-parse --git-common-dir`, so all of them share one memory. It is ignored through `.git/info/exclude`, so no tracked file changes.

```mermaid
flowchart TB
    subgraph repo[Repository on this machine]
        GIT[(.git/<br/>shared git dir)]
        MAIN[Main checkout]
        WT1[Worktree T1]
        WT2[Worktree T2]
        WIKI[(.wiki/)]
    end
    MAIN --- GIT
    WT1 -->|git-common-dir| GIT
    WT2 -->|git-common-dir| GIT
    GIT -->|parent folder| WIKI
    MEM[Harness auto-memory] -->|autoMemoryDirectory| WIKI
```

What git keeps and what the Wiki keeps:

| Tracked in git | In the Wiki |
|---|---|
| `CLAUDE.md`, `GLOSSARY.md`, `docs/adr/` | Every Decision (the Ledger) |
| Code, tests, files that code and tests read | Design, invariants, plans, progress |
| Team docs | Efforts, grilling rounds, specs, Tickets, Runs |
| | Memory (preferences, feedback, references) |

The Wiki never holds descriptions of how the code works. The code is its own description.

### Wiki layout

```
.wiki/
  README.md          what lives where, and the write rules
  index.md           one line per Effort and per standing page
  decisions.md       the Ledger: one live entry per Topic, with History lines
  log.md             append-only, newest first
  coding-standards.md
  design/            structural design and invariants
  memory/            the harness's auto-memory (MEMORY.md + topic files)
  advisor/           principles.md, watch.md (60 lines each at most)
  agents/            issue-tracker.md, domain.md (read by planning skills)
  efforts/<slug>/
    effort.md        goal, Tier, status, next step
    grill.md         grilling rounds
    spec.md          M tier
    map.md, issues/  L tier: wayfinder map and Tickets
    runs/<run>/      one Run: state.md, subtasks.md, T<n>/plan.md, verify.md ...
  raw/               archive of migrated material, never edited
```

### A Decision's life in the Ledger

One Topic has one live entry. A new answer on the same Topic updates the entry in place and keeps the old answer as a History line.

```mermaid
flowchart LR
    P[Proposed Decision] --> G{grep Ledger<br/>by Topic}
    G -->|no entry| N[Append D-00NN]
    G -->|same answer| K[Change nothing]
    G -->|other answer| AD[Advisor checks<br/>the supersede]
    AD --> UP[Update in place<br/>+ History line]
    N --> ADR{Hard to reverse,<br/>surprising, real<br/>trade-off?}
    UP --> ADR
    ADR -->|yes| T[Also write a tracked ADR]
    ADR -->|no| D([Done])
    T --> D
```

## The process

`/eigengrau <request>` proposes a Tier. You confirm it with one answer. The Orchestrator then creates the Effort and runs that Tier's chain.

```mermaid
flowchart TB
    R(["/eigengrau request"]) --> T{Tier?}
    T -->|S: small fix| S1[coder] --> S2[verifier] --> S3[reviewer] --> C([commit, with your yes])
    T -->|M: one feature| M1[grill-with-docs] --> M2[to-spec] --> M3[planner] --> M4[Blind tester] --> M5[coder] --> M6[verifier] --> M7[reviewer] --> HG
    T -->|L: many Tickets| L1[grill-with-docs] --> L2[wayfinder<br/>if route unclear] --> L3[decomposer] --> RUN[[Run: one lead per Ticket<br/>in its own worktree]] --> HG
    HG{{Handoff gate}} -->|your yes| MG([local merge into working branch])
```

| Tier | When | Where it runs |
|---|---|---|
| S | a fix or small change, within one session | current checkout, current branch |
| M | one feature, one session, one branch | one worktree, branch `eg/<slug>` |
| L | more than one session, or many Tickets | one worktree and branch per Ticket |

### An L-tier Run

Each Ticket gets its own lead, worktree and branch. Up to three leads run at once. Inside a worktree only one agent writes at a time.

```mermaid
sequenceDiagram
    autonumber
    participant O as Orchestrator
    participant Ld as lead (per Ticket)
    participant P as planner
    participant Te as Blind tester
    participant Co as coder
    participant Ub as Unblocker
    participant Rv as reviewer
    participant V as verifier
    O->>Ld: kickoff (worktree, branch, Ticket)
    Ld->>P: plan the Ticket
    P-->>Ld: PLAN_READY (AC, Seams, Test design)
    Ld-->>O: PLAN_READY
    O->>O: AC + Test design gate (you approve)
    O->>Ld: APPROVED
    Ld->>Te: write tests from AC + Seams only
    Te-->>Ld: TESTS_READY (commit test(...))
    Ld->>Co: make the tests pass
    alt coder stuck
        Co-->>Ld: BLOCKED
        Ld->>Ub: diagnose
        Ub-->>Ld: ADVICE / RULING / ESCALATE
    end
    Co-->>Ld: DONE (commit feat(...))
    Ld->>Rv: review against coding standards
    Rv-->>Ld: APPROVE
    Ld-->>O: READY_FOR_MERGE
    O->>V: verify (evidence, tests, boundary, AC map)
    V-->>O: VERIFIED
    O->>O: Handoff gate, then local merge
```

### Who does what

| Role | Model | Writes | Never |
|---|---|---|---|
| Orchestrator (skill in the main session) | session model | Ledger, Efforts, log, index | edits code |
| lead | opus | Run files for its Ticket | edits code or tests, pushes, merges |
| decomposer | opus | `issues/`, `subtasks.md` | edits code |
| planner | opus | `plan.md` with declared Seams | asks the user directly |
| Blind tester | sonnet | test files only | reads the implementation or the diff |
| coder | sonnet | code | edits tests |
| verifier | sonnet | `verify.md`, `pr-body.md` | writes tests |
| reviewer | opus | nothing (its report is saved) | edits anything |
| Unblocker | opus | nothing (advice only) | edits anything, accepts hacks |
| Advisor | opus | `advisor/` only | decides, talks to the user |

The tester is blind: it writes all tests from the acceptance criteria and the declared Seams, before the code exists. The reviewer reads the code the tester could not see. The verifier checks the spec.

### How questions reach you

Agents never ask you directly. Their questions go up to the Orchestrator, which asks the Advisor first.

```mermaid
flowchart LR
    Q[Question from planner,<br/>decomposer or Unblocker] --> O[Orchestrator]
    O --> AD[Advisor]
    AD -->|settled by Ledger| ANS[Orchestrator answers it<br/>and tells you in one line]
    AD -->|agrees| ASK1[You choose,<br/>one recommendation]
    AD -->|differs| ASK2[You choose,<br/>both recommendations shown]
```

### The Safety net

Plain sessions also write to the Wiki. At the end of every turn, the Stop hook checks whether work happened since the last Wiki write. If something went unrecorded, it asks Claude once to record it.

```mermaid
flowchart TB
    S([Turn ends]) --> A{stop_hook_active?}
    A -->|yes| OK([pass])
    A -->|no| W{Wiki found<br/>from cwd?}
    W -->|no| OK
    W -->|yes| T[Read transcript<br/>since marker]
    T --> WW{Wrote under<br/>.wiki/?}
    WW -->|yes| MV[Move marker] --> OK
    WW -->|no| C{Repo changed, planning<br/>skill ran, or 3+ user turns?}
    C -->|no| OK
    C -->|yes| B[Block once:<br/>record this work] --> MV2[Move marker]
```

The PreCompact hook adds instructions to the compaction summary: keep unrecorded Decisions, the active Effort, and the Wiki paths written this session. Both hooks do nothing in a repository without a Wiki.

## Requirements

- Claude Code with plugin support.
- Node.js on `PATH` (the hooks and `wiki-init` are plain Node, standard library only).
- git.
- The `mattpocock-skills` plugin from `claude-plugins-official`, for `grill-with-docs`, `to-spec` and `wayfinder` in the M and L chains.

## Install

```bash
claude plugin marketplace add "<path to this repository>"
claude plugin install eigengrau@eigengrau
```

Then, in each checkout of a repository (the main one and every worktree):

```
/eigengrau:wiki-init
```

```mermaid
flowchart LR
    I(["/eigengrau:wiki-init"]) --> R[Find main checkout]
    R --> W[Create .wiki/ from templates<br/>if missing]
    W --> X[Add .wiki/ to<br/>.git/info/exclude]
    X --> ST[Merge autoMemoryDirectory +<br/>enabledPlugins into<br/>.claude/settings.local.json]
    ST --> M[Put header on top of<br/>memory/MEMORY.md]
    M --> Q{Ask you}
    Q -->|yes| U[autoCompactWindow: 400000<br/>in user settings]
    Q -->|yes| CM["Agent skills block<br/>in CLAUDE.md"]
```

Running it again changes nothing.

## Use

| Command | What it does |
|---|---|
| `/eigengrau <request>` | The Orchestrator proposes a Tier (S, M, L), creates the Effort and runs its chain |
| `/eigengrau status` | Status board of open Efforts and Runs |
| `/eigengrau pause`, `/eigengrau resume [effort]` | Pause or resume a Run |
| `/eigengrau:wiki-init` | Set up the Wiki for a checkout |
| `eigengrau:wiki` | Write conventions; loaded by Claude before any Wiki write |

## Plugin layout

```
.claude-plugin/
  plugin.json            plugin manifest
  marketplace.json       this repository is its own marketplace
skills/
  eigengrau/             the Orchestrator: Tier routing, Checkpoints, Advisor calls
    references/run.md    the Run engine, kickoffs and templates
  wiki/                  write conventions for any session
  wiki-init/             setup skill + init.mjs (does every file change)
agents/                  lead, decomposer, planner, tester, coder,
                         verifier, reviewer, unblocker, advisor
hooks/
  hooks.json             wires Stop and PreCompact
  stop.mjs               the Safety net
  precompact.mjs         compaction instructions
lib/
  wiki.mjs               finds the main checkout and its Wiki
templates/               files wiki-init copies into .wiki/
tests/                   hook and wiki-init tests, transcript fixtures
docs/                    design, build plan, handoff
```

```mermaid
flowchart LR
    HJ[hooks.json] --> STOP[stop.mjs]
    HJ --> PC[precompact.mjs]
    STOP --> LIB[lib/wiki.mjs]
    PC --> LIB
    INIT[wiki-init/init.mjs] --> LIB
    INIT --> TPL[templates/]
    ORCH[skills/eigengrau] --> AG[agents/*]
    ORCH --> RUNMD[references/run.md]
    ORCH --> WIKISK[skills/wiki]
```

## Test

```bash
node --test "tests/*.test.mjs"
```
