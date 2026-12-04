# Settings

Settings lists six sections, each with a one-line summary of the current choice: `Schedule and anchor times`, `Alerts and reminders`, `Completion sound`, `Appearance`, `Privacy`, and `About`. On a phone each section opens as its own screen. On a wide window the list and the selected section's panel sit side by side. Every change saves immediately and persists.

## Sub-features

- `settings-schedule` changes the planned days and anchor times.
- `settings-alerts` turns reminders on and off, and sets the lead time and quiet hours.
- `settings-sound` picks and previews the completion sound.
- `settings-appearance` sets the theme and reduced motion.
- `settings-about` shows the app version.
- Privacy and its delete control are covered in `delete-data.md`.

## How to get to it (user POV)

- The `Settings` tab, then a section row.
- On Today, the `Completion sound, <sound>` button opens a `Completion sound` sheet with the same radios, and `Preview <sound in lowercase>`, such as `Preview soft chime`, plays the current sound.

## Driving it with agent-device

Preconditions:

- Onboarding is complete.

- **Open a section.** Tap the `Settings` tab, then the `Completion sound` row. On a phone each row's name carries its summary, such as `Completion sound, Soft chime, Forward`, so press it by snapshot ref or by the full name. A screen with a `Back to Settings` button opens. On a wide window, the panel beside the list changes.
- **Sound.** In the `Completion sound` radio group, tap `Low bowl. A deep tone with a long tail`. The radio is selected and plays a preview. Back on the Settings list, the summary reads `Low bowl`.
- **Appearance.** In `Appearance`, set `Theme` to `Dark`, and turn on `Reduced motion`. The app turns dark at once, and the summary reads `Dark, reduced motion`.
- **Reminders.** In `Alerts and reminders`, turn on `Reminders`, then choose `10 min` in `Reminder lead time`. The summary reads `10 minutes before each anchor`. The quiet-hours pickers have ids `quiet-hours.start` and `quiet-hours.end`.
- **Schedule.** In `Schedule and anchor times`, change a day in `Days you plan to sit`, or an anchor named `<label> anchor`. The summary on the list updates.
- **About.** The `About` row's summary reads `Moss <version>`, matching `apps/mobile/package.json`.
- **Proof.** Relaunch the app and confirm every changed summary and the dark theme survive. Attach `db-snapshot.sh` output, whose preferences JSON holds the new values.

## Gotchas

- Turning reminders on asks for notification permission. A simulator shows a system alert. Answer it with `agent-device alert accept` and record that the permission was granted.
- On an iPad or unfolded foldable, section rows select a panel instead of pushing a screen, so `Back to Settings` does not exist there.
- Theme changes repaint every screen. Take screenshots after `agent-device wait stable`.
- Restore `System` theme and reduced motion off when the next journey's screenshots depend on the default look.
