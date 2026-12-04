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

- **Open Privacy.** Tap the `Settings` tab, then the Privacy row. On a phone the row's name carries its summary, `Privacy, On this device only, Forward`, so press it by snapshot ref or by that full label. The panel reads `Moss has no account and no server. Your practice stays with you.` and shows `<n> sits saved`, or `1 sit saved`.
- **Cancel.** Tap `Delete all Moss data`, and confirm with `agent-device alert get` that the alert `Delete all Moss data?` is up. Run `agent-device alert dismiss`, which picks `Cancel`. The sit count is unchanged.
- **Confirm.** Tap `Delete all Moss data` again. Run `agent-device snapshot -i`. The alert's `Delete all Moss data` button is the first button with that name, inside the `Delete all Moss data?` window, and the panel's own button comes later. Press the alert's button by its ref. The button briefly reads `Deleting Moss data`, then the welcome screen `Moss keeps the time, so you can let go of it.` appears.
- **Proof.** Relaunch, and confirm the welcome screen appears again. Complete onboarding and confirm Rhythm shows no sits. Attach `db-snapshot.sh` output with zero `completed_sessions` and no `active_session` row.

## Gotchas

- `alert accept` fails on iOS with `ALERT_BUTTON_NOT_FOUND`, because the destructive button has a custom label. Press the alert's button by ref. A press by label can hit the panel's button behind the alert, which shares the name.
- The first tap on `Delete all Moss data` right after opening Privacy can land during the push transition and open nothing. Check with `agent-device alert get` before answering the alert.
- This erases only the dev variant's data on that device. Preview and store installs keep their own data.
- Deleting data is also how other journeys reach a first run. Say in the report when a run used it as setup rather than as the feature under test.
