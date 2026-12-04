import { act, fireEvent, waitFor } from "@testing-library/react-native";

import type { CompletedSession } from "@/domain/meditation";
import { TodayScreen } from "@/screens/today-screen";

import { completedSit } from "../../helpers/completed-sit";
import { expectedWallClockTime } from "../../helpers/date-time";
import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import { renderMeditationScreen } from "../../helpers/render-meditation-screen";

const mockStop = jest.fn(async () => undefined);

jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn(async () => undefined),
  deactivateKeepAwake: jest.fn(async () => undefined),
}));

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void | (() => void)) => require("react").useEffect(effect, [effect]),
}));

jest.mock("@/hooks/use-completion-sounds", () => ({
  useCompletionSounds: () => ({ play: jest.fn(async () => undefined), stop: mockStop }),
}));

const RETURN_MS = 2_000;

/** A ten-minute morning sit that has not been acknowledged yet. */
function unacknowledgedSit(overrides: Partial<CompletedSession> = {}) {
  return completedSit("2026-07-13", { hour: 7, minute: 0 }, 10, { acknowledgedAtMs: null, ...overrides });
}

async function renderArrival(session: CompletedSession) {
  const store = new InMemoryMeditationStore({ completedSessions: [session] });
  const screen = await renderMeditationScreen(<TodayScreen />, { store });
  await waitFor(() => expect(screen.getByText("You sat for 10 minutes.")).toBeOnTheScreen());
  return { ...screen, store };
}

describe("The arrival on Today", () => {
  beforeEach(() => {
    mockStop.mockClear();
  });

  it("keeps an optional feeling and returns to the lens when done", async () => {
    const { findByText, getByText, store } = await renderArrival(unacknowledgedSit());

    await fireEvent.press(getByText("Calm"));
    await waitFor(async () => {
      await expect(store.listCompletedSessions()).resolves.toEqual([
        expect.objectContaining({ id: unacknowledgedSit().id, feeling: "calm" }),
      ]);
    });
    jest.useFakeTimers();
    await fireEvent.press(getByText("Done"));
    await act(async () => {
      jest.advanceTimersByTime(RETURN_MS);
    });
    jest.useRealTimers();

    expect(await findByText("Touch and hold to begin")).toBeOnTheScreen();
    expect(mockStop).toHaveBeenCalled();
    await expect(store.listCompletedSessions()).resolves.toEqual([
      expect.objectContaining({ id: unacknowledgedSit().id, acknowledgedAtMs: expect.any(Number) }),
    ]);
  });

  it("clears the feeling when it is pressed again", async () => {
    const { getByText, store } = await renderArrival(unacknowledgedSit({ feeling: "calm" }));

    await fireEvent.press(getByText("Calm"));

    await waitFor(async () => {
      await expect(store.listCompletedSessions()).resolves.toEqual([
        expect.objectContaining({ id: unacknowledgedSit().id, feeling: null }),
      ]);
    });
  });

  it("places the sit against the morning anchor it began near", async () => {
    const { getByText } = await renderArrival(unacknowledgedSit());

    expect(getByText(`Began at ${expectedWallClockTime(7, 0)}, right on your morning anchor.`)).toBeOnTheScreen();
  });

  it("reads the start time in the time zone where the sit happened", async () => {
    const completedAtMs = Date.UTC(2026, 6, 13, 0, 10);
    const { getByText } = await renderArrival(
      unacknowledgedSit({ startedAtMs: completedAtMs - 10 * 60_000, completedAtMs, timezoneOffsetMinutes: -600 }),
    );

    expect(getByText(`Began at ${expectedWallClockTime(10, 0)}, 3 h after your morning anchor.`)).toBeOnTheScreen();
  });
});
