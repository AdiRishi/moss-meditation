import { fireEvent } from "@testing-library/react-native";
import { useRouter } from "expo-router";

import NotFoundScreen from "@/app/+not-found";

import { renderWithTestProviders } from "../../helpers/render-with-test-providers";

const mockRouter = {
  replace: jest.fn(),
};

// Route tests own their router mock so navigation expectations stay explicit at
// the assertion site instead of being hidden in the global Jest setup.
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
}));

jest.mock("expo-observe", () => ({
  useObserve: () => ({ markInteractive: jest.fn() }),
}));

describe("app/+not-found", () => {
  beforeEach(() => {
    mockRouter.replace.mockClear();
  });

  test("explains the missing page and returns home", async () => {
    const router = useRouter();
    const { getByText } = await renderWithTestProviders(<NotFoundScreen />);

    getByText("Page not found");
    getByText("The page you're looking for doesn't exist or has been moved.");

    await fireEvent.press(getByText("Go home"));

    expect(router.replace).toHaveBeenCalledWith("/");
  });
});
