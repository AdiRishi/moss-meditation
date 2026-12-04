import { createContext, use } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LARGE_BREAKPOINT, useAdaptiveLayout } from "@/lib/hinge";

/**
 * The window edges a screen's content touches. `top` means the content starts
 * at the top of the window with no header above it, and `bottom` that no tab
 * bar sits below it.
 */
export type ScreenEdges = {
  readonly top: boolean;
  readonly bottom: boolean;
  readonly left: boolean;
  readonly right: boolean;
};

/** A screen under a Stack header, or a sheet. The default. */
export const SCREEN_UNDER_HEADER: ScreenEdges = { top: false, bottom: false, left: true, right: true };

/** A screen with no header above it, such as a tab without a Stack. */
export const SCREEN_WITHOUT_HEADER: ScreenEdges = { top: true, bottom: false, left: true, right: true };

/** A screen outside the tabs with no header, such as an error screen. */
export const SCREEN_ALONE: ScreenEdges = { top: true, bottom: true, left: true, right: true };

/**
 * A screen without a header provides `SCREEN_WITHOUT_HEADER`. `AdaptiveSplit`
 * narrows the edges for each of its panes.
 */
export const ScreenEdgesContext = createContext<ScreenEdges>(SCREEN_UNDER_HEADER);

/** Gutters from `docs/design/BRAND.md`: phone, a medium split pane, and a large window. */
const GUTTERS = { phone: 24, medium: 20, large: 32 } as const;

export function useScreenGutter() {
  const layout = useAdaptiveLayout();
  const { width } = useWindowDimensions();
  if (layout === "stacked") {
    return GUTTERS.phone;
  }
  return width >= LARGE_BREAKPOINT ? GUTTERS.large : GUTTERS.medium;
}

/**
 * Padding for the content of a screen's scroll view or list. It pads the
 * horizontal safe areas, such as the iPhone Duo side rail or the iPad sidebar,
 * on the edges the content touches. Those insets come from the nearest
 * `SafeAreaProvider`, which native tabs place on each tab, because the window's
 * insets leave out the sidebar.
 *
 * iOS insets the status bar, header, and tab bar through the scroll view's
 * `contentInsetAdjustmentBehavior`. Android insets only for a Stack header and
 * native tabs, so the status bar and the navigation bar are padded here when
 * the content touches the top or the bottom of the window.
 */
export function useScreenPadding() {
  const edges = use(ScreenEdgesContext);
  const insets = useSafeAreaInsets();
  const gutter = useScreenGutter();
  const isAndroid = process.env.EXPO_OS === "android";

  return {
    className: `${isAndroid && edges.top ? "pt-safe-offset-6" : "pt-6"} ${isAndroid && edges.bottom ? "pb-safe-offset-6" : "pb-6"}`,
    style: {
      paddingLeft: gutter + (edges.left ? insets.left : 0),
      paddingRight: gutter + (edges.right ? insets.right : 0),
    },
  };
}
