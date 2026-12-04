import { addHingeListener, getHinge, type HingeStatus } from "expo-hinge";
import { useSyncExternalStore } from "react";
import { useWindowDimensions } from "react-native";

/** Matches `--breakpoint-md` in `src/global.css` (Android medium window size class). */
export const MEDIUM_BREAKPOINT = 600;
/** Matches `--breakpoint-lg` in `src/global.css` (Android expanded window size class). */
export const LARGE_BREAKPOINT = 840;

/**
 * How a screen arranges its two panes:
 *
 * - `stacked`: one column, for phones, closed foldables, and tablets held
 *   tall. Screens centre the column and cap its width on a wide window.
 * - `side-by-side`: two columns, for landscape tablets and open foldables,
 *   including book posture, where the hinge runs between the columns.
 * - `tabletop`: a top and a bottom half, for a foldable that is half open with
 *   its hinge running across the window.
 */
export type AdaptiveLayout = "stacked" | "side-by-side" | "tabletop";

export type WindowSize = {
  readonly width: number;
  readonly height: number;
};

/** A window taller than this many times its width reads better as one column. */
const SIDE_BY_SIDE_MAX_ASPECT = 1.25;

/**
 * Chooses a layout from the hinge status and the window size.
 *
 * `expo-hinge` does not report which way the hinge runs, so a window taller
 * than wide stands in for a hinge across it. That holds on iPhone Duo and
 * Pixel Fold, but a device whose inner screen is taller than wide, such as
 * Galaxy Z Fold, reads its book posture as tabletop.
 */
export function resolveAdaptiveLayout(status: HingeStatus | null, { width, height }: WindowSize): AdaptiveLayout {
  if (width < MEDIUM_BREAKPOINT) {
    return "stacked";
  }
  if (status === "partiallyOpen" && height > width) {
    return "tabletop";
  }
  return height <= width * SIDE_BY_SIDE_MAX_ASPECT ? "side-by-side" : "stacked";
}

const getHingeStatus = () => getHinge()?.status ?? null;

const statusListeners = new Set<() => void>();
let hingeSubscription: { remove: () => void } | null = null;
let notifiedStatus: HingeStatus | null = null;

/**
 * One native listener for every screen. The hinge reports each angle while
 * the device folds, and only a change of status reaches the screens.
 */
function subscribeToHingeStatus(onChange: () => void) {
  if (statusListeners.size === 0) {
    notifiedStatus = getHingeStatus();
    hingeSubscription = addHingeListener(() => {
      const status = getHingeStatus();
      if (status === notifiedStatus) {
        return;
      }
      notifiedStatus = status;
      for (const listener of statusListeners) {
        listener();
      }
    });
  }
  statusListeners.add(onChange);
  return () => {
    statusListeners.delete(onChange);
    if (statusListeners.size === 0) {
      hingeSubscription?.remove();
      hingeSubscription = null;
    }
  };
}

/** The layout for the current window. It re-renders when the hinge status or the window size changes. */
export function useAdaptiveLayout(): AdaptiveLayout {
  const status = useSyncExternalStore(subscribeToHingeStatus, getHingeStatus);
  const size = useWindowDimensions();

  return resolveAdaptiveLayout(status, size);
}
