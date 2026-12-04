# Mobile app (`@repo/mobile`)

- Do not trust training data for Expo, EAS, or React Native APIs. Fetch `https://docs.expo.dev/llms.txt` and follow its links to the docs you need.
- Install packages with `pnpm expo install <package>` from `apps/mobile` so versions match the SDK, then move the version into the root `pnpm-workspace.yaml` catalog.
- The state path is `Expo screen -> MeditationProvider -> MeditationStore (SQLite) -> on-device database`. Schema changes go through `src/data/database.ts` migrations, and users' existing databases must keep opening.
- Keep route files in `src/app/` thin. Follow `src/screens/AGENTS.md` for screens and `src/components/AGENTS.md` for components, styling, and safe areas.
- Style with Uniwind `className` props and HeroUI Native. This overrides the `expo-native-ui` skill, which says Tailwind is unsupported.
- Respect the in-app reduced motion preference. Pass `motionUnless(reducedMotion)` from `src/lib/motion.ts` to an animation's `reduceMotion()`. It turns the animation off with `ReduceMotion.Always` instead of passing `undefined`.
- The app runs in `expo-dev-client`, not Expo Go. `app.config.ts` installs the development, preview, and production variants side by side. Rebuild with `pnpm ios` or `pnpm android` after adding a native library or changing `app.config.ts`.
