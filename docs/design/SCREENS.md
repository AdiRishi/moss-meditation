# Moss Screen System

> **Current specification.** The approved prototype at [`prototype/index.html`](./prototype/index.html) is the canonical visual reference for these screens. The boards in `screens/` predate the visual overhaul and are superseded. Copy may tighten during implementation, but the structure and behaviour below should remain stable.

Moss has three tabs: **Today**, **Rhythm**, and **Settings**. Today, a sit, and the arrival share one stage, with the tabs hidden while sitting. Every screen works stacked on a phone, side by side on a wide window or an open foldable, and in tabletop posture on a half-open foldable. [`BRAND.md`](./BRAND.md) defines the three layouts.

## Launch

The living horizon at the current hour with the word "Moss" in the lens numeral style. It fades into onboarding or Today once local data is ready.

## Onboarding

Four steps share one sky. The horizon eases to a new height on each step instead of the sky changing. Each step has a row of four progress dots, **Continue**, and from the second step **Back**.

### 1. Welcome

"A quiet rhythm for daily practice." above "Moss keeps the time, so you can let go of it." A small lens on the horizon shows what the app is about.

### 2. Days

"Which days will you sit?" Weekday chips, Monday first, with at least one day kept. A summary such as "Weekdays" or "Monday to Saturday" follows the chips.

### 3. Anchors

"When in the day?" A morning anchor and an evening anchor, each with a switch and a time. Anchors are times to aim near, not appointments.

### 4. Signals

"How should Moss reach you?" Three completion sounds as chips that each play a preview, a switch for the sound when the screen is locked, and a switch for reminders before each anchor. **Start practising** asks for notification permission only when one of the switches is on, then opens Today.

## Today

The date as an eyebrow, a headline about the day, such as "Evening sit in 8 minutes" or "A rest day. Sit if you like", and the day line with today's anchors and sits.

The lens holds the length of the next sit. Set it by dialling the rim, by the presets 5, 10, 15, 20, and 30, or by the one-minute steps on either side of them. The length runs from 1 to 60 minutes. The sound row names the completion sound, previews it, and opens the sound choices.

Touch and hold the centre of the lens. The caption reads "Breathe in", then "Let go" after one full breath. Letting go opens the lens into the sit. Letting go early, or sliding out to the rim, lets the ring fall back, and touching again finishes the breath from where it fell. Screen readers activate the lens instead, and adjust its length with increment and decrement.

- **Stacked:** heading, lens, then the presets and sound row. The sound choices open in a sheet.
- **Side by side:** heading and this week beside the lens and its controls. The sound choices open inline.
- **Tabletop:** heading and anchor rows beside the lens on the upright half. The presets, sound row, and a hold pad sit on the flat half, so a thumb can begin the sit without reaching up.

## Sit

The sit, and the arrival after it, play out on Today's stage. The tab bar hides and the lens stays where it was. The sanctuary fills the screen and the remaining time sits in the lens. The only words are "Silent until the soft chime", or the chosen sound, and **Pause**. Controls fade to 38% after 4.5 seconds without a touch, and return on any touch.

- **Paused:** "Paused", with **End** and **Resume**. The breathing light dims.
- **Ending:** in the final 8 seconds the line becomes "Gently returning." and light rises from below.
- **Ending early:** **End**, or the back gesture, opens "End this sit?". A sit of a minute or more is saved as its whole minutes. A shorter one is not saved, and Today returns with the lens closing.

## Arrival

The sound plays once and a ripple spreads from the light. After a pause, "Welcome back." returns with "You sat for 10 minutes." and where the sit began against its anchor, such as "Began at 7:04 AM, 4 minutes after your morning anchor." A sit away from both anchors "counts all the same".

"How do you feel?" offers optional feeling chips. Tapping the chosen chip again clears it. **Done** closes the lens back into Today.

## Rhythm

"You sat on 5 of 6 planned days this week." with a **Week** and **Month** switch, a sentence about the sits, the minutes, and how close each anchor runs, and a strip of days with minutes stacked by anchor. Selecting a day shows its sits below the strip. Days that pass without a sit stay open, never missed or failed.

- **Stacked:** a row, "Calendar and session log", opens the month calendar and the log on their own page at the selected day.
- **Side by side and tabletop:** the calendar and the log sit beside the score, or on the flat half.

## Settings

A list of six sections, each with a one-line summary of its current value:

- **Schedule and anchor times:** planned days and both anchors.
- **Alerts and reminders:** the completion sound when the screen is locked, reminders, the lead time, quiet hours, and a preview of the reminder. Permission and sound limits show as plain banners.
- **Completion sound:** the three sounds, each with a preview.
- **Appearance:** System, Light, or Dark, and reduced motion.
- **Privacy:** what stays on the device, and **Delete all Moss data**.
- **About:** what Moss is for, the version, and the typefaces.

Every change saves at once. On a phone each section opens on its own page. On a wide window or in tabletop posture, the selected section shows beside the list.

## System states

Every data-bearing screen defines loading, empty, and error states. They use plain language, keep the primary action where possible, and never blame the person for a day without practice. A local data error offers **Try again** and **Delete all Moss data**.
