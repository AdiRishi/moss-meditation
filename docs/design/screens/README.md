# Screen Boards

These boards show the main surfaces in [`SCREENS.md`](../SCREENS.md) as the app renders them. Each image is a capture from a development build of Moss 1.6.3 on an iOS simulator or Android emulator, framed for the board.

- [`01-onboarding.png`](./01-onboarding.png) shows welcome, days, anchors, and signals.
- [`02-today.png`](./02-today.png) shows Today on a planned day and a rest day, Today in dark mode, and the completion sound sheet.
- [`03-sit-and-arrival.png`](./03-sit-and-arrival.png) shows a sit, a paused sit, the sheet for ending early, and the arrival.
- [`04-rhythm.png`](./04-rhythm.png) shows the week and month scores, the calendar and session log, and Rhythm on a wide window.
- [`05-settings.png`](./05-settings.png) shows the section list, two sections, and the split view on an open foldable.
- [`06-adaptive-layouts.png`](./06-adaptive-layouts.png) shows the side-by-side layout on iPad and an open foldable, and the tabletop layout on a half-open foldable.
- [`07-android.png`](./07-android.png) shows the Android build on a folded and an open Pixel Fold.

The captures come from an iPhone 18 Pro Max, an iPhone Duo, an iPad Pro 13-inch, and a Pixel 10 Pro Fold at about 2 PM, so the sky behind Today shows midday. The sits behind Rhythm and the earlier sits on Today’s day line are five weeks of sample history, loaded into the device database so the score, bands, and log are full. Onboarding, the sit, the sheets, and Settings came from driving the app.

When a surface changes, recapture it with the `verify-moss` skill and rebuild the board that holds it.
