import { test as base, type MobilePlatform } from "@e2e-dev/mobile";
import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const mobileRoot = resolve(import.meta.dirname, "../..");
const bundleId = process.env.E2E_BUNDLE_ID ?? "com.arsoftware.moss.dev";
const isRelease = process.env.E2E_RELEASE === "1";
const metroPort = Number(process.env.RCT_METRO_PORT ?? 8081);
const appSlug = "moss-meditation";

function getExplicitAppPath(platform: MobilePlatform): string | undefined {
  const platformPath = platform === "ios" ? process.env.E2E_IOS_APP_PATH : process.env.E2E_ANDROID_APP_PATH;
  return platformPath || process.env.E2E_APP_PATH || undefined;
}

/**
 * Extended `e2e` test with optional `E2E_APP_PATH` installation (otherwise it
 * verifies the Expo dev build is installed on the target device) and a fresh
 * install state before each test. Moss keeps every preference and session in
 * an on-device SQLite database, so `app.clearState()` is the reset between tests.
 */
export const test = base.extend<{ freshApp: undefined }, { installedApp: undefined }>({
  installedApp: [
    async ({ device }, provide) => {
      const { deviceId, deviceName, platform } = device.unstable_raw;

      const explicitAppPath = getExplicitAppPath(platform);
      if (explicitAppPath !== undefined) {
        await device.installApp(resolve(mobileRoot, explicitAppPath));
      } else if (!(await device.isAppInstalled(bundleId))) {
        const installCmd = `pnpm ${platform} --no-bundler --device ${deviceId}`;
        throw new Error(
          `App "${bundleId}" is not installed on ${deviceName} (${deviceId}). Install it with "${installCmd}", build and launch via "pnpm ${platform}", or pass E2E_APP_PATH.`,
        );
      }

      if (platform === "android" && !isRelease) {
        // On Android emulators, `localhost` points to the emulator until forwarded.
        await execFileAsync("adb", ["-s", deviceId, "reverse", `tcp:${metroPort}`, `tcp:${metroPort}`]);
      }

      await provide(undefined);
    },
    { scope: "worker", auto: true },
  ],
  app: [
    async ({ app, device, platform }, provide) => {
      if (platform !== "android" || isRelease) {
        await provide(app);
        return;
      }

      // `expo-dev-launcher` on Android ignores `--initialUrl`; open Metro via deep link.
      const devClientUrl = `exp+${appSlug}://expo-development-client/?url=${encodeURIComponent(`http://localhost:${metroPort}`)}`;
      const connectToMetro = () => device.openLink(devClientUrl);
      await provide({
        ...app,
        open: async (path) => {
          await app.open(path);
          if (path === undefined) {
            await connectToMetro();
          }
        },
        restart: async () => {
          await app.restart();
          await connectToMetro();
        },
        clearState: async () => {
          await app.clearState();
          await connectToMetro();
        },
      });
    },
    { scope: "worker" },
  ],
  freshApp: [
    async ({ app }, provide) => {
      await app.clearState();
      await provide(undefined);
    },
    { auto: true },
  ],
});
