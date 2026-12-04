import { useEffect } from "react";
import { useFrameCallback, useSharedValue, type SharedValue } from "react-native-reanimated";

type ShaderClockOptions = {
  /** Cap uniform updates below the display refresh rate to save battery. */
  fps?: number;
  /** When false the frame callback is paused (reduced motion, off-screen). */
  enabled?: boolean;
  /** Seconds already elapsed at mount, so a frozen clock still shows a composed frame. */
  startAt?: number;
};

export function useShaderClock({
  fps = 30,
  enabled = true,
  startAt = 0,
}: ShaderClockOptions = {}): SharedValue<number> {
  const time = useSharedValue(startAt);
  const accumulatedMs = useSharedValue(0);

  // useFrameCallback's second argument is only honored at mount (it seeds a
  // ref), so a changing `enabled` must go through setActive — otherwise the
  // clock keeps ticking behind unfocused tabs.
  const frameCallback = useFrameCallback((frame) => {
    if (frame.timeSincePreviousFrame === null) {
      return;
    }
    const elapsedMs = accumulatedMs.get() + frame.timeSincePreviousFrame;
    if (elapsedMs >= 1000 / fps) {
      time.set(time.get() + elapsedMs / 1000);
      accumulatedMs.set(0);
    } else {
      accumulatedMs.set(elapsedMs);
    }
  }, false);

  useEffect(() => {
    frameCallback.setActive(enabled);
  }, [enabled, frameCallback]);

  return time;
}
