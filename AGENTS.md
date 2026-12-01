# AGENTS.md

Moss is a local-first meditation app. The pnpm and Turborepo workspace holds the Expo app (`apps/mobile`), the public Blume site (`apps/docs`), the release tooling (`scripts`), and the shared TypeScript config (`packages/typescript-config`). The app keeps all state in on-device SQLite and has no server. Read `docs/adr/0004-keep-the-meditation-runtime-local-to-device.md` before adding anything that talks to a network.

## Commands and verification

- `package.json` scripts are the source of truth. Run `pnpm ios` / `pnpm android` (CNG `expo run:*`) or `pnpm dev` (`expo start`) for the app, `pnpm prebuild` for `expo prebuild --clean`, and `pnpm docs:dev` for the site. In a new git worktree, run `pnpm bootstrap` first.
- Put tests in `apps/mobile/test/unit/`, `test/integration/`, or `test/e2e/`, never colocated in `src/`. Read `docs/adr/0005-layered-test-organization.md` and `docs/adr/0002-use-scenario-explicit-test-builders.md` before adding or changing tests.
- Run `pnpm check` and `pnpm test` from the root before finishing a task, and fix every failure. Use `pnpm test:e2e:ios` or `pnpm test:e2e:android` for device E2E tests.
- When validating the app on a simulator, follow `docs/agents/local-validation.md`.

## Read before changing

- `apps/mobile`: read `apps/mobile/AGENTS.md`.
- Releases: `pnpm release:prepare` drives `scripts/release`. The app version lives in the root and mobile `package.json` files, and `app.config.ts` reads it from there.
- Architecture and workflow decisions: read `docs/adr/`.
- Product and design intent: `docs/VISION.md`, `docs/PRODUCT.md`, and `docs/design/`.
- `turbo.json` or Turbo commands: read `node_modules/turbo/docs/README.md`.

## Maintainability

Before adding behavior, look for shared logic that belongs in an existing module. Change existing code when the design calls for it instead of adding caller-specific workarounds.

## Tests

Write tests that protect durable behavior through a module's public interface, with real in-process collaborators and realistic fixtures. Replace only true external seams, such as native modules, with controlled adapters. Do not add tests that record the implementation journey, assert on private helpers or call order, or recompute expectations with the implementation's own logic.

## Commits

Commit at reviewable checkpoints with messages that describe the behavior or design change. Keep unrelated work in separate commits, and order them so the history explains the change.
