import { act } from "@testing-library/react-native";

import { DEFAULT_PREFERENCES, type ActiveSession } from "@/domain/meditation";
import { useMeditation } from "@/providers/meditation-provider";
import { LaunchScreen } from "@/screens/launch-screen";

import { renderWithSafeArea } from "../../helpers/render-meditation-screen";

const mockRedirect = jest.fn((_props: { href: unknown }) => null);

jest.mock("expo-router", () => ({
  Redirect: (props: { href: unknown }) => mockRedirect(props),
}));

jest.mock("@/providers/meditation-provider", () => ({
  useMeditation: jest.fn(),
  useReducedMotionPreference: () => false,
}));

const mockedUseMeditation = jest.mocked(useMeditation);

describe("LaunchScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the brand moment before routing a returning person", async () => {
    mockedUseMeditation.mockReturnValue({
      activeSession: null,
      isReady: true,
      pendingCompletion: null,
      preferences: { ...DEFAULT_PREFERENCES, onboardingCompleted: true, onboardingStep: "complete" },
      reducedMotion: false,
    } as ReturnType<typeof useMeditation>);

    const screen = await renderWithSafeArea(<LaunchScreen />);

    expect(screen.getByText("Moss")).toBeOnTheScreen();
    expect(screen.getByText(/A quiet rhythm/)).toBeOnTheScreen();
    expect(mockRedirect).not.toHaveBeenCalled();

    await act(() => jest.advanceTimersByTime(1_100));

    expect(mockRedirect).toHaveBeenCalledWith({ href: "/(tabs)/today" });
  });

  it("returns straight to a sit in progress", async () => {
    const startedAtMs = new Date(2026, 11, 4, 7, 0).getTime();
    const activeSession: ActiveSession = {
      id: "sit-in-progress",
      plannedDurationMs: 10 * 60_000,
      startedAtMs,
      accumulatedActiveMs: 0,
      resumedAtMs: startedAtMs,
      status: "running",
      completionSound: "soft-chime",
      completionLocalDate: "2026-12-04",
      completionTimezoneOffsetMinutes: new Date(startedAtMs).getTimezoneOffset(),
    };
    mockedUseMeditation.mockReturnValue({
      activeSession,
      isReady: true,
      pendingCompletion: null,
      preferences: { ...DEFAULT_PREFERENCES, onboardingCompleted: true, onboardingStep: "complete" },
      reducedMotion: false,
    } as ReturnType<typeof useMeditation>);

    const screen = await renderWithSafeArea(<LaunchScreen />);

    expect(screen.queryByText("Moss")).not.toBeOnTheScreen();
    expect(mockRedirect).toHaveBeenCalledWith({ href: "/(tabs)/today" });
  });
});
