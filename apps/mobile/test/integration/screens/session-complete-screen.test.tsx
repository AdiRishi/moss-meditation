import { fireEvent, waitFor } from "@testing-library/react-native";

import type { CompletedSession } from "@/domain/meditation";
import { SessionCompleteScreen } from "@/screens/session-complete-screen";

import { expectedWallClockTime } from "../../helpers/date-time";
import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import { renderMeditationScreen } from "../../helpers/render-meditation-screen";

const mockReplace = jest.fn();
const mockStop = jest.fn(async () => undefined);

jest.mock("expo-router", () => ({
  Redirect: () => null,
  useLocalSearchParams: () => ({ id: "completed-session" }),
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock("@/hooks/use-completion-sounds", () => ({
  useCompletionSounds: () => ({
    play: jest.fn(async () => undefined),
    playingSound: null,
    stop: mockStop,
  }),
}));

function completedSession(): CompletedSession {
  const completedAtMs = new Date(2026, 6, 13, 7, 10).getTime();
  return {
    id: "completed-session",
    startedAtMs: completedAtMs - 10 * 60_000,
    completedAtMs,
    localDate: "2026-07-13",
    timezoneOffsetMinutes: new Date(completedAtMs).getTimezoneOffset(),
    durationMs: 10 * 60_000,
    completionSound: "soft-chime",
    feeling: null,
    acknowledgedAtMs: null,
  };
}

function travelledSession(): CompletedSession {
  const completedAtMs = Date.UTC(2026, 6, 13, 0, 10);
  return {
    ...completedSession(),
    startedAtMs: completedAtMs - 10 * 60_000,
    completedAtMs,
    timezoneOffsetMinutes: -600,
  };
}

describe("SessionCompleteScreen", () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockStop.mockClear();
  });

  it("persists an optional feeling and acknowledges the completed session", async () => {
    const store = new InMemoryMeditationStore({ completedSessions: [completedSession()] });
    const { getByText } = await renderMeditationScreen(<SessionCompleteScreen />, { store });

    await waitFor(() => getByText("You sat for 10 minutes."));
    await fireEvent.press(getByText("Calm"));
    await waitFor(async () => {
      await expect(store.listCompletedSessions()).resolves.toEqual([
        expect.objectContaining({ id: "completed-session", feeling: "calm" }),
      ]);
    });

    await fireEvent.press(getByText("Done"));
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith({ pathname: "/(tabs)/today", params: { returning: "1" } }),
    );
    await expect(store.listCompletedSessions()).resolves.toEqual([
      expect.objectContaining({ id: "completed-session", acknowledgedAtMs: expect.any(Number) }),
    ]);
    expect(mockStop).toHaveBeenCalled();
  });

  it("keeps a selected feeling when it is pressed again", async () => {
    const store = new InMemoryMeditationStore({ completedSessions: [completedSession()] });
    const { getByText } = await renderMeditationScreen(<SessionCompleteScreen />, { store });

    await waitFor(() => getByText("You sat for 10 minutes."));
    await fireEvent.press(getByText("Calm"));
    await waitFor(async () => {
      await expect(store.listCompletedSessions()).resolves.toEqual([
        expect.objectContaining({ id: "completed-session", feeling: "calm" }),
      ]);
    });

    await fireEvent.press(getByText("Calm"));
    await waitFor(async () => {
      await expect(store.listCompletedSessions()).resolves.toEqual([
        expect.objectContaining({ id: "completed-session", feeling: "calm" }),
      ]);
    });
  });

  it("places the sit against the morning anchor it began near", async () => {
    const store = new InMemoryMeditationStore({ completedSessions: [completedSession()] });
    const { getByText } = await renderMeditationScreen(<SessionCompleteScreen />, { store });

    await waitFor(() =>
      expect(getByText(`Began at ${expectedWallClockTime(7, 0)}, right on your morning anchor.`)).toBeOnTheScreen(),
    );
  });

  it("reads the start time in the time zone where the sit happened", async () => {
    const store = new InMemoryMeditationStore({ completedSessions: [travelledSession()] });
    const { getByText } = await renderMeditationScreen(<SessionCompleteScreen />, { store });

    await waitFor(() =>
      expect(getByText(`Began at ${expectedWallClockTime(10, 0)}, 3 h after your morning anchor.`)).toBeOnTheScreen(),
    );
  });
});
