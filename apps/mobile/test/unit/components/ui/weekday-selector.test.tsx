import { within } from "@testing-library/react-native";
import { renderWithTestProviders } from "../../../helpers/render-with-test-providers";

import { WeekdaySelector } from "@/components/ui/moss/weekday-selector";

describe("<WeekdaySelector />", () => {
  test("shows a non-colour completion mark in the read-only rhythm", async () => {
    const { getByLabelText } = await renderWithTestProviders(<WeekdaySelector selected={[1, 2]} completed={new Set([1])} />);

    expect(
      within(getByLabelText("Monday, practice complete")).getByText("checkmark", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(within(getByLabelText("Tuesday, practice day")).getByText("T")).toBeOnTheScreen();
  });
});
