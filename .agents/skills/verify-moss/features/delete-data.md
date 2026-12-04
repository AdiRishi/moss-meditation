# Delete all data

Moss stores everything on the device. Settings > Privacy explains that, shows how many sits are saved, and offers `Delete all Moss data`. After a confirmation alert it erases the practice history, any active sit, the schedule, reminders, and settings, then returns to the welcome screen as a first run.

## Sub-features

- `privacy-facts` shows the storage facts and the saved-sit count.
- `delete-cancel` leaves everything in place when the alert is cancelled.
- `delete-confirm` erases all data and returns to onboarding.

## How to get to it (user POV)

- The `Settings` tab, then `Privacy`, then `Delete all Moss data`.

## Driving it with agent-device

Preconditions:

- Onboarding is complete. At least one saved sit makes the proof stronger, so run the `sit` journey first when the change touches stored data.

- **Open Privacy.** Tap the `Settings` tab, then `Privacy`. The panel reads `Moss has no account and no server. Your practice stays with you.` and shows `<n> sits saved`, or `1 sit saved`.
- **Cancel.** Tap `Delete all Moss data`. A system alert titled `Delete all Moss data?` appears. Run `agent-device alert dismiss`, which picks `Cancel`. The sit count is unchanged.
- **Confirm.** Tap `Delete all Moss data` again, then run `agent-device alert accept`, which picks the destructive `Delete all Moss data` button. The button briefly reads `Deleting Moss data`, then the welcome screen `Moss keeps the time, so you can let go of it.` appears.
- **Proof.** Relaunch, and confirm the welcome screen appears again. Complete onboarding and confirm Rhythm shows no sits. Attach `db-snapshot.sh` output with zero `completed_sessions` and no `active_session` row.

## Gotchas

- `alert accept` presses the alert's default action. If it presses `Cancel` instead, read the buttons with `agent-device alert get` and press `Delete all Moss data` by label.
- This erases only the dev variant's data on that device. Preview and store installs keep their own data.
- Deleting data is also how other journeys reach a first run. Say in the report when a run used it as setup rather than as the feature under test.
