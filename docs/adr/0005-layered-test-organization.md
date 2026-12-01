# Organize tests in separate layered directories

## Context

Colocating tests beside source files breaks Expo Router (`src/app/`) routing, muddies coverage and Turbo inputs, and forces multi-file feature tests to pretend they belong to one source file. Coding agents also default to colocated tests unless the layout is explicit.

## Decision

`apps/mobile` keeps its tests in a top-level `test/` directory outside `src/`, split into three layers:

- `test/unit/`: mirrors `src/` paths for files that warrant direct unit tests, such as domain rules, the SQLite store, the notification service, hooks, and isolated components. Do not create a unit test file for every source file.
- `test/integration/`: organized by screen or entry point to verify multi-file flows through `MeditationProvider` with the in-memory `MeditationStore` from `test/helpers/`.
- `test/e2e/`: deterministic device tests using `e2e` and `@e2e-dev/mobile`, run locally with `pnpm test:e2e:ios` or `pnpm test:e2e:android`. Each test starts from `app.clearState()`, because the on-device database holds all app state.

Explore flows on a simulator first, then commit deterministic `.e2e.ts` tests that use `screen.getBy*` locators and no live LLM calls.

## Trade-offs

Removing a feature deletes files in both `src/` and `test/`. In return, route directories stay clean and every layer stays in TypeScript under the same linter and type checker.
