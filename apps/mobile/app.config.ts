import assetPlugin from "expo-asset/plugin";
import audioPlugin from "expo-audio/plugin";
import buildPropertiesPlugin from "expo-build-properties/plugin";
import devClientPlugin from "expo-dev-client/plugin";
import fontPlugin from "expo-font/plugin";
import imagePlugin from "expo-image/plugin";
import navigationBarPlugin from "expo-navigation-bar/plugin";
import notificationsPlugin from "expo-notifications/plugin";
import routerPlugin from "expo-router/plugin";
import splashScreenPlugin from "expo-splash-screen/plugin";
import sqlitePlugin from "expo-sqlite/plugin";
import statusBarPlugin from "expo-status-bar/plugin";
import type { ExpoConfig } from "expo/config";

import packageJson from "./package.json";

const APP_NAME = "Moss";
const BUNDLE_ID = "com.arsoftware.moss";
const SCHEME = "moss";

// Each variant has its own bundle identifier and scheme, so development,
// preview, and store builds can be installed side by side on one device.
// eas.json sets APP_VARIANT for each build profile.
const VARIANTS = {
  development: { nameSuffix: " (Dev)", idSuffix: ".dev", schemeSuffix: "dev" },
  preview: { nameSuffix: " (Preview)", idSuffix: ".preview", schemeSuffix: "preview" },
  production: { nameSuffix: "", idSuffix: "", schemeSuffix: "" },
};

const isVariant = (name: string): name is keyof typeof VARIANTS => Object.hasOwn(VARIANTS, name);

const variantName = process.env.APP_VARIANT || "development";
if (!isVariant(variantName)) {
  throw new Error(`APP_VARIANT must be one of ${Object.keys(VARIANTS).join(", ")}. Got "${variantName}".`);
}
const variant = VARIANTS[variantName];
const bundleIdentifier = `${BUNDLE_ID}${variant.idSuffix}`;

const GEIST = "./node_modules/@expo-google-fonts/geist";
const NEWSREADER = "./node_modules/@expo-google-fonts/newsreader";

export default (): ExpoConfig => ({
  name: `${APP_NAME}${variant.nameSuffix}`,
  slug: "moss-meditation",
  owner: "ar-software",
  version: packageJson.version,
  platforms: ["ios", "android"],
  // Android tablets and foldables rotate freely. iOS narrows this per idiom below.
  orientation: "default",
  icon: "./assets/images/icon.png",
  scheme: `${SCHEME}${variant.schemeSuffix}`,
  userInterfaceStyle: "automatic",
  ios: {
    icon: "./assets/expo.icon",
    bundleIdentifier,
    supportsTablet: true,
    infoPlist: {
      // Without this, App Store Connect asks an export-compliance question
      // before every TestFlight build can be distributed.
      ITSAppUsesNonExemptEncryption: false,
      // iPhone stays upright. iPad, and any resizable window that ignores this
      // preference, can turn.
      UISupportedInterfaceOrientations: ["UIInterfaceOrientationPortrait"],
      "UISupportedInterfaceOrientations~ipad": [
        "UIInterfaceOrientationPortrait",
        "UIInterfaceOrientationPortraitUpsideDown",
        "UIInterfaceOrientationLandscapeLeft",
        "UIInterfaceOrientationLandscapeRight",
      ],
    },
    privacyManifests: {
      // React Native reads and writes UserDefaults, which Apple requires apps to declare.
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
      ],
    },
  },
  android: {
    package: bundleIdentifier,
    adaptiveIcon: {
      backgroundColor: "#F0EFF1",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    softwareKeyboardLayoutMode: "resize",
    predictiveBackGestureEnabled: false,
    blockedPermissions: ["com.google.android.gms.permission.AD_ID"],
    permissions: ["android.permission.MODIFY_AUDIO_SETTINGS", "android.permission.SCHEDULE_EXACT_ALARM"],
  },
  plugins: [
    routerPlugin(),
    splashScreenPlugin({
      backgroundColor: "#F0EFF1",
      image: "./assets/images/splash-icon.png",
      imageWidth: 104,
      dark: {
        backgroundColor: "#0C0F17",
        image: "./assets/images/splash-icon-dark.png",
      },
    }),
    // The floating tools button covers on-screen controls. The dev menu still
    // opens with a shake, Ctrl+D, or "m" in the Metro terminal.
    devClientPlugin({ toolsButton: false }),
    buildPropertiesPlugin({
      android: { usePrecompiledHeaders: true },
      ios: { useFrameworks: "static", usePrecompiledModules: true },
    }),
    navigationBarPlugin({ enforceContrast: false }),
    fontPlugin({
      android: {
        fonts: [
          {
            fontFamily: "Geist",
            fontDefinitions: [
              { path: `${GEIST}/400Regular/Geist_400Regular.ttf`, weight: 400 },
              { path: `${GEIST}/500Medium/Geist_500Medium.ttf`, weight: 500 },
              { path: `${GEIST}/600SemiBold/Geist_600SemiBold.ttf`, weight: 600 },
            ],
          },
          {
            fontFamily: "Newsreader",
            fontDefinitions: [
              { path: `${NEWSREADER}/300Light/Newsreader_300Light.ttf`, weight: 300 },
              {
                path: `${NEWSREADER}/300Light_Italic/Newsreader_300Light_Italic.ttf`,
                weight: 300,
                style: "italic",
              },
              { path: `${NEWSREADER}/400Regular/Newsreader_400Regular.ttf`, weight: 400 },
              {
                path: `${NEWSREADER}/400Regular_Italic/Newsreader_400Regular_Italic.ttf`,
                weight: 400,
                style: "italic",
              },
            ],
          },
        ],
      },
      ios: {
        fonts: [
          `${GEIST}/400Regular/Geist_400Regular.ttf`,
          `${GEIST}/500Medium/Geist_500Medium.ttf`,
          `${GEIST}/600SemiBold/Geist_600SemiBold.ttf`,
          `${NEWSREADER}/300Light/Newsreader_300Light.ttf`,
          `${NEWSREADER}/300Light_Italic/Newsreader_300Light_Italic.ttf`,
          `${NEWSREADER}/400Regular/Newsreader_400Regular.ttf`,
          `${NEWSREADER}/400Regular_Italic/Newsreader_400Regular_Italic.ttf`,
        ],
      },
    }),
    imagePlugin(),
    statusBarPlugin(),
    notificationsPlugin({
      sounds: ["./assets/sounds/soft_chime.wav", "./assets/sounds/low_bowl.wav", "./assets/sounds/wood_tone.wav"],
    }),
    sqlitePlugin(),
    audioPlugin({
      microphonePermission: false,
      recordAudioAndroid: false,
      enableBackgroundPlayback: false,
    }),
    [
      "@react-native-community/datetimepicker",
      {
        android: {
          timePicker: {
            background: { light: "#F9F8FB", dark: "#131724" },
            headerBackground: { light: "#1A1F2E", dark: "#232838" },
            numbersBackgroundColor: { light: "#F9F8FB", dark: "#131724" },
            numbersSelectorColor: { light: "#DCDDE4", dark: "#343A4D" },
            numbersTextColor: { light: "#1A1F2E", dark: "#ECE8E0" },
            numbersInnerTextColor: { light: "#4A5163", dark: "#AAB0BE" },
          },
        },
      },
    ],
    assetPlugin(),
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
    autolinkingModuleResolution: true,
  },
  extra: {
    eas: {
      projectId: "328ecc04-e05a-47c5-98f7-366663efa9c3",
    },
  },
});
