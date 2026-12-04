# AGENTS.md

Moss is a local-first meditation app. The pnpm and Turborepo workspace holds the Expo app (`apps/mobile`), the public Blume site (`apps/docs`), the release tooling (`scripts`), and the shared TypeScript config (`packages/typescript-config`). The app keeps all state in on-device SQLite and has no server. Read `docs/adr/0004-keep-the-meditation-runtime-local-to-device.md` before adding anything that talks to a network.

## Commands

- `package.json` scripts are the source of truth. Run `pnpm ios` / `pnpm android` (CNG `expo run:*`) or `pnpm dev` (`expo start`) for the app, `pnpm prebuild` for `expo prebuild --clean`, and `pnpm docs:dev` for the site. In a new git worktree, run `pnpm bootstrap` first.
- Use `pnpm test:e2e:ios` or `pnpm test:e2e:android` for device E2E tests.

## Make a change

1. Implement the change.
2. Write tests for the behavior, not for the patch. Decide which layers in `docs/adr/0005-layered-test-organization.md` protect it, and write only those. A behavior often needs one layer, and a pure refactor may need none. Before you add a test, name the regression it would catch.
3. Run `pnpm check` and `pnpm test` from the root, and fix every failure.
4. For a change to `apps/mobile`, prove it on devices with the `verify-moss` skill. For a bug fix, reproduce the bug on a device before fixing it, so the proof shows the before and the after.

## Run one heavy process at a time

Our machines have little RAM and CPU. Run one heavy process at a time: a native build (`pnpm ios`, `pnpm android`, `xcodebuild`, Gradle), a booted iOS simulator or Android emulator, or an E2E run. Shut one down before you start the next. A build that boots its own device, or installs onto the one device you booted for it, counts as one process with that device. An iOS simulator running beside an Android build is two.

On Linux there are no iOS simulators. Build, test, and verify Android only, and say that iOS was not covered.

## Read before changing

- `apps/mobile`: read `apps/mobile/AGENTS.md`.
- Releases: `pnpm release:prepare` drives `scripts/release`. The app version lives in the root and mobile `package.json` files, and `app.config.ts` reads it from there.
- Architecture and workflow decisions: read `docs/adr/`.
- Product and design intent: `docs/VISION.md`, `docs/PRODUCT.md`, and `docs/design/`.
- `turbo.json` or Turbo commands: read `node_modules/turbo/docs/README.md`.

## Maintainability

Before adding behavior, look for shared logic that belongs in an existing module. Change existing code when the design calls for it instead of adding caller-specific workarounds.

## Tests

Put tests in `apps/mobile/test/unit/`, `test/integration/`, or `test/e2e/`, never colocated in `src/`. Read `docs/adr/0005-layered-test-organization.md` and `docs/adr/0002-use-scenario-explicit-test-builders.md` before adding or changing tests.

## Commits

Commit at reviewable checkpoints with messages that describe the behavior or design change. Keep unrelated work in separate commits, and order them so the history explains the change.
