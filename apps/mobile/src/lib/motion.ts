import { Easing, ReduceMotion } from "react-native-reanimated";

/**
 * Shared Moss durations and curves keep sibling screens moving
 * with the same quiet, responsive character.
 *
 * Reduced motion means gentler, not gone: movement and stagger drop away,
 * opacity fades stay, because a hard cut is its own kind of loud.
 */

export const durations = {
  /** Press feedback arriving under the finger. */
  pressIn: 110,
  /** Press feedback releasing back to rest. */
  pressOut: 130,
  /** Crossfades and toggles: the launch exit, a switch's thumb. */
  crossfade: 200,
  /** Unhurried entrances: a sheet rising, the launch word, the horizon easing to a new line. */
  entranceSlow: 450,
  /** Branded launch moment shown after local data is ready. */
  brandMoment: 1100,
  /** Settling: the arrival words returning, the sky turning between light and dark. */
  settle: 900,
} as const;

export const easings = {
  /** Strong ease-out for entrances and anything answering the user. */
  enter: Easing.bezier(0.23, 1, 0.32, 1),
  /** Strong ease-out for feedback and small exits. */
  exit: Easing.bezier(0.23, 1, 0.32, 1),
  /** Strong ease-in-out for functional movement and state interpolation. */
  move: Easing.bezier(0.77, 0, 0.175, 1),
  /** Quiet ease-in-out for the brand's ambient breathing motion. */
  ambient: Easing.inOut(Easing.ease),
} as const;

/**
 * Reanimated applies an animation with `ReduceMotion.Always` instantly, which
 * lets a view keep its animation prop while a Moss setting turns motion off.
 */
export function motionUnless(skip: boolean) {
  return skip ? ReduceMotion.Always : ReduceMotion.System;
}
