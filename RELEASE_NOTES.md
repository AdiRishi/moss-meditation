# Release Notes

## v1.6.4 - 2026-12-05

### Moss 1.6.4

This is a maintenance release with no changes to the in-app experience.

### Internal Changes

- Replaced outdated design boards with captures of the current app and refreshed the brand reference assets.
- Updated the Android EAS build configuration to prevent out-of-memory failures on SDK 58.

## v1.6.3 - 2026-12-04

### More reliable end bells and tab navigation

On Android, Moss schedules the end bell to reduce delays. If a tab encounters an error, you can retry it or switch to another tab.

### Fixes

- Reduced delays in playing the end bell on Android.
- Kept other tabs usable when one tab encounters an error.

### Internal Changes

- Set all mobile release workflow jobs to use the sdk-58 build image and pnpm 12.23.0.

### Testing Notes

- Updated the unit test to check that completion notifications request alarm-clock delivery.
- Updated Android end-to-end test setup to handle development launcher prompts and match the onboarding switch when its label includes the current state.

### Risk Notes

- Android can still delay the end bell when Moss lacks exact alarm permission.

## v1.6.2 - 2026-12-04

### Moss 1.6.2

This maintenance release updates how Moss is built and checked across devices.

### Internal Changes

- Pin EAS production builds to the SDK 58 build image.
- Add device verification guides and scripts for checking core app flows on phones, foldables, and tablets.

## v1.6.1 - 2026-12-04

### Moss 1.6.1

This release updates how Moss is built and released. There are no changes to the meditation experience.

### Internal Changes

- Pin pnpm to 12.23.0 across EAS build profiles to fix release builds.
- Run type generation on every check so fresh checkouts work with a warm Turbo cache. Remove unused mobile Turbo settings.
- Use gpt-6.2-sol to generate release notes.

## v1.6.0 - 2026-12-04

### A calmer Moss, shaped for every screen

Moss now brings each practice together under a living sky, with a clearer path through planning, sitting, and reflection. The new design adapts across phones, foldables, and iPad while keeping meditation data on your device.

### Highlights

- Move through Today, your sit, and arrival on one continuous screen, with session lengths from 1 to 60 minutes.
- See your practice in Rhythm, with weekly and four-week views that show completed days and how closely each sit matched its planned time.
- Use layouts tailored to phones, iPad, and foldables, including side-by-side and tabletop views.
- Set up Moss through a redesigned onboarding flow, and manage preferences through clearer Settings sections.
- Choose light or dark appearance with a new sky-based design throughout the app.

### Fixes

- Default quiet hours no longer block the default morning reminder.
- The practice lens stays in place as Today, the active sit, and arrival change.
- Improved text and control readability in dark mode.
- Improved Android time-picker colors and horizontal layouts.
- Preference changes are saved in order, including changes made quickly before deleting local data.

### Internal Changes

- Rebuilt the app on Expo SDK 58 and the expo-uniwind-starter toolchain.
- Moved configuration to typed app config and added development, preview, and production variants.
- Reorganized tests into unit, integration, and device end-to-end suites.
- Added native foldable hinge support and updated the workspace, CI, formatting, linting, and release tooling.

### Testing Notes

- Verified on iPhone 18 Pro, iPhone Duo, iPad mini, and Pixel 10 Pro XL simulators or emulators.
- Device tests cover onboarding and an active session surviving an app relaunch.

### Risk Notes

- Physical iOS and Android devices were not tested.
- An upgrade over an existing 1.5.0 installation was not tested, though the SQLite schema and database name remain unchanged.
- On Android 14 and later, reminders may arrive a few minutes late when exact alarms are unavailable.

## v1.5.0 - 2026-08-14

### Clearer progress and calmer settings

Moss now makes monthly practice easier to understand, gives clearer feedback when settings are saved, and improves a few finishing details.

### Highlights

- See a clearer summary and breakdown of your monthly practice.
- Get confirmation directly on the save button when settings are saved.
- Read simpler, more informational wording throughout Settings.

### Fixes

- Completed session rings now close fully.
- Completion sounds are easier to hear.

### Internal Changes

- Updated dependencies and lockfiles.
- Improved Codex worktree setup.
- Updated app icon configuration.
- Updated documentation and support content.

### Testing Notes

- Updated progress and settings tests, including coverage for localized progress labels.

## v1.4.0 - 2026-07-17

### More control over gentle notifications

Choose how Moss lets you know a session has ended, independently from practice reminders. Progress also appears reliably when you first visit.

### Highlights

- Control background session-completion sounds separately from practice reminders.
- Keep notification choices saved even when device permission is unavailable, with clearer guidance for adjusting device settings.

### Fixes

- Progress data now appears reliably on the first visit.

### Internal Changes

- Rebuilt release preparation with a reviewable workflow that prepares from main while keeping deployment to the release branch manual.

### Testing Notes

- Automated coverage was updated for notification permissions, scheduling, independent completion and reminder preferences, onboarding, settings, and meditation state.

## v1.3.1 - 2026-07-17

### A smoother Moss launch

This update restores the branded launch experience and corrects update integration behavior.

### Fixes

- Restored the branded launch moment when opening the app.
- Corrected the app’s integration with the updates interface.

### Internal Changes

- Updated the documentation site to use the Moss favicon.
- Adjusted workspace configuration and dependency lock data.

### Testing Notes

- Updated launch-screen tests to cover the restored launch experience.

## v1.3.0 - 2026-07-17

### Smoother motion throughout your practice

Motion and transitions have been refined across the app for a smoother experience during setup, practice, completion, and progress review.

### Highlights

- Refined motion and transitions across the meditation experience.

### Internal Changes

- Added performance telemetry for the mobile app.
- Configured the iOS submission workflow and enabled build caching.

### Testing Notes

- Added coverage for route performance observation and the launch screen.
- Updated meditation screen and app-level component tests.

## v1.2.1 - 2026-07-16

### Release infrastructure updates

This release updates the app’s public documentation and improves the Android release process. The meditation experience is unchanged.

### Internal Changes

- Migrated the public documentation site to Blume.
- Automated Android store submissions as part of the release workflow.

## v1.2.0 - 2026-07-16

### Clearer onboarding and privacy information

Onboarding now makes your progress through setup clearer. Privacy information has also been updated to explain diagnostic telemetry.

### Highlights

- See clearer progression while setting up your practice, schedule, and reminders.
- Review updated privacy information, including a published privacy policy.

### Fixes

- Diagnostic telemetry is now clearly disclosed in the app’s privacy information.

### Internal Changes

- Published the Moss privacy policy documentation.

### Testing Notes

- Added coverage for onboarding flow progress.
- Updated privacy screen tests for the diagnostic telemetry disclosure.

## v1.1.0 - 2026-07-16

### App version in Settings

You can now find the installed app version in Settings and on the About screen.

### Highlights

- View the installed app version from Settings and About.

### Internal Changes

- Added shared app-version handling and updated the mobile app configuration.
- Updated Settings and About screen tests to cover the version label.

### Testing Notes

- Automated screen tests were updated to verify the app version appears in Settings and About.

## v1.0.1 - 2026-07-16

### Maintenance and release improvements

This release updates the app’s underlying components and improves the reliability of future releases.

### Internal Changes

- Upgraded Expo and related dependencies.
- Added automated release preparation and iOS store submission workflows.
- Corrected store application identifiers and normalized release script formatting.
- Updated release documentation and analysis tooling.

## v1.0.0 - 2026-07-16

### A quiet rhythm for daily practice

Moss provides a calm, local-first meditation timer with gentle structure for building a regular practice.

### Highlights

- Set up and complete uninterrupted meditation sessions with a choice of gentle completion sounds.
- Create a flexible practice schedule and optional local reminders.
- Review practice history and progress without accounts, subscriptions, or cloud storage.
- Choose a light, dark, or system appearance with living scenes that follow the time of day.

### Internal Changes

- Established the first EAS production build and App Store Connect submission configuration.
- Kept preferences and practice history entirely on-device with SQLite.

### Testing Notes

- Added automated coverage for session timing, local persistence, progress calculations, notifications, and the primary app flows.
