import { act } from "@testing-library/react-native";
import { Dimensions } from "react-native";

const initialWindow = Dimensions.get("window");

async function resizeWindow(window: typeof initialWindow) {
  await act(() => {
    Dimensions.set({ window, screen: window });
  });
}

/** Resizes the window that `useWindowDimensions` reports, as rotating a device or resizing a window does. */
export async function setWindowSize(width: number, height: number) {
  await resizeWindow({ ...initialWindow, width, height });
}

export async function resetWindowSize() {
  await resizeWindow(initialWindow);
}
