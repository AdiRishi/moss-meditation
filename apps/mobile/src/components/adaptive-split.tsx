import { use, type ReactNode } from "react";
import { View } from "react-native";

import { useAdaptiveLayout } from "@/lib/hinge";

import { ScreenEdgesContext } from "./screen-padding";

type AdaptiveSplitProps = {
  /** The pane a phone shows on its own. */
  primary: ReactNode;
  /**
   * The pane that joins `primary` on wide windows and in tabletop posture. On
   * phones it stays mounted but hidden.
   */
  secondary: ReactNode;
  /**
   * Which pane sits on the upright half in tabletop posture. Put a form there,
   * because the keyboard opens over the flat half.
   */
  tabletopUpper?: "primary" | "secondary";
};

/**
 * Arranges two panes by `useAdaptiveLayout()`: `primary` alone on phones, two
 * columns on wide windows, and a top and a bottom half on a foldable in
 * tabletop posture, with a gap over the hinge. Each pane renders its own body,
 * such as a `ScreenScrollView` or a list padded with
 * `useScreenPadding()`.
 */
export function AdaptiveSplit({ primary, secondary, tabletopUpper = "primary" }: AdaptiveSplitProps) {
  const layout = useAdaptiveLayout();
  const isStacked = layout === "stacked";
  const isTabletop = layout === "tabletop";
  const isPrimaryUpper = tabletopUpper === "primary";

  const screen = use(ScreenEdgesContext);
  const upperHalf = { ...screen, bottom: false };
  const lowerHalf = { ...screen, top: false };
  const primaryEdges = isStacked
    ? screen
    : isTabletop
      ? isPrimaryUpper
        ? upperHalf
        : lowerHalf
      : { ...screen, right: false };
  const secondaryEdges = isTabletop ? (isPrimaryUpper ? lowerHalf : upperHalf) : { ...screen, left: false };
  const direction = isTabletop ? (isPrimaryUpper ? "flex-col" : "flex-col-reverse") : "flex-row";
  const deck = "border-t border-edge bg-deck";

  // Every layout renders the same tree and only hides `secondary` on phones,
  // so folding or unfolding a device keeps each pane's scroll position and
  // state. A scroll view that mounts after its screen appears would also miss
  // the iOS header inset. A hidden `Activity` would hold back the pane's mount,
  // so Reanimated would re-run every animated style's first frame on each
  // render while it stays hidden.
  return (
    <View className={`flex-1 ${direction}`}>
      <View className={`flex-1 ${isTabletop && !isPrimaryUpper ? deck : ""}`}>
        <ScreenEdgesContext value={primaryEdges}>{primary}</ScreenEdgesContext>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className={isStacked ? "hidden" : isTabletop ? "h-6" : "w-6"}
      />
      <View
        accessibilityElementsHidden={isStacked}
        importantForAccessibility={isStacked ? "no-hide-descendants" : "auto"}
        className={isStacked ? "hidden" : `flex-1 ${isTabletop && isPrimaryUpper ? deck : ""}`}
      >
        <ScreenEdgesContext value={secondaryEdges}>{secondary}</ScreenEdgesContext>
      </View>
    </View>
  );
}
