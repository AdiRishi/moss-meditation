import { fireEvent } from "@testing-library/react-native";

import { GenericErrorScreen } from "@/screens/error/generic-error-screen";

import { renderWithTestProviders } from "../../../helpers/render-with-test-providers";

describe("<GenericErrorScreen />", () => {
  test("shows retry and home actions alongside useful error details", async () => {
    const onRetry = jest.fn();
    const onGoHome = jest.fn();
    const { getByText } = await renderWithTestProviders(
      <GenericErrorScreen
        title="Could not load tasks"
        message="Please try again before contacting support."
        errorDetails={{ code: 503, status: "Service unavailable" }}
        onRetry={onRetry}
        onGoHome={onGoHome}
      />,
    );

    getByText("Could not load tasks");
    getByText("Please try again before contacting support.");
    getByText("Error details");
    getByText("503");
    getByText("Service unavailable");

    await fireEvent.press(getByText("Try again"));
    await fireEvent.press(getByText("Go home"));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onGoHome).toHaveBeenCalledTimes(1);
  });

  test("keeps the fallback screen concise when no recovery actions are available", async () => {
    const { getByText, queryByText } = await renderWithTestProviders(<GenericErrorScreen />);

    getByText("Something went wrong");
    getByText("We encountered an unexpected issue while processing your request.");
    expect(queryByText("Try again")).toBeNull();
    expect(queryByText("Go home")).toBeNull();
    expect(queryByText("Error details")).toBeNull();
  });
});
