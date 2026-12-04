# Components

## Organization

- `src/components/ui/` holds generic UI primitives, such as typography, the Moss controls in `ui/moss/`, and the living horizon in `ui/moss/sky/`.
- `src/components/screens/<screen-name>/` holds components for one screen or one group of screens.
- The top level of `src/components/` holds app-shell components, such as providers, tabs, `AdaptiveSplit`, and `ScreenScrollView`.

Prefer extracting components into files over co-locating them in screen files. Screen files in `src/screens/` should focus on data fetching, state, and composition.

## Styling

Tailwind CSS v4 is provided by Uniwind through `className` on React Native components. Theme tokens live in `src/global.css` under `@layer theme`.

Use `tailwind-variants` (`tv()`) for reusable variant-based styling. Small one-off conditional classes are fine when they stay readable.

HeroUI Native: `Card` extends `Surface`, which applies base padding. To remove default card padding, set `className="p-0"` on `<Card>` itself, not on `<Card.Body>`.

## Safe areas and layout

- `ScreenScrollView` is the scrolling body of a screen or of an `AdaptiveSplit` pane. It pads its content through `useScreenPadding()`, which reads the edges from `ScreenEdgesContext` in `screen-padding.ts` and the horizontal insets from the nearest `SafeAreaProvider`. A screen without a header above it provides `SCREEN_WITHOUT_HEADER`.
- `AdaptiveSplit` places two panes by `useAdaptiveLayout()` from `src/lib/hinge.ts`: one pane on a phone, two columns on a wide window, and two halves in tabletop posture.
- Today, a sit, and the arrival render inside `PracticeStage` (`src/components/screens/practice/`). It owns the living horizon and the full-screen frame that the lens measures itself against, and it pads its content by the safe-area insets itself. Keep the lens, the horizon, and the stage mounted across phases: each phase hook returns a `PracticeScene` for the same stage.

Do not wrap `ScreenScrollView` in `SafeAreaView` or add Uniwind safe-area utilities (`py-safe`, `pt-safe-*`, `pb-safe-*`) to its content. Do not size its content with `min-h-full`, `h-full`, or `grow`. Percentage heights and `flexGrow` resolve against the scroll frame, which on iOS includes the safe areas that `contentInsetAdjustmentBehavior` insets.

## Comments

Prefer clearer code over explanatory comments. Use short JSX section comments only to mark meaningful blocks in larger components.
