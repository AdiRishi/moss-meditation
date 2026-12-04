import { fireEvent, waitFor } from "@testing-library/react-native";

import type { ActiveSession } from "@/domain/meditation";
import { MeditationScreen } from "@/screens/meditation-screen";

import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import { renderMeditationScreen } from "../../helpers/render-meditation-screen";

const mockRedirect = jest.fn((_props: { href: unknown }) => null);

jest.mock("expo-keep-awake", () => ({ useKeepAwake: jest.fn() }));
jest.mock("expo-router", () => ({
  Redirect: (props: { href: unknown }) => mockRedirect(props),
  useRouter: () => ({ replace: jest.fn() }),
}));

const STARTED_AT_MS = new Date(2026, 11, 4, 7, 0).getTime();

function pausedSit(activeMs: number): ActiveSession {
  return {
    id: "early-sit",
    plannedDurationMs: 20 * 60_000,
    startedAtMs: STARTED_AT_MS,
    accumulatedActiveMs: activeMs,
    resumedAtMs: null,
    status: "paused",
    completionSound: "soft-chime",
    completionLocalDate: "2026-12-04",
    completionTimezoneOffsetMinutes: new Date(STARTED_AT_MS).getTimezoneOffset(),
  };
}

async function endPausedSit(activeMs: number) {
  const store = new InMemoryMeditationStore({ activeSession: pausedSit(activeMs) });
  const screen = await renderMeditationScreen(<MeditationScreen />, { store });

  await waitFor(() => expect(screen.getByText("Paused")).toBeOnTheScreen());
  await fireEvent.press(screen.getByText("End"));
  return { ...screen, store };
}

describe("Ending a sit early", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(STARTED_AT_MS + 30 * 60_000);
    mockRedirect.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("saves the whole minutes sat and opens the arrival without a sound", async () => {
    const { getByText, store } = await endPausedSit(3 * 60_000 + 40_000);

    expect(getByText("You have sat for 3 minutes. It will be saved as a 3 minute sit.")).toBeOnTheScreen();
    await fireEvent.press(getByText("End sit"));

    await waitFor(() =>
      expect(mockRedirect).toHaveBeenLastCalledWith({
        href: { pathname: "/session-complete", params: { id: "early-sit" } },
      }),
    );
    await expect(store.listCompletedSessions()).resolves.toEqual([
      expect.objectContaining({ id: "early-sit", durationMs: 3 * 60_000 }),
    ]);
  });

  it("returns to Today without saving a sit shorter than a minute", async () => {
    const { getByText, store } = await endPausedSit(45_000);

    expect(getByText("Sits under a minute are not saved.")).toBeOnTheScreen();
    await fireEvent.press(getByText("End sit"));

    await waitFor(() =>
      expect(mockRedirect).toHaveBeenLastCalledWith({
        href: { pathname: "/(tabs)/today", params: { returning: "1" } },
      }),
    );
    await expect(store.listCompletedSessions()).resolves.toEqual([]);
  });

  it("keeps sitting when the sheet is dismissed", async () => {
    const { getByText, queryByText, store } = await endPausedSit(3 * 60_000);

    expect(getByText("End this sit?")).toBeOnTheScreen();
    await fireEvent.press(getByText("Keep sitting"));

    expect(queryByText("End this sit?")).not.toBeOnTheScreen();
    await expect(store.loadActiveSession()).resolves.toMatchObject({ id: "early-sit" });
  });
});
