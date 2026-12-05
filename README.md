<div align="center">

<img src="./docs/design/assets/moss-app-icon.png" width="112" alt="Moss app icon" />

# Moss

**A quiet rhythm for daily practice.**

Moss is a meditation companion that supports the practice without becoming the focus of it.

</div>

![Today in Moss on light and dark, with the completion sound sheet](./docs/design/screens/02-today.png)

## Presence without pressure

Meditation asks for quiet. Most phone timers end it with an alarm.

Moss is designed around a gentler experience: choose how long you want to sit, begin with minimal ceremony, and return with a soft sound when the session is complete. Outside the session, flexible goals, subtle reminders, and thoughtful progress help a practice become regular without turning it into another obligation.

Moss is not a guided-meditation service or a content library. It is the calm structure around a person's own practice.

- **Sit without interruption.** Once a session begins, Moss asks for nothing.
- **Return gently.** Soft sound, restrained motion, and calm language replace the abrupt alarm.
- **Build a rhythm.** Flexible schedules and reminders make it easier to come back.
- **See progress without pressure.** Progress is encouraging and tangible, never punitive.

## Designed to recede

Moss's interface is warm, spacious, and purposefully quiet. The open ensō represents a practice that is alive rather than perfected: complete enough to hold the moment, open enough to begin again.

The visual system pairs an ink-and-mist foundation with a restrained moss accent, editorial Newsreader display type, clear Geist interface type, and motion that feels more like breath than spectacle.

The complete foundation lives in the repository:

- [Vision](./docs/VISION.md) — why Moss should exist and how it should feel.
- [Product](./docs/PRODUCT.md) — the core experience, boundaries, and open decisions.
- [Design system](./docs/design/README.md) — brand, screens, assets, and implementation tokens.
- [Brand specification](./docs/design/BRAND.md) — identity, colour, typography, layout, motion, sound, and voice.

## Project status

> [!NOTE]
> Moss is in active development. The complete local-first product flow is implemented, and iOS releases are packaged and submitted through EAS.

## Engineering

Moss is a TypeScript monorepo built on [expo-uniwind-starter](https://github.com/AdiRishi/expo-uniwind-starter). The app targets iOS and Android, keeps preferences and practice history in on-device SQLite, and needs no account or server connection.

| Layer     | Technology                                                |
| --------- | --------------------------------------------------------- |
| App       | Expo SDK 58, React Native 0.88, React 19.3, Expo Router   |
| Interface | HeroUI Native, Uniwind, Tailwind CSS v4, Reanimated, Skia |
| Data      | Expo SQLite, Zod, local notifications                     |
| Quality   | Strict TypeScript, Jest, e2e device tests, Oxlint, Oxfmt  |
| Workspace | pnpm catalogs, Turborepo                                  |

## Quick start

You need the Node.js version in [`.node-version`](./.node-version), the pnpm version in `package.json`, and Xcode or Android Studio.

```bash
git clone https://github.com/AdiRishi/moss-meditation.git
cd moss-meditation
pnpm bootstrap
pnpm ios          # or: pnpm android
```

`pnpm ios` builds the development variant, which installs beside the store app as "Moss (Dev)".

## Everyday commands

| Command                          | Purpose                                        |
| -------------------------------- | ---------------------------------------------- |
| `pnpm check`                     | Run lint, TypeScript, and formatting checks    |
| `pnpm test`                      | Run unit and integration tests through Turbo   |
| `pnpm test:e2e:ios`              | Run device E2E tests on an iOS simulator       |
| `pnpm fix`                       | Apply lint fixes and format with Oxfmt         |
| `pnpm build`                     | Build the public Blume site                    |
| `pnpm docs:dev`                  | Start the public Blume site locally            |
| `pnpm prebuild`                  | Regenerate the native iOS and Android projects |
| `pnpm release:prepare --dry-run` | Preview the next version and release notes     |

## Releasing iOS

Moss uses an annotated `v*` tag and `RELEASE_NOTES.md` as its release history. The interactive release command analyzes commits since the latest tag, recommends the smallest safe semantic version bump, generates user-facing notes, synchronizes the root and mobile package versions, which `app.config.ts` reads, runs repository checks, and creates the release commit and tag.

Prepare and review a release from a clean `main` branch:

```bash
pnpm release:prepare --dry-run
pnpm release:prepare
git push origin main --follow-tags
```

Release preparation never changes the `release` branch. When the release is ready to deploy, move the remote
branch to the prepared commit explicitly:

```bash
git push origin main:release
```

Use `pnpm release:prepare --offline` to prepare from conventional commits when Codex analysis is unavailable.

Pushing the release commit triggers the EAS workflow in `apps/mobile/.eas/workflows/release.yml`, which builds the production iOS app and submits it to App Store Connect. EAS owns the native iOS build number through the remote app-version source and increments it for every production build.

## Repository guide

```text
apps/mobile/                 Expo app, routes, screens, and interface components
apps/docs/                   Public website and documentation built with Blume
scripts/                     Release tooling and worktree setup
packages/typescript-config/  Shared strict TypeScript config
docs/                        Product vision, design system, and architecture decisions
```

Architecture and workflow decisions are recorded in [`docs/adr`](./docs/adr/README.md). Agents prove app changes on simulators and emulators with the [`verify-moss`](./.agents/skills/verify-moss/SKILL.md) skill.

## License

Moss is available under the [MIT License](./LICENSE).

---

<div align="center">

Made with ❤️

</div>
