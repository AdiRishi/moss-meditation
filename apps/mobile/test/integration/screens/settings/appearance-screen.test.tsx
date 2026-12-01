import { fireEvent, waitFor } from "@testing-library/react-native";
import { renderMeditationScreen } from "../../../helpers/render-meditation-screen";

import { AppearanceScreen } from "@/screens/appearance-screen";

jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

describe("<AppearanceScreen />", () => {
  it("persists the chosen colour theme and reduced-motion preference", async () => {
    const { findByText, getByLabelText, store } = await renderMeditationScreen(<AppearanceScreen />);

    await findByText("Colour theme");
    await fireEvent.press(getByLabelText("Dark appearance"));
    await waitFor(async () => {
      await expect(store.loadPreferences()).resolves.toMatchObject({ appearance: "dark" });
    });

    await fireEvent(getByLabelText("Reduced motion"), "valueChange", true);
    await waitFor(async () => {
      await expect(store.loadPreferences()).resolves.toMatchObject({ appearance: "dark", reducedMotion: true });
    });
  });
});
