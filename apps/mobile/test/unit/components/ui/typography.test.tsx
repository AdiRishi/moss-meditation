import { StyleSheet } from "react-native";

import { Typography } from "@/components/ui/typography";

import { renderWithTestProviders } from "../../../helpers/render-with-test-providers";

describe("<Typography />", () => {
  test("sets numerals in tabular figures so counts and times never shift", async () => {
    const { getByText } = await renderWithTestProviders(<Typography variant="timer">09:41</Typography>);

    expect(StyleSheet.flatten(getByText("09:41").props.style)).toEqual(
      expect.objectContaining({ fontVariant: ["lining-nums", "tabular-nums"] }),
    );
  });

  test("keeps caller styles alongside tabular figures", async () => {
    const { getByText } = await renderWithTestProviders(<Typography style={{ color: "red" }}>99</Typography>);

    expect(StyleSheet.flatten(getByText("99").props.style)).toEqual(
      expect.objectContaining({ color: "red", fontVariant: ["lining-nums", "tabular-nums"] }),
    );
  });
});
