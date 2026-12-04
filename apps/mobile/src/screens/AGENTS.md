# Screens

Route files in `src/app/` stay thin and render screen modules from `src/screens/`.

Screen modules should own:

- data fetching and mutations
- screen-local state
- composition of screen-specific components
- refresh behavior, such as `useNow`, which reads the clock again when the screen gains focus

Screen-specific presentational pieces belong in `src/components/screens/<screen-name>/`.

Build each screen from `ScreenScrollView`, `AdaptiveSplit`, or `PracticeStage`, and check it stacked, side by side, and in tabletop posture. Follow `src/components/AGENTS.md` for safe-area rules.
