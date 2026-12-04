# Moss verification map

This directory is the maintained list of Moss's user-facing features and how to prove each one on a device. Read this index, then the file for every feature a change touches. A change to shared code, such as `MeditationProvider`, the SQLite store, or a shared component, touches every feature that renders or stores through it.

## Baseline preconditions

- Metro runs for this checkout, and `scripts/doctor.sh <platform> <device>` reports no `FAIL` lines.
- The dev build `com.arsoftware.moss.dev` matching `apps/mobile/package.json` is installed on the device.
- Each journey states whether it starts from a first run (the welcome screen) or from Today after onboarding. Reach a first run with `delete-data.md`, and reach Today with the `onboarding` journey.

## Driving conventions

- Use the accessible names and copy written in each file. Fall back to coordinates only when `snapshot` reports the accessibility tree as unavailable.
- Treat quoted copy as literal. Curly apostrophes in the app, such as `can’t`, appear as they do in source.
- Snapshot again after a fold, rotation, or relaunch, because refs from before it are stale.
- Prove persistence by relaunching the app with `agent-device open com.arsoftware.moss.dev --relaunch` and finding the same state on screen.

## Proof and skip reporting

- Capture the screen before and after each action that changes state.
- For stored data, show it in the UI after a relaunch, then attach `scripts/db-snapshot.sh` output as supporting evidence.
- Record the device, feature ID, and entry point with each artifact.
- Report an unreachable entry point with the command you ran and the precondition that was missing. Never report it as verified through a different entry point.

## Feature entry contract

Each feature file starts with an H1 and one paragraph describing the behavior a person sees. Four H2 sections follow, in this order:

1. `Sub-features` lists short IDs with one line each.
2. `How to get to it (user POV)` lists every entry point a person uses.
3. `Driving it with agent-device` starts with `Preconditions:`, then pairs each action with its exact command and the observable result.
4. `Gotchas` lists the traps that waste or invalidate a run.

## Features

- [Onboarding](./onboarding.md): the four-step first run, saving days, anchors, and signals, and resuming partway through.
- [A sit](./sit.md): beginning with the lens, pausing, ending, completing, surviving a relaunch, and the arrival screen.
- [Rhythm](./rhythm.md): the week and month summaries, the calendar, and the session log.
- [Settings](./settings.md): schedule and anchors, reminders and quiet hours, completion sound, appearance, and About.
- [Delete all data](./delete-data.md): erasing every stored record from Settings > Privacy and returning to the first run.
