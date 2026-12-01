import { fireEvent } from "@testing-library/react-native";

import { SettingsScreen } from "@/screens/settings-screen";

import { renderWithSafeArea } from "../../../helpers/render-meditation-screen";

const mockPush = jest.fn();

jest.mock("expo-application", () => ({
  nativeApplicationVersion: "9.9.9",
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn(), push: mockPush }),
}));

describe("<SettingsScreen />", () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it("offers the complete settings menu in its canonical order and opens each destination", async () => {
    const { getAllByRole, getByLabelText, getByText } = await renderWithSafeArea(<SettingsScreen />);

    getByText("Version 9.9.9");

    expect(getAllByRole("button").map((row) => row.props.accessibilityLabel)).toEqual([
      "Schedule",
      "Notifications",
      "Completion sound",
      "Appearance",
      "Privacy & Data",
      "About",
    ]);

    await fireEvent.press(getByLabelText("Schedule"));
    await fireEvent.press(getByLabelText("Notifications"));
    await fireEvent.press(getByLabelText("Completion sound"));
    await fireEvent.press(getByLabelText("Appearance"));
    await fireEvent.press(getByLabelText("Privacy & Data"));
    await fireEvent.press(getByLabelText("About"));

    expect(mockPush.mock.calls.map(([href]) => href)).toEqual([
      "/schedule",
      "/reminders",
      "/completion-sound?source=settings",
      "/appearance",
      "/privacy",
      "/about",
    ]);
  });
});
