import { StyleSheet } from "react-native";

import { Typography } from "@/components/ui/typography";

import { renderWithTestProviders } from "../../../helpers/render-with-test-providers";

describe("<Typography />", () => {
  test("applies tabular number styling when requested", async () => {
    const { getByText } = await renderWithTestProviders(<Typography tabularNums>12345</Typography>);

    expect(StyleSheet.flatten(getByText("12345").props.style)).toEqual(
      expect.objectContaining({
        fontVariant: ["tabular-nums"],
      }),
    );
  });

  test("preserves caller styles with tabular number styling", async () => {
    const { getByText } = await renderWithTestProviders(
      <Typography tabularNums style={{ color: "red" }}>
        99
      </Typography>,
    );

    expect(StyleSheet.flatten(getByText("99").props.style)).toEqual(
      expect.objectContaining({
        color: "red",
        fontVariant: ["tabular-nums"],
      }),
    );
  });
});
