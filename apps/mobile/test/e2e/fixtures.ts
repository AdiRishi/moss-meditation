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
      // The `__expo_disable_*` params keep the launcher onboarding, the Tools button,
      // and the dev menu from covering the app. The link must start the app: one sent
      // while the launcher is still starting is dropped.
      const devClientUrl = `exp+${appSlug}://?${new URLSearchParams({
        __expo_url: `http://localhost:${metroPort}`,
        __expo_disable_onboarding: "1",
        __expo_disable_fab: "1",
        __expo_disable_auto_launch: "1",
      })}`;
      const connectToMetro = () => device.openLink(devClientUrl);
      const { deviceId } = device.unstable_raw;
      const { stdout: sdkLevel } = await execFileAsync("adb", [
        "-s",
        deviceId,
        "shell",
        "getprop",
        "ro.build.version.sdk",
      ]);
      // Android 17 (API 37) added ACCESS_LOCAL_NETWORK. Clearing state revokes it, and the
      // dev client's prompt for it covers the app.
      const grantsLocalNetwork = Number(sdkLevel) >= 37;
      await provide({
        ...app,
        open: async (path) => {
          if (path === undefined) {
            await connectToMetro();
          } else {
            await app.open(path);
          }
        },
        restart: async () => {
          await device.closeApp();
          await connectToMetro();
        },
        clearState: async () => {
          await app.clearState();
          if (grantsLocalNetwork) {
            await execFileAsync("adb", [
              "-s",
              deviceId,
              "shell",
              "pm",
              "grant",
              bundleId,
              "android.permission.ACCESS_LOCAL_NETWORK",
            ]);
          }
          await device.closeApp();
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
