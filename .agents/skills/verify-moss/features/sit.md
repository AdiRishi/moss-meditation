# A sit

A sit is a timed meditation started from Today. The person sets a duration, holds the lens for one breath to begin, and the screen settles into a silent countdown that can be paused or ended. A sit that reaches its time, or is ended after at least one minute, is saved and followed by an arrival screen with an optional feeling. A running sit survives the app being closed.

## Sub-features

- `sit-duration` sets the length with the presets or the one-minute steppers.
- `sit-begin` starts a sit by holding the lens.
- `sit-pause` pauses and resumes the countdown.
- `sit-end-early` ends a sit, saving it only if it lasted one minute or more.
- `sit-complete` finishes at the planned time and plays the completion sound.
- `sit-survives-relaunch` keeps a running or paused sit across an app restart.
- `sit-arrival` shows `Welcome back.`, records an optional feeling, and returns to Today.

## How to get to it (user POV)

- Today tab: hold the lens in the center of the screen.
- On a half-open foldable (tabletop pose): hold the pad in the lower half.
- Through accessibility: the lens's `Begin sit` action.

## Driving it with agent-device

Preconditions:

- Onboarding is complete and Today shows `Touch and hold to begin`.
- No sit is running. A running sit hides the tab bar and shows a countdown.
- Note the completion sound from Today's `Completion sound, <sound>` button, and the sit count on Rhythm. Earlier journeys may have changed both. A first run starts with `Soft chime` and no sits.

- **Set duration.** Tap the `5 minutes` preset, then `One minute less` four times. Run `agent-device press 'label="5 minutes"' --settle`, then `agent-device press 'label="One minute less"'` four times. The lens reads `Touch and hold to sit for 1 minute`, and `One minute less` is disabled. The presets are named `5 minutes`, `10 minutes`, `15 minutes`, `20 minutes`, and `30 minutes`.
- **Begin.** Hold the lens for one breath. Run `agent-device longpress id=today.lens 4500`, then `agent-device wait text "Silent until the <sound in lowercase>" 10000`, for example `Silent until the soft chime`. The tab bar hides, and a timer named `01:00 remaining` counts down beside a `Pause` button.
- **Survive relaunch.** Run `agent-device open com.arsoftware.moss.dev --relaunch`, then wait 60000 ms for the same `Silent until the <sound in lowercase>` text. The sit is still running with a `Pause` button, and the timer kept counting while the app was closed.
- **Pause and resume.** Wake the controls with a tap on an empty part of the screen, such as `agent-device press 220 300` on a phone, then run `agent-device press 'label="Pause"'`. `Paused` appears with `End` and `Resume` buttons, and the timer stops. Run `agent-device press 'label="Resume"'`, and the countdown continues.
- **End early, saved.** After the completion proof, note the Rhythm count. In a separate sit of at least two minutes, wait past one minute, wake the controls, and tap `Pause`. `End` appears only while paused. Tap `End`. A sheet titled `End this sit?` reads `You have sat for 1 minute. Ending now saves it.`. `Keep sitting` closes the sheet, and `End sit` ends the sit and shows the arrival screen. Tap `Done`, and Rhythm's count grows by one.
- **End early, discarded.** In another sit, pause before one minute and tap `End`. The sheet reads `Sits under a minute are not saved.`. After `End sit`, Rhythm's sit count is unchanged.
- **Complete.** Let a one-minute sit run out. Wait with `agent-device wait text "Welcome back." 90000`. The arrival screen reads `You sat for 1 minute.` and shows `How do you feel?` with `Calm`, `Clear`, `Grounded`, and `Other`.
- **Arrival.** Tap `Calm`, then `Done`. Today returns with the tab bar visible.
- **Proof.** Run this right after **Arrival**, before any early-end sit. Open the `Rhythm` tab. The sit count grows by one from the count you noted. From no sits it reads `1 sit, 1 minute.`, and today's day button ends with `, 1 sit`, for example `Saturday 5 December, 1 sit` on iOS or `Saturday, December 5, 1 sit` on Android. Relaunch, and confirm the count is unchanged. Attach `db-snapshot.sh` output showing the newest `completed_sessions` row for today with `feeling` `calm`, and no `active_session` row.

## Gotchas

- The begin hold must outlast the 2.6-second breath. A `longpress` of 3200 ms or less through agent-device leaves the sit unstarted, so use 4500.
- Sit controls fade out after a few seconds but stay in the accessibility tree. A press on a faded `Pause` reports success and does nothing. Wake the controls with a tap first, then confirm `Paused` appears.
- Ending a sit under one minute saves nothing. A save proof needs at least 60 seconds of sitting, so plan the wait.
- With the screen locked, the completion sound needs notification permission. Onboarding turns that off by default in these journeys.
- Opening another tab while a sit runs redirects to Today, because a sit owns the screen until its arrival screen is dismissed.
