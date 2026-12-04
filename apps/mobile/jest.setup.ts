import { mockHinge } from "./test/helpers/mock-hinge";

// This file is intentionally limited to platform-level test doubles: native modules,
// animation runtimes, and design-system primitives that cannot run inside Jest.
// Feature-specific behavior, such as Expo Router navigation or native tabs, belongs
// in the test or harness that needs it so each test keeps its assumptions visible.

jest.mock("expo-router/react-navigation", () => {
  const React = require("react");

  return {
    DarkTheme: {
      colors: {},
    },
    DefaultTheme: {
      colors: {},
    },
    HeaderShownContext: React.createContext(false),
    ThemeProvider: ({ children }: { children?: React.ReactNode }) => children,
    useIsFocused: jest.fn(() => true),
  };
});

// Tests default to a device with no hinge (`null`). `setMockHinge` simulates
// any hinge state and fold.
jest.mock("expo-hinge", () => ({
  isAvailable: () => mockHinge.get() !== null,
  getHinge: mockHinge.get,
  addHingeListener: (listener: () => void) => ({ remove: mockHinge.subscribe(listener) }),
}));

jest.mock("expo-symbols", () => {
  const React = require("react");
  const { Text } = require("react-native");

  return {
    SymbolView: ({ name }: { name: { ios?: string; android?: string; web?: string } }) =>
      React.createElement(
        Text,
        { accessibilityElementsHidden: true },
        name.ios ?? name.android ?? name.web ?? "symbol",
      ),
  };
});

jest.mock("expo-notifications", () => ({
  AndroidImportance: { DEFAULT: 5 },
  IosAuthorizationStatus: { PROVISIONAL: 3, EPHEMERAL: 4 },
  SchedulableTriggerInputTypes: { WEEKLY: "weekly", DATE: "date" },
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  cancelScheduledNotificationAsync: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ status: "undetermined", granted: false })),
  requestPermissionsAsync: jest.fn(async () => ({ status: "denied", granted: false })),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
  useLastNotificationResponse: jest.fn(() => null),
}));

jest.mock("heroui-native", () => {
  const React = require("react");
  const { Pressable } = require("react-native");
  const actual = jest.requireActual("heroui-native");
  const themeColors: Record<string, string> = {
    accent: "#d9412e",
    "accent-foreground": "#ffffff",
    "accent-soft": "#fee2e2",
    background: "#f7f8fa",
    border: "#e2e8f0",
    danger: "#dc2626",
    foreground: "#111827",
    muted: "#6b7280",
    surface: "#ffffff",
    success: "#16a34a",
    warning: "#d97706",
  };

  // The real switch reads animation settings from `HeroUINativeProvider` and
  // the theme name from Uniwind, neither of which exists under Jest.
  const Switch = Object.assign(
    ({
      isSelected,
      isDisabled,
      onSelectedChange,
      ...props
    }: {
      isSelected?: boolean;
      isDisabled?: boolean;
      onSelectedChange?: (isSelected: boolean) => void;
    }) =>
      React.createElement(Pressable, {
        ...props,
        accessibilityRole: "switch",
        accessibilityState: { checked: Boolean(isSelected), disabled: Boolean(isDisabled) },
        disabled: Boolean(isDisabled),
        onPress: () => onSelectedChange?.(!isSelected),
      }),
    { Thumb: () => null },
  );

  function HeroUINativeProvider({ children }: { children?: React.ReactNode }) {
    return React.createElement(React.Fragment, null, children);
  }

  return {
    ...actual,
    HeroUINativeProvider,
    Switch,
    useThemeColor: (token: string | string[]) =>
      Array.isArray(token) ? token.map((item) => themeColors[item] ?? "#111827") : (themeColors[token] ?? "#111827"),
  };
});

// Gesture Handler 3 asks Worklets for the UI runtime when it loads. Jest runs
// the web build of Worklets, which has no UI runtime and throws.
jest.mock("react-native-worklets", () => ({
  __esModule: true,
  ...jest.requireActual("react-native-worklets"),
  getUIRuntimeHolder: () => ({}),
}));

// Reanimated's web frame callbacks keep running on timers after a test ends
// and throw when they unregister. The shader clock is their only user.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  ...jest.requireActual("react-native-reanimated"),
  useFrameCallback: () => ({ setActive: () => undefined, isActive: false, callbackId: -1 }),
}));

// Skia's own mock renders `Canvas` as a plain View and `useCanvasRef` as
// `{ current: 0 }`, so a canvas ref has no `redraw()`.
jest.mock("@shopify/react-native-skia/lib/module/mock", () => {
  const React = require("react");
  const { Mock } = jest.requireActual("@shopify/react-native-skia/lib/module/mock");

  return {
    Mock: (canvasKit: unknown) => ({
      ...Mock(canvasKit),
      Canvas: ({ ref, ...props }: { ref?: React.Ref<{ redraw: () => void }> }) => {
        React.useImperativeHandle(ref, () => ({ redraw: () => undefined }));
        return React.createElement(require("react-native").View, props);
      },
      useCanvasRef: () => React.useRef(null),
    }),
  };
});
