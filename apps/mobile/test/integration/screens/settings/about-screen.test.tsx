import { renderWithSafeArea } from "../../../helpers/render-meditation-screen";

import { AboutScreen } from "@/screens/about-screen";

jest.mock("expo-application", () => ({
  nativeApplicationVersion: "9.9.9",
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

describe("<AboutScreen />", () => {
  it("describes the app plainly and shows the local app version", async () => {
    const { getByText } = await renderWithSafeArea(<AboutScreen />);

    expect(getByText("A quiet rhythm for daily practice.")).toBeOnTheScreen();
    expect(getByText(/Moss is a small meditation timer/)).toBeOnTheScreen();
    expect(getByText("Version 9.9.9")).toBeOnTheScreen();
  });
});
