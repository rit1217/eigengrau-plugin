# Coding standards

The reviewer checks every diff against this page. Each rule has an id, so a review finding can cite it (`CS-3`). Edit this starter to fit the repository: delete rules that do not apply, add the ones the team enforces. Keep each rule one or two lines, and checkable by reading a diff.

## Scope

- **CS-1** Every changed line traces to the plan or a fix request. No drive-by refactors.
- **CS-2** Match the surrounding style: naming, layout, error handling, test structure.
- **CS-3** Remove only the code your own change made unused. Mention other dead code; do not delete it.

## Simplicity

- **CS-4** No abstraction with one caller. No configuration nobody asked for.
- **CS-5** No error handling for cases that cannot happen. Handle the cases that can.

## Correctness

- **CS-6** No swallowed errors: a caught error is handled, logged with context, or re-raised.
- **CS-7** No secrets, tokens or personal data in code, logs, fixtures or test output.
- **CS-8** Inputs from outside the process (user, network, files, environment) are validated where they enter.

## Tests

- **CS-9** Tests check behaviour through the declared Seam, not private internals.
- **CS-10** A test never depends on the order other tests run in, the clock, or the network, unless it is marked as an integration test.

## Repository rules

<!-- Add the rules specific to this repository here, for example:
- **CS-11** Database access goes through the repository layer only.
- **CS-12** Every user-facing string is translated.
-->
