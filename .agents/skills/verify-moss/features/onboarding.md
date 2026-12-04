# Onboarding

A first run walks the person through four steps: welcome, the days they plan to sit, anchor times during the day, and how Moss reaches them. Finishing it lands on Today. Each step is saved as it is completed, so a relaunch partway through resumes at the same step.

## Sub-features

- `onboarding-welcome` shows the welcome screen on a first run.
- `onboarding-days` saves the chosen weekdays.
- `onboarding-anchors` saves the anchor times.
- `onboarding-signals` saves reminder and completion-sound choices, then opens Today.
- `onboarding-resume` reopens at the last completed step after a relaunch.

## How to get to it (user POV)

- Open Moss for the first time after installing it.
- Open Moss after `Delete all Moss data` in Settings > Privacy.

## Driving it with agent-device

Preconditions:

- A first run. The app shows `Moss keeps the time, so you can let go of it.`

- **Welcome.** Tap `Continue`. Run `agent-device press 'label="Continue"' --settle`. The heading `Which days will you sit?` appears, and the step indicator reads `Step 2 of 4`.
- **Days.** Keep the default days, or toggle one in the `Days you plan to sit` group, then tap `Continue`. The heading `When in the day?` appears.
- **Anchors.** Each anchor row is named `<label> anchor`, for example `Morning anchor`. Tap `Continue`. The heading `How should Moss reach you?` appears.
- **Resume.** Before finishing, run `agent-device open com.arsoftware.moss.dev --relaunch`. The app reopens on `How should Moss reach you?`, not on the welcome screen.
- **Signals.** Turn off `Play the completion sound when the screen is locked`. On Android its label carries a `, on` or `, off` suffix, so press it by snapshot ref there. Confirm the switch reads off, and tap `Start practising`. Today appears with `Touch and hold to begin`.
- **Proof.** Open Settings and check that the `Schedule and anchor times` summary matches the days and anchors chosen. Relaunch and confirm the app opens on Today, not onboarding. Attach the `db-snapshot.sh` output. Its preferences JSON shows `"onboardingCompleted":true` and the chosen `selectedWeekdays`.

## Gotchas

- A native stack drops a tap that lands during the push transition. If `Continue` changes nothing, wait for the current heading and tap again, choosing the last match.
- Leaving the locked-screen completion sound on makes Moss ask for notification permission. Simulators cannot grant it ahead of time, so the run stops at a system alert. Turn it off unless the journey is about notifications. In that case, answer the alert with `agent-device alert accept` and record that you did.
- `Delete all Moss data` returns to the welcome screen, so a journey that starts there must run onboarding again.
