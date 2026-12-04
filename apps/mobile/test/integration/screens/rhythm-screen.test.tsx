import { fireEvent, waitFor } from "@testing-library/react-native";

import { DEFAULT_PREFERENCES, type AppPreferences } from "@/domain/meditation";
import { RhythmScreen } from "@/screens/rhythm/rhythm-screen";

import { completedSit } from "../../helpers/completed-sit";
import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import { renderMeditationScreen } from "../../helpers/render-meditation-screen";
import { resetWindowSize, setWindowSize } from "../../helpers/window-size";

const mockPush = jest.fn();

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void | (() => void)) => require("react").useEffect(effect, [effect]),
  useRouter: () => ({ push: mockPush }),
}));

// Friday 4 December 2026, 7:22 PM.
const FRIDAY_EVENING = new Date(2026, 11, 4, 19, 22).getTime();

const MORNING_AND_EVENING_SIX_DAYS: AppPreferences = {
  ...DEFAULT_PREFERENCES,
  selectedWeekdays: [1, 2, 3, 4, 5, 6],
  practiceTimes: [
    { id: "morning", label: "Morning", hour: 7, minute: 0, enabled: true, reminderLeadMinutes: 10 },
    { id: "evening", label: "Evening", hour: 19, minute: 30, enabled: true, reminderLeadMinutes: 10 },
  ],
};

const THIS_WEEK = [
  completedSit("2026-11-30", { hour: 7, minute: 2 }, 10),
  completedSit("2026-12-01", { hour: 7, minute: 10 }, 10),
  completedSit("2026-12-02", { hour: 6, minute: 55 }, 10),
  completedSit("2026-12-02", { hour: 19, minute: 48 }, 10),
  completedSit("2026-12-03", { hour: 20, minute: 12 }, 10),
  completedSit("2026-12-04", { hour: 7, minute: 4 }, 10),
];

async function renderRhythm() {
  const store = new InMemoryMeditationStore({
    preferences: MORNING_AND_EVENING_SIX_DAYS,
    completedSessions: THIS_WEEK,
  });
  const screen = await renderMeditationScreen(<RhythmScreen />, { store });
  await waitFor(() => expect(screen.getByText("You sat on 5 of 5 planned days this week.")).toBeOnTheScreen());
  return screen;
}

describe("RhythmScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(FRIDAY_EVENING);
    mockPush.mockClear();
  });

  afterEach(async () => {
    await resetWindowSize();
    jest.useRealTimers();
  });

  it("states the past four weeks against the planned days in them", async () => {
    await setWindowSize(390, 844);
    const { getByRole, getByText } = await renderRhythm();

    await fireEvent.press(getByRole("radio", { name: "Month" }));

    expect(getByText("You sat on 5 of 24 planned days in the past four weeks.")).toBeOnTheScreen();
  });

  it("opens the calendar and session log at the selected day on a phone", async () => {
    await setWindowSize(390, 844);
    const { getByLabelText, getByRole, queryByLabelText } = await renderRhythm();

    expect(queryByLabelText("Previous month")).not.toBeOnTheScreen();
    await fireEvent.press(getByLabelText(/December 2, 2 sits$/));
    await fireEvent.press(getByRole("button", { name: "Calendar and session log" }));

    expect(mockPush).toHaveBeenCalledWith({ pathname: "/progress/history", params: { date: "2026-12-02" } });
  });

  it("shows the calendar and the selected day's sits beside the score on a wide window", async () => {
    await setWindowSize(1024, 768);
    const { getAllByLabelText, getByLabelText, getByRole, queryByRole } = await renderRhythm();

    expect(getByLabelText("Previous month")).toBeOnTheScreen();
    expect(queryByRole("button", { name: "Calendar and session log" })).not.toBeOnTheScreen();
    await fireEvent.press(getAllByLabelText(/December 2, 2 sits$/)[0]!);

    expect(getAllByLabelText(/December 2, 2 sits$/)[0]).toBeSelected();
    expect(getByRole("header", { name: /December 2$/ })).toBeOnTheScreen();
  });

  it("lets the calendar reach the month a sit was saved in after a change of time zone", async () => {
    await setWindowSize(1024, 768);
    const savedOnNovember30Abroad = completedSit("2026-12-01", { hour: 7, minute: 30 }, 10, {
      localDate: "2026-11-30",
    });
    const store = new InMemoryMeditationStore({
      preferences: MORNING_AND_EVENING_SIX_DAYS,
      completedSessions: [savedOnNovember30Abroad, ...THIS_WEEK.filter((sit) => sit.localDate >= "2026-12-01")],
    });
    const { getByLabelText } = await renderMeditationScreen(<RhythmScreen />, { store });

    await waitFor(() => expect(getByLabelText("Previous month")).toBeOnTheScreen());
    expect(getByLabelText("Previous month")).toBeEnabled();
  });
});
