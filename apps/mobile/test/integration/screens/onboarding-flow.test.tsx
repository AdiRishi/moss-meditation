import { fireEvent, waitFor } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { OnboardingSkyProvider } from "@/components/screens/onboarding/onboarding-sky";
import { DEFAULT_PREFERENCES } from "@/domain/meditation";
import { OnboardingAnchorsScreen } from "@/screens/onboarding/onboarding-anchors-screen";
import { OnboardingDaysScreen } from "@/screens/onboarding/onboarding-days-screen";
import { OnboardingSignalsScreen } from "@/screens/onboarding/onboarding-signals-screen";
import { WelcomeScreen } from "@/screens/onboarding/welcome-screen";

import { InMemoryMeditationStore, SlowFirstSaveStore } from "../../helpers/in-memory-meditation-store";
import { createNotifications, renderMeditationScreen } from "../../helpers/render-meditation-screen";

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void | (() => void)) => require("react").useEffect(effect, [effect]),
  useRouter: () => ({ back: jest.fn(), push: mockPush, replace: mockReplace }),
}));

jest.mock("@/hooks/use-completion-sounds", () => ({
  useCompletionSounds: () => ({
    play: jest.fn(async () => undefined),
    stop: jest.fn(async () => undefined),
  }),
}));

describe("Onboarding", () => {
  const store = new InMemoryMeditationStore();
  const notifications = createNotifications("undetermined");

  async function renderStep(step: ReactElement, title: string) {
    const screen = await renderMeditationScreen(<OnboardingSkyProvider>{step}</OnboardingSkyProvider>, {
      store,
      notifications,
    });
    await waitFor(() => expect(screen.getByRole("header", { name: title })).toBeOnTheScreen());
    return screen;
  }

  it("walks a new person from welcome to Today and keeps each choice", async () => {
    const welcome = await renderStep(<WelcomeScreen />, "Moss keeps the time, so you can let go of it.");
    await fireEvent.press(welcome.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(mockPush).toHaveBeenLastCalledWith("/onboarding/goal"));
    await welcome.unmount();

    const days = await renderStep(<OnboardingDaysScreen />, "Which days will you sit?");
    await fireEvent.press(days.getByRole("checkbox", { name: "Saturday" }));
    await waitFor(() => expect(days.getByRole("checkbox", { name: "Saturday" })).toBeChecked());
    await fireEvent.press(days.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(mockPush).toHaveBeenLastCalledWith("/onboarding/schedule"));
    await days.unmount();

    const anchors = await renderStep(<OnboardingAnchorsScreen />, "When in the day?");
    await fireEvent.press(anchors.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(mockPush).toHaveBeenLastCalledWith("/onboarding/reminders"));
    await anchors.unmount();

    const signals = await renderStep(<OnboardingSignalsScreen />, "How should Moss reach you?");
    await fireEvent.press(signals.getByRole("radio", { name: "Low bowl" }));
    await waitFor(() => expect(signals.getByRole("radio", { name: "Low bowl" })).toBeChecked());
    await fireEvent.press(signals.getByRole("button", { name: "Start practising" }));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/(tabs)/today"));
    await expect(store.loadPreferences()).resolves.toMatchObject({
      onboardingCompleted: true,
      onboardingStep: "complete",
      completionSound: "low-bowl",
      selectedWeekdays: expect.arrayContaining([1, 2, 3, 4, 5, 6]),
    });
    expect(notifications.requestPermission).toHaveBeenCalled();
  });

  it("asks for notification permission when a signal is switched on just before finishing", async () => {
    const quietStore = new SlowFirstSaveStore({
      preferences: {
        ...DEFAULT_PREFERENCES,
        onboardingStep: "reminders",
        backgroundCompletionAlertsEnabled: false,
        remindersEnabled: false,
      },
    });
    const quietNotifications = createNotifications("undetermined");
    const signals = await renderMeditationScreen(
      <OnboardingSkyProvider>
        <OnboardingSignalsScreen />
      </OnboardingSkyProvider>,
      { store: quietStore, notifications: quietNotifications },
    );
    await waitFor(() =>
      expect(
        signals.getByRole("switch", { name: "Play the completion sound when the screen is locked" }),
      ).not.toBeChecked(),
    );
    mockReplace.mockClear();

    await fireEvent.press(signals.getByRole("switch", { name: "Reminders" }));
    await fireEvent.press(signals.getByRole("button", { name: "Start practising" }));
    quietStore.finishFirstSave();

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/(tabs)/today"));
    expect(quietNotifications.requestPermission).toHaveBeenCalledWith(expect.objectContaining({ reminders: true }));
    await expect(quietStore.loadPreferences()).resolves.toMatchObject({
      onboardingCompleted: true,
      remindersEnabled: true,
    });
  });
});
