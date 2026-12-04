# Moss Brand System

> **Current specification.** The approved prototype at [`prototype/index.html`](./prototype/index.html) is the canonical visual reference for colour, type, the living horizon, and every screen. The boards in `brand/` predate the visual overhaul. Their foundation and voice still hold, but their green palette, type scale, and components are superseded by this document and `tokens.json`.

## Foundation

**Purpose:** Make a regular meditation practice easier to begin, sustain, and return to.

**Product promise:** Support the practice without becoming the focus of it.

**Brand essence:** Presence without pressure.

**Tagline:** A quiet rhythm for daily practice.

### Personality

- Calm, never sleepy.
- Thoughtful, never precious.
- Warm, never sentimental.
- Confident, never demanding.
- Minimal, never empty.

### Voice

Use short, direct sentences. Invite rather than instruct. Acknowledge effort without judgement. Avoid urgency, productivity language, spiritual clichés, and exaggerated praise.

## Identity

The ensō is the primary symbol. Its open circle represents a practice that is alive rather than perfected: complete enough to hold the moment, open enough to begin again.

- Preserve the brush texture and open right edge.
- Use Ink on Paper for the primary mark.
- Use Paper on Twilight for the inverse mark.
- Keep clear space equal to one quarter of the symbol diameter.
- Do not rotate, redraw, outline, place in another container, or combine it with decorative effects.

## Colour

Moss has no brand hue. Light mode is ink on paper and dark mode is deep twilight. The sky behind Today, a sit, and the arrival takes its colour from the hour, so the interface around it stays neutral.

### Light: ink and paper

| Token       | Value       | Role                                            |
| ----------- | ----------- | ----------------------------------------------- |
| Paper       | `#F0EFF1`   | Canvas, splash, and adaptive icon background    |
| Surface     | `#F9F8FB`   | Raised surfaces and fields                      |
| Ink         | `#1A1F2E`   | Primary text, the primary action, and selection |
| Snow        | `#F7F6F4`   | Text on the primary action                      |
| Muted       | `#4A5163`   | Secondary text                                  |
| Faint       | `#7A8192`   | Tertiary text and chart axes                    |
| Line        | Ink at 16%  | Borders and tracks                              |
| Line soft   | Ink at 8%   | Separators                                      |
| Fill        | Ink at 5.5% | Chips, steppers, and quiet buttons              |
| Fill strong | Ink at 10%  | Pressed rows and the selected settings row      |

### Dark: deep twilight

| Token         | Value        | Role                                            |
| ------------- | ------------ | ----------------------------------------------- |
| Twilight      | `#0C0F17`    | Canvas, splash, and adaptive icon background    |
| Surface       | `#131724`    | Raised surfaces and fields                      |
| Moonlit paper | `#ECE8E0`    | Primary text, the primary action, and selection |
| Muted         | `#AAB0BE`    | Secondary text                                  |
| Faint         | `#747B8C`    | Tertiary text and chart axes                    |
| Line          | Paper at 18% | Borders and tracks                              |
| Line soft     | Paper at 9%  | Separators                                      |
| Fill          | Paper at 7%  | Chips, steppers, and quiet buttons              |
| Fill strong   | Paper at 13% | Pressed rows and the selected settings row      |

Dark mode is a night of its own, not light mode dimmed. Never produce it by darkening the light palette.

### Time of day

| Token | Light     | Dark      | Role                            |
| ----- | --------- | --------- | ------------------------------- |
| Dawn  | `#C26F2A` | `#F0B074` | The morning anchor and its sits |
| Dusk  | `#4D53A4` | `#A5AAF4` | The evening anchor and its sits |

Each has a soft variant at about 15% opacity for fills behind its colour. Dawn and dusk mark only the time of day. They never mean success, warning, or state. Danger is `#A4463C` in light and `#E59A8F` in dark, and appears only on the delete action.

The app uses no green. A finished sit shows as a closed ring and a filled day, not as a colour.

## Typography

Moss pairs **Geist** with **Newsreader**. Both are available through Google Fonts under the SIL Open Font License 1.1 and ship embedded in the app.

- **Geist** Regular, Medium, and Semibold set body copy, labels, controls, and data.
- **Newsreader Light** sets the lens numeral and the sit timer.
- **Newsreader Regular** sets screen statements and headings.
- **Newsreader Italic** is the reflective voice. Use it for at most one line per screen, such as "Gently returning." or "Welcome back.". Never use italic for labels, data, or controls.

Every text style uses lining, tabular numerals, so times and counts never shift as they change.

### Scale

| Style      | Size / line height      | Face               | Use                                  |
| ---------- | ----------------------- | ------------------ | ------------------------------------ |
| Numeral    | 88 / 80, 104 / 94 at lg | Newsreader Light   | The length of a sit inside the lens  |
| Timer      | 62 / 62, 74 / 74 at lg  | Newsreader Light   | Remaining time during a sit          |
| H1         | 33 / 37                 | Newsreader Regular | The statement at the top of a screen |
| Title      | 30 / 36                 | Newsreader Regular | A tab's title, such as Rhythm        |
| H2         | 25 / 30                 | Newsreader Regular | Section and panel headings           |
| Figure     | 23 / 29                 | Newsreader Regular | Numbers in a score or a readout      |
| Reflection | 19 / 26                 | Newsreader Italic  | One reflective line per screen       |
| Body       | 16 / 24                 | Geist Regular      | Reading text                         |
| Support    | 14 / 21                 | Geist Regular      | Explanations under a heading         |
| Small      | 14 / 20                 | Geist Regular      | Rows and supporting content          |
| Eyebrow    | 13 / 18                 | Geist Medium       | The date and section eyebrows        |
| Caption    | 12 / 16                 | Geist Regular      | Timestamps and tertiary detail       |
| Axis       | 10.5 / 14               | Geist Regular      | Chart axes and calendar weekdays     |

## Layout

- Build on an 8-point spacing rhythm. Gutters are 24 points on a phone, 20 points in a pane of a medium split, and 32 points on a window at least 840 points wide.
- Give each screen one focal point. On Today and during a sit it is the lens.
- Keep the primary action within thumb reach. The minimum touch target is 44 by 44 points.

### Adaptive layout

Every screen works in three layouts, chosen by `useAdaptiveLayout()`:

- **Stacked**, for phones, closed foldables, and tablets held tall: one column. On a window 600 points or wider the column is centred and capped, 560 points on Today and 640 on Rhythm and Settings, and the lens grows to 320.
- **Side by side**, for windows at least 600 points wide and no more than 1.25 times as tall as wide: two columns. At 840 points the columns gain more room and the lens grows.
- **Tabletop**, for a half-open foldable whose hinge runs across the window: the words and the lens on the upright half, and the controls on the flat half, the deck.

### Shape and depth

- Radii: small 8, control 12, card 20, sheet 28, and full pill.
- Separate surfaces with tone and one-pixel lines before shadows.
- Glass surfaces, such as sheets and the deck, sit over the sky at 80 to 97% opacity.

## Components

- **Living horizon:** one SkSL shader draws the sky, the water, a far shore, the sun or moon, high cloud, and stars at the current hour. Nine keyframes per theme set its colours, so dawn is amber and dusk is indigo without any tinted chrome. It fills Today, a sit, the arrival, onboarding, and launch. Rhythm and Settings show it behind a 62% veil. The shader renders at half resolution and redraws at 30 frames a second.
- **Optical lens:** a glass circle over the horizon that refracts it. On Today, its ring of 60 ticks shows the sit's length from 1 to 60 minutes. Dial the rim to change the length, or hold the centre for one breath to begin. During a sit the arc shows elapsed time and the timer sits inside.
- **Sanctuary:** the deep field inside the lens. Opening the lens fills the screen with it, and that opening is the only transition from Today into a sit.
- **Breathing light:** one soft light in the sanctuary that breathes on a 10.5-second cycle, 40% in and 60% out. It dims while a sit is paused.
- **Day line:** the hours from 5 AM to 11 PM, with each anchor marked in dawn or dusk and each sit placed where it began.
- **Rhythm score:** the planned days sat, a strip of days with minutes stacked by anchor, and the typical drift from each anchor.
- **Primary action:** an Ink fill with a Snow label in light, and a Moonlit paper fill with a Twilight label in dark, as a full pill.
- **Quiet action:** a Fill background with an Ink label.
- **Sheets:** a glass sheet that rises from the bottom with a title, a sentence, and at most two actions.
- **Navigation:** three native tabs, Today, Rhythm, and Settings. They become a sidebar on iPad.

## Motion

Motion should feel like breath, never spectacle.

| Moment                     | Duration                |
| -------------------------- | ----------------------- |
| Press in and out           | 110 ms and 130 ms       |
| Hold to begin              | 2.6 s, one breath in    |
| Lens opening into a sit    | 2.8 s, or 0.5 s reduced |
| Lens closing back to Today | 2.0 s, or 0.4 s reduced |
| Gentle ending of a sit     | The final 8 s           |
| Words returning on arrival | After 3.2 s             |
| Breath                     | 10.5 s cycle            |
| Sheet rising               | 450 ms                  |

- Ease in and out for movement, and ease out for anything that answers a touch.
- Avoid bounce, overshoot, parallax, and decorative loops.
- The sky drifts like weather. Water light and cloud move slowly, and the shore never moves.
- Reduced motion, from the system or the in-app setting, stops the sky's drift and the breath, removes the ripples under a held lens, and shortens the lens transitions to brief fades.

## Sound and Haptics

- Sessions remain silent until completion.
- The completion sound should be soft, brief, and low in perceived urgency.
- Never use an alarm pattern, repeated alert, or sharp high-frequency attack.
- Haptics are light and rare: the start of a hold on the lens, the moment one full breath has passed, the arrival sound, and choosing a feeling.
- Reminder sounds follow system settings and should not attempt to command attention.

## Accessibility

- Meet WCAG AA contrast for text and essential controls.
- Keep body text at 16 points by default.
- Support Dynamic Type without clipping or overlapping. The lens numeral and timer stay on one line and grow at most 1.2 times, and the words in a lens smaller than 240 points shrink with it.
- Give every control a clear accessibility label and state.
- Do not communicate progress or completion through colour alone.
- Provide reduced-motion behaviour and a fully usable silent experience.
