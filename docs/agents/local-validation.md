# Local app validation

Moss is a local-only app. Its preferences, active session, and practice history live in on-device SQLite, so validation needs no server process.

## Start the app

Make sure no stale development server holds port `8081`. Confirm that any listener belongs to this repository and to no other task before you stop it:

```sh
lsof -nP -iTCP:8081 -sTCP:LISTEN
kill <pid>
```

Then build and launch the development variant (`com.arsoftware.moss.dev`):

```sh
pnpm ios      # or: pnpm android
```

In another checkout, pass a free Metro port through `RCT_METRO_PORT`.

## Drive the simulator

In T3 Code, open the simulator with the device tools and drive it through the `agent-device` command that `device_open` returns. Elsewhere, use the `e2e` skill to drive the running app over the e2e MCP server.

SQLite state survives app relaunches. Include a terminated-app relaunch when you validate onboarding, preferences, session recovery, or progress. Use the in-app reset control, or `app.clearState()` in an E2E test, when you need a true first run. Restarting Metro or the simulator does not reset data.

Turn deterministic checks into `.e2e.ts` tests under `apps/mobile/test/e2e/`, and run them with `pnpm test:e2e:ios` or `pnpm test:e2e:android`.

## Cleanup

Before you finish, stop the Metro server and the simulator sessions you started unless the user asked to keep them running. Then confirm that port `8081` is clear of processes you started:

```sh
lsof -iTCP:8081 -sTCP:LISTEN -n -P || true
```

Do not stop a process that was already running or that belongs to another task.
