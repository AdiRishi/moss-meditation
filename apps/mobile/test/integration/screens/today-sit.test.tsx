import { act, fireEvent, waitFor } from "@testing-library/react-native";
import { AppState } from "react-native";

import type { ActiveSession } from "@/domain/meditation";
import { TodayScreen } from "@/screens/today-screen";

import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import { createNotifications, renderMeditationScreen } from "../../helpers/render-meditation-screen";

const mockPlay = jest.fn(async (_sound: string) => undefined);

jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn(async () => undefined),
  deactivateKeepAwake: jest.fn(async () => undefined),
}));

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void | (() => void)) => require("react").useEffect(effect, [effect]),
}));

jest.mock("@/hooks/use-completion-sounds", () => ({
  useCompletionSounds: () => ({ play: mockPlay, stop: jest.fn(async () => undefined) }),
}));

const STARTED_AT_MS = new Date(2026, 11, 4, 7, 0).getTime();
const NEAR_THE_END_MS = STARTED_AT_MS + 5 * 60_000 - 10_000;
const RETURN_MS = 2_000;

function sit(overrides: Partial<ActiveSession>): ActiveSession {
  return {
    id: "morning-sit",
    plannedDurationMs: 5 * 60_000,
    startedAtMs: STARTED_AT_MS,
    accumulatedActiveMs: 0,
    resumedAtMs: STARTED_AT_MS,
    status: "running",
    completionSound: "soft-chime",
    completionLocalDate: "2026-12-04",
    completionTimezoneOffsetMinutes: new Date(STARTED_AT_MS).getTimezoneOffset(),
    ...overrides,
  };
}

function pausedSit(activeMs: number) {
  return sit({ plannedDurationMs: 20 * 60_000, accumulatedActiveMs: activeMs, resumedAtMs: null, status: "paused" });
}

async function renderSit(activeSession: ActiveSession, notifications = createNotifications("denied")) {
  const store = new InMemoryMeditationStore({ activeSession });
  const screen = await renderMeditationScreen(<TodayScreen />, { store, notifications });
  return { ...screen, store };
}

async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe("A sit on Today", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(STARTED_AT_MS);
    mockPlay.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("counts down and arrives with the completion sound when the sit ends", async () => {
    jest.setSystemTime(NEAR_THE_END_MS);
    const { findByText, getByLabelText, store } = await renderSit(sit({}));

    expect(await findByText("Silent until the soft chime")).toBeOnTheScreen();
    expect(getByLabelText("00:10 remaining")).toBeOnTheScreen();
    await wait(10_000);

    expect(await findByText("You sat for 5 minutes.")).toBeOnTheScreen();
    expect(mockPlay).toHaveBeenCalledWith("soft-chime");
    await expect(store.listCompletedSessions()).resolves.toEqual([
      expect.objectContaining({ id: "morning-sit", durationMs: 5 * 60_000, acknowledgedAtMs: null }),
    ]);
  });

  it("leaves the sound to the notification when the sit may have ended in the background", async () => {
    let appStateListener: ((state: string) => void) | undefined;
    jest.spyOn(AppState, "addEventListener").mockImplementation((_event, listener) => {
      appStateListener = listener as (state: string) => void;
      return { remove: jest.fn() };
    });
    jest.setSystemTime(NEAR_THE_END_MS);
    const { findByText } = await renderSit(sit({}), createNotifications("granted"));

    await findByText("Silent until the soft chime");
    await act(() => appStateListener?.("background"));
    await wait(10_000);

    expect(await findByText("You sat for 5 minutes.")).toBeOnTheScreen();
    expect(mockPlay).not.toHaveBeenCalled();
  });

  it("saves the whole minutes of a sit ended early and arrives without a sound", async () => {
    jest.setSystemTime(STARTED_AT_MS + 30 * 60_000);
    const { findByText, getByText, store } = await renderSit(pausedSit(3 * 60_000 + 40_000));

    await fireEvent.press(await findByText("End"));
    expect(getByText("You have sat for 3 minutes. Ending now saves it.")).toBeOnTheScreen();
    await fireEvent.press(getByText("End sit"));

    expect(await findByText("You sat for 3 minutes.")).toBeOnTheScreen();
    expect(mockPlay).not.toHaveBeenCalled();
    await expect(store.listCompletedSessions()).resolves.toEqual([
      expect.objectContaining({ id: "morning-sit", durationMs: 3 * 60_000 }),
    ]);
  });

  it("returns to the lens without saving a sit shorter than a minute", async () => {
    jest.setSystemTime(STARTED_AT_MS + 30 * 60_000);
    const { findByText, getByText, store } = await renderSit(pausedSit(45_000));

    await fireEvent.press(await findByText("End"));
    expect(getByText("Sits under a minute are not saved.")).toBeOnTheScreen();
    await fireEvent.press(getByText("End sit"));
    await wait(RETURN_MS);

    expect(await findByText("Touch and hold to begin")).toBeOnTheScreen();
    await expect(store.listCompletedSessions()).resolves.toEqual([]);
    await expect(store.loadActiveSession()).resolves.toBeNull();
  });

  it("keeps sitting when the end sheet is dismissed", async () => {
    jest.setSystemTime(STARTED_AT_MS + 30 * 60_000);
    const { findByText, getByText, queryByText, store } = await renderSit(pausedSit(3 * 60_000));

    await fireEvent.press(await findByText("End"));
    await fireEvent.press(getByText("Keep sitting"));

    await waitFor(() => expect(queryByText("End this sit?")).not.toBeOnTheScreen());
    await expect(store.loadActiveSession()).resolves.toMatchObject({ id: "morning-sit" });
  });
});
