import { waitFor } from "@testing-library/react-native";
import { Text } from "react-native";

import TabsLayout from "@/app/(tabs)/_layout";
import type { ActiveSession } from "@/domain/meditation";
import { useMeditation } from "@/providers/meditation-provider";

import { completedSit } from "../../helpers/completed-sit";
import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import { renderMeditationScreen } from "../../helpers/render-meditation-screen";

const mockReplace = jest.fn();
let mockSegments: string[] = [];

// Route tests own their router mock so navigation expectations stay explicit at
// the assertion site instead of being hidden in the global Jest setup.
jest.mock("expo-router", () => ({
  useSegments: () => mockSegments,
  Redirect: ({ href }: { href: string }) => {
    require("react").useEffect(() => mockReplace(href), [href]);
    return null;
  },
}));

jest.mock("expo-router/native-tabs", () => {
  const { Text } = require("react-native");
  const NativeTabs = ({ hidden }: { hidden?: boolean }) => <Text>{hidden ? "Tabs hidden" : "Tabs shown"}</Text>;
  const Trigger = () => null;
  Trigger.Label = () => null;
  Trigger.Icon = () => null;
  NativeTabs.Trigger = Trigger;
  return { NativeTabs };
});

const STARTED_AT_MS = new Date(2026, 11, 4, 7, 0).getTime();

const runningSit: ActiveSession = {
  id: "morning-sit",
  plannedDurationMs: 10 * 60_000,
  startedAtMs: STARTED_AT_MS,
  accumulatedActiveMs: 0,
  resumedAtMs: STARTED_AT_MS,
  status: "running",
  completionSound: "soft-chime",
  completionLocalDate: "2026-12-04",
  completionTimezoneOffsetMinutes: new Date(STARTED_AT_MS).getTimezoneOffset(),
};

const unacknowledgedSit = completedSit("2026-12-04", { hour: 7, minute: 0 }, 10, { acknowledgedAtMs: null });

function Loaded() {
  return useMeditation().isReady ? <Text>Loaded</Text> : null;
}

async function renderTabs(tab: string, store: InMemoryMeditationStore) {
  mockSegments = ["(tabs)", tab];
  const screen = await renderMeditationScreen(
    <>
      <TabsLayout />
      <Loaded />
    </>,
    { store },
  );
  await waitFor(() => expect(screen.getByText("Loaded")).toBeOnTheScreen());
  return screen;
}

describe("app/(tabs)/_layout", () => {
  beforeEach(() => {
    mockReplace.mockClear();
  });

  it.each([
    ["a running sit", "progress", new InMemoryMeditationStore({ activeSession: runningSit })],
    [
      "an arrival waiting to be seen",
      "settings",
      new InMemoryMeditationStore({ completedSessions: [unacknowledgedSit] }),
    ],
  ])("brings Today forward when %s is open on another tab", async (_, tab, store) => {
    const { getByText } = await renderTabs(tab, store);

    expect(getByText("Tabs hidden")).toBeOnTheScreen();
    expect(mockReplace).toHaveBeenCalledWith("/(tabs)/today");
  });

  it("stays on Today while a sit runs there", async () => {
    const { getByText } = await renderTabs("today", new InMemoryMeditationStore({ activeSession: runningSit }));

    expect(getByText("Tabs hidden")).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("leaves other tabs alone when nothing is being practised", async () => {
    const { getByText } = await renderTabs("progress", new InMemoryMeditationStore());

    expect(getByText("Tabs shown")).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
