# Rhythm

Rhythm shows the person's practice over time: a week or month summary on the main screen, and a calendar with a session log one level down. It counts completed sits and never scores missed days.

## Sub-features

- `rhythm-range` switches the summary between `Week` and `Month`.
- `rhythm-calendar` opens the calendar and steps between months.
- `rhythm-day` names each day with its number of sits.
- `rhythm-empty` presents a first run with no sits without errors or pressure.

## How to get to it (user POV)

- The `Rhythm` tab.
- From Rhythm, `Calendar and session log`.

## Driving it with agent-device

Preconditions:

- Onboarding is complete.
- For populated views, at least one completed sit exists today. Create one with the `sit` journey, because history cannot be seeded through the UI.

- **Open.** Tap the `Rhythm` tab. Run `agent-device press 'label="Rhythm"' --settle`. The Rhythm title and the `Range` control appear.
- **Range.** Tap `Month`, then `Week`, in the `Range` control. The summary changes period each time.
- **Calendar behind a button.** When the snapshot has a `Calendar and session log` button, tap it. The calendar shows the current month, and today's day button ends with `, 1 sit` after one sit. Tap `Previous month`, then `Next month`, and the month heading changes and returns. Tap `Back to Rhythm` to return.
- **Calendar in place.** When the snapshot has no `Calendar and session log` button, the calendar and session log already sit beside or below the summary, and `Back to Rhythm` does not exist. This happens on wide windows and on a half-open foldable. Check today's day button and the month buttons in place.
- **Proof.** Screenshot the populated calendar and the empty state from a first run. Relaunch, and confirm the counts are unchanged.

## Gotchas

- Sits are grouped by the local date when they completed. A sit finished near midnight can land on the next day.
- The empty state is a feature too. Check it after `Delete all Moss data` when a change touches Rhythm's layout or copy.
- On a wide window (an iPad, or an unfolded foldable) the layout differs from the phone. Check both when the layout changes.
