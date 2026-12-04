import { fireEvent, waitFor } from "@testing-library/react-native";

import { DEFAULT_PREFERENCES } from "@/domain/meditation";
import { SettingsScreen } from "@/screens/settings-screen";

import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import {
  createNotifications,
  notificationPermission,
  renderMeditationScreen,
} from "../../helpers/render-meditation-screen";
import { resetWindowSize, setWindowSize } from "../../helpers/window-size";

const mockPush = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@/hooks/use-completion-sounds", () => ({
  useCompletionSounds: () => ({
    play: jest.fn(async () => undefined),
    playingSound: null,
    stop: jest.fn(async () => undefined),
  }),
}));

async function renderSettings() {
  const screen = await renderMeditationScreen(<SettingsScreen />, { notifications: createNotifications() });
  await waitFor(() => expect(screen.getByRole("header", { name: "Settings" })).toBeOnTheScreen());
  return screen;
}

describe("SettingsScreen", () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  afterEach(async () => {
    await resetWindowSize();
  });

  it("opens each section on its own page on a phone", async () => {
    await setWindowSize(390, 844);
    const { getByText, queryByRole } = await renderSettings();

    expect(queryByRole("checkbox", { name: "Saturday" })).not.toBeOnTheScreen();
    await fireEvent.press(getByText("Appearance"));

    expect(mockPush).toHaveBeenCalledWith({ pathname: "/settings/[section]", params: { section: "appearance" } });
  });

  it("summarises a schedule with no anchor times", async () => {
    await setWindowSize(390, 844);
    const store = new InMemoryMeditationStore({
      preferences: {
        ...DEFAULT_PREFERENCES,
        practiceTimes: DEFAULT_PREFERENCES.practiceTimes.map((time) => ({ ...time, enabled: false })),
      },
    });
    const { getByText } = await renderMeditationScreen(<SettingsScreen />, {
      store,
      notifications: createNotifications(),
    });

    await waitFor(() => expect(getByText("Weekdays, no anchor times")).toBeOnTheScreen());
  });

  it("saves a planned day from the schedule beside the list on a wide window", async () => {
    await setWindowSize(1024, 768);
    const { getByRole, store } = await renderSettings();

    await fireEvent.press(getByRole("checkbox", { name: "Saturday" }));

    await waitFor(() => expect(getByRole("checkbox", { name: "Saturday" })).toBeChecked());
    const saved = await store.loadPreferences();
    expect([...saved.selectedWeekdays].sort((left, right) => left - right)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("keeps a second change made while reminders are still being rescheduled", async () => {
    await setWindowSize(1024, 768);
    const notifications = createNotifications();
    const { getByRole, store } = await renderMeditationScreen(<SettingsScreen />, { notifications });
    await waitFor(() => expect(getByRole("checkbox", { name: "Saturday" })).toBeOnTheScreen());
    let finishRescheduling = () => {};
    notifications.rescheduleWeeklyReminders.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishRescheduling = () => resolve({ permission: notificationPermission("granted"), scheduledCount: 10 });
        }),
    );

    await fireEvent.press(getByRole("checkbox", { name: "Saturday" }));
    await fireEvent.press(getByRole("checkbox", { name: "Sunday" }));
    finishRescheduling();

    await waitFor(() => expect(getByRole("checkbox", { name: "Sunday" })).toBeChecked());
    expect(getByRole("checkbox", { name: "Saturday" })).toBeChecked();
    const saved = await store.loadPreferences();
    expect([...saved.selectedWeekdays].sort((left, right) => left - right)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("switches to the chosen section and saves the theme", async () => {
    await setWindowSize(1024, 768);
    const { getByRole, getByText, store } = await renderSettings();

    await fireEvent.press(getByText("Appearance"));
    await fireEvent.press(getByRole("radio", { name: "Dark" }));

    await waitFor(() => expect(getByRole("radio", { name: "Dark" })).toBeChecked());
    const saved = await store.loadPreferences();
    expect(saved.appearance).toBe("dark");
  });
});
