import { render, waitFor } from "@testing-library/react-native";
import * as Notifications from "expo-notifications";

import { NotificationResponseNavigator } from "@/components/notification-response-navigator";
import { useMeditation } from "@/providers/meditation-provider";

const mockNavigate = jest.fn();
const mockReplace = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ navigate: mockNavigate, replace: mockReplace }),
}));

jest.mock("@/providers/meditation-provider", () => ({
  useMeditation: jest.fn(),
}));

const mockedUseMeditation = jest.mocked(useMeditation);
const mockedUseLastResponse = jest.mocked(Notifications.useLastNotificationResponse);
const mockedClearLastResponse = jest.mocked(Notifications.clearLastNotificationResponse);

function weeklyReminderResponse() {
  return {
    actionIdentifier: Notifications.DEFAULT_ACTION_IDENTIFIER,
    notification: {
      date: 1_800_000_000_000,
      request: {
        identifier: "moss.weekly-practice-reminder.2.0700",
        content: {
          title: "Moss",
          body: "Time for a quiet pause.",
          data: { mossNotificationKind: "weekly-practice-reminder" },
        },
        trigger: null,
      },
    },
  } as unknown as Notifications.NotificationResponse;
}

describe("NotificationResponseNavigator", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedClearLastResponse.mockImplementation(() => undefined);
    mockedUseMeditation.mockReturnValue({
      activeSession: null,
      isReady: true,
      pendingCompletion: null,
      preferences: { onboardingCompleted: true },
      refresh: jest.fn(),
    } as unknown as ReturnType<typeof useMeditation>);
  });

  it("keeps a handled response deduped when native clearing fails", async () => {
    mockedClearLastResponse.mockImplementation(() => {
      throw new Error("Native response cache is unavailable");
    });
    mockedUseLastResponse.mockReturnValue(weeklyReminderResponse());
    const screen = await render(<NotificationResponseNavigator />);

    expect(mockNavigate).toHaveBeenCalledTimes(1);

    mockedUseMeditation.mockReturnValue({
      activeSession: { id: "started-session" },
      error: null,
      isReady: true,
      pendingCompletion: null,
      preferences: { onboardingCompleted: true },
      refresh: jest.fn(),
    } as unknown as ReturnType<typeof useMeditation>);
    await screen.rerender(<NotificationResponseNavigator />);

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("handles a later delivery of the same repeating reminder", async () => {
    const response = weeklyReminderResponse();
    mockedUseLastResponse.mockReturnValue(response);
    const screen = await render(<NotificationResponseNavigator />);

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenLastCalledWith("/(tabs)/today");

    mockedUseLastResponse.mockReturnValue(null);
    await screen.rerender(<NotificationResponseNavigator />);
    mockedUseLastResponse.mockReturnValue(response);
    await screen.rerender(<NotificationResponseNavigator />);

    expect(mockNavigate).toHaveBeenCalledTimes(2);
  });

  it("keeps local-data recovery visible when storage cannot be read", async () => {
    mockedUseMeditation.mockReturnValue({
      activeSession: null,
      error: new Error("Stored data is unavailable"),
      isReady: true,
      pendingCompletion: null,
      preferences: { onboardingCompleted: true },
      refresh: jest.fn(),
    } as unknown as ReturnType<typeof useMeditation>);
    mockedUseLastResponse.mockReturnValue(weeklyReminderResponse());

    await render(<NotificationResponseNavigator />);

    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("does not route a completion response after refresh fails", async () => {
    const refresh = jest.fn(async () => false);
    mockedUseMeditation.mockReturnValue({
      activeSession: null,
      error: null,
      isReady: true,
      pendingCompletion: null,
      preferences: { onboardingCompleted: true },
      refresh,
    } as unknown as ReturnType<typeof useMeditation>);
    const response = weeklyReminderResponse();
    response.notification.request.identifier = "moss.session-completion.session-42";
    response.notification.request.content.data = {
      mossNotificationKind: "session-completion",
      sessionId: "session-42",
    };
    mockedUseLastResponse.mockReturnValue(response);

    await render(<NotificationResponseNavigator />);

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
