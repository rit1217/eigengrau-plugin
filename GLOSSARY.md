# Eigengrau

Eigengrau is a Claude Code plugin. It gives one repository a single private memory (the Wiki) and one development process run by one Orchestrator, so planning skills, build agents and plain sessions all read and write decisions in one place.

## Language

### Memory

**Wiki**:
The one gitignored folder that holds everything Claude must remember about a repository: memory, decisions, efforts, design and progress. It never holds prose that explains how the code works.
_Avoid_: vault, knowledge base, notes folder, docs

**Main checkout**:
The checkout that owns the repository's shared git directory. The Wiki lives at its root, so every worktree of the repository reaches the same Wiki.
_Avoid_: root repo, primary worktree

**Memory**:
The part of the Wiki that the harness's built-in auto-memory writes to: preferences, feedback and references, with an index that loads every session.
_Avoid_: auto-memory folder, notes

**Ledger**:
The one file that holds every decision made in the repository, one live entry per Topic.
_Avoid_: decision log, decisions.tsv, decision register

**Decision**:
A settled answer to a question about the repository, recorded in the Ledger with its reason and source.
_Avoid_: choice, resolution, ruling

**Topic**:
The short key that names what a Decision is about. Two Decisions with the same Topic conflict.
_Avoid_: tag, category, subject

**History line**:
The note appended under a Decision when a later answer replaces it, recording the old answer, the date, the source and the reason.
_Avoid_: changelog, revision, amendment

**Checkpoint**:
A fixed moment in the process at which the Orchestrator writes to the Wiki: a grilling round answered, a design question settled, a spec, map, ticket set or plan written, a phase ended.
_Avoid_: save point, milestone

**Safety net**:
The end-of-turn check that asks Claude once to update the Wiki when work happened since the last Wiki write and nothing was recorded.
_Avoid_: reminder, nag, auto-save

### Work

**Effort**:
One unit of work with a goal, from first question to merge. Every plan, spec, map, ticket and Run belongs to exactly one Effort.
_Avoid_: project, feature, epic, initiative

**Tier**:
The size class of an Effort, which fixes the chain of steps it follows: S (a fix or small change), M (one feature on one branch), L (more than one session or many tickets).
_Avoid_: mode, track, level

**Ticket**:
One slice of an L-tier Effort with its acceptance criteria, file boundary, size, done evidence and blocking edges.
_Avoid_: subtask, issue, task

**Run**:
One execution of an L-tier Effort's tickets by the build agents, from launch to merge into the working branch.
_Avoid_: job, pipeline run, wave

**Seam**:
The declared interface a Ticket's tests call: a function signature, an endpoint or a command, with its input and output shapes.
_Avoid_: API surface, entry point, hook

**Escalation**:
A stop raised by an agent when the fix it needs goes beyond the Ticket: outside the file boundary, a changed Seam, a conflict with the Ledger, a new dependency or a replan. Only the user resolves it.
_Avoid_: blocker, exception, flag

### Roles

**Orchestrator**:
The role the main session plays while Eigengrau runs. It is the only role that talks to the user and the only writer of the Ledger.
_Avoid_: lead, manager, coordinator, router

**Advisor**:
The agent that checks proposed Decisions against the Ledger and the user's decision patterns, and gives its own recommendation. It never decides and never talks to the user.
_Avoid_: counsel, consultant, critic

**Unblocker**:
The agent called when the coder is stuck or a test failure is disputed. It diagnoses against the real code and returns advice or an Escalation, never an edit.
_Avoid_: advisor, helper, debugger

**Blind tester**:
The agent that writes every test for a Ticket from its acceptance criteria and Seam alone, never seeing the implementation.
_Avoid_: test writer, QA agent
