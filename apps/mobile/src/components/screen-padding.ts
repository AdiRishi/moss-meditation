import { createContext, use } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * The window edges a screen's content touches. `top` means the content starts
 * at the top of the window with no header above it.
 */
export type ScreenEdges = {
  readonly top: boolean;
  readonly left: boolean;
  readonly right: boolean;
};

/** A screen under a Stack header, or a sheet. The default. */
export const SCREEN_UNDER_HEADER: ScreenEdges = { top: false, left: true, right: true };

/** A screen with no header above it, such as a tab without a Stack. */
export const SCREEN_WITHOUT_HEADER: ScreenEdges = { top: true, left: true, right: true };

/**
 * A screen without a header provides `SCREEN_WITHOUT_HEADER`. `AdaptiveSplit`
 * narrows the edges for each of its panes.
 */
export const ScreenEdgesContext = createContext<ScreenEdges>(SCREEN_UNDER_HEADER);

const SIDE_PADDING = 16;

/**
 * Padding for the content of a screen's scroll view or list. It pads the
 * horizontal safe areas, such as the iPhone Duo side rail or the iPad sidebar,
 * on the edges the content touches. Those insets come from the nearest
 * `SafeAreaProvider`, which native tabs place on each tab, because the window's
 * insets leave out the sidebar.
 *
 * iOS insets the status bar, header, and tab bar through the scroll view's
 * `contentInsetAdjustmentBehavior`. Android insets only for a Stack header and
 * native tabs, so the status bar is padded here when the content touches the
 * top of the window.
 */
export function useScreenPadding() {
  const edges = use(ScreenEdgesContext);
  const insets = useSafeAreaInsets();
  const padsStatusBar = process.env.EXPO_OS === "android" && edges.top;

  return {
    className: padsStatusBar ? "pt-safe-offset-6 pb-6" : "pt-6 pb-6",
    style: {
      paddingLeft: SIDE_PADDING + (edges.left ? insets.left : 0),
      paddingRight: SIDE_PADDING + (edges.right ? insets.right : 0),
    },
  };
}
