import { Canvas, Fill, Shader, useCanvasRef } from "@shopify/react-native-skia";
import { useIsFocused } from "expo-router/react-navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AppState, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import {
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useUniwind } from "uniwind";

import { durations, easings } from "@/lib/motion";
import { useReducedMotionPreference } from "@/providers/meditation-provider";

import { DARK_ROOM, LIGHT_ROOM, mixScenes, mixVec3, scenesAtHour } from "./sky-scenes";
import { SKY_EFFECT } from "./sky-shader";
import { useShaderClock } from "./use-shader-clock";

/**
 * What a screen tells the sky. The lens is in layout points relative to the
 * horizon's own frame; a radius of 0 means there is no lens.
 */
export type SkyControls = {
  lensX: SharedValue<number>;
  lensY: SharedValue<number>;
  lensRadius: SharedValue<number>;
  /** 0 is the lens at rest on Today; 1 is the lens opened into the sanctuary. */
  open: SharedValue<number>;
  /** The one-breath hold that begins a sit, from 0 to 1. */
  hold: SharedValue<number>;
  /** The final stretch of a sit, when light rises from below. */
  end: SharedValue<number>;
  /** Brightness of the breathing light. */
  orb: SharedValue<number>;
  /** 1 lets the light exhale to rest, as when a sit is paused. */
  rest: SharedValue<number>;
  /** Seconds since the completion sound began, or -1 for no ripple. */
  pulse: SharedValue<number>;
};

type SkyControlValues = { [Key in keyof SkyControls]: number };

export function useSkyControls(initial: Partial<SkyControlValues> = {}): SkyControls {
  const lensX = useSharedValue(initial.lensX ?? 0);
  const lensY = useSharedValue(initial.lensY ?? 0);
  const lensRadius = useSharedValue(initial.lensRadius ?? 0);
  const open = useSharedValue(initial.open ?? 0);
  const hold = useSharedValue(initial.hold ?? 0);
  const end = useSharedValue(initial.end ?? 0);
  const orb = useSharedValue(initial.orb ?? 0.45);
  const rest = useSharedValue(initial.rest ?? 0);
  const pulse = useSharedValue(initial.pulse ?? -1);

  return useMemo(
    () => ({ lensX, lensY, lensRadius, open, hold, end, orb, rest, pulse }),
    [lensX, lensY, lensRadius, open, hold, end, orb, rest, pulse],
  );
}

// Soft light survives undersampling: the canvas renders at half its layout
// size and the wrapper scales it back up.
const RESOLUTION_SCALE = 0.5;
const CLOCK_FPS = 30;
// A frozen clock still shows a composed mid-drift frame for reduced motion.
const STILL_FRAME_SECONDS = 47;
const BREATH_SECONDS = 10.5;
const INHALE_SHARE = 0.4;
const HOUR_REFRESH_MS = 5 * 60_000;
// Dawn and dusk glow less in the dark theme so light text stays legible over it.
const DARK_GLOW_DIMMING = 0.15;

function easeHalfCosine(progress: number) {
  "worklet";
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)));
}

/** One slow breath: about four seconds in, six out. */
function breathAt(seconds: number) {
  "worklet";
  const phase = (seconds % BREATH_SECONDS) / BREATH_SECONDS;
  return phase < INHALE_SHARE
    ? easeHalfCosine(phase / INHALE_SHARE)
    : 1 - easeHalfCosine((phase - INHALE_SHARE) / (1 - INHALE_SHARE));
}

function fractionalHourNow() {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

function subscribeToClock(onChange: () => void) {
  const interval = setInterval(onChange, HOUR_REFRESH_MS);
  // Timers pause in the background, so the hour is read again on return.
  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      onChange();
    }
  });
  return () => {
    clearInterval(interval);
    subscription.remove();
  };
}

const subscribeToNothing = () => () => undefined;

/** The hour for the sky, read again on every render, such as when its screen regains focus. */
function useFractionalHour(pinnedHour: number | undefined, isFocused: boolean) {
  const hour = useSyncExternalStore(
    pinnedHour === undefined && isFocused ? subscribeToClock : subscribeToNothing,
    fractionalHourNow,
  );
  return pinnedHour ?? hour;
}

type LivingHorizonProps = {
  controls: SkyControls;
  /** Softens the sky toward the page, for screens that are mostly reading. */
  veil?: number;
  /** The horizon as a fraction of the height when no lens sets it. Changes ease into place. */
  horizon?: number;
  /** Wide layouts keep the sun or moon on the lens side, clear of the text column. */
  keepLightRight?: boolean;
  /** Pins the sky to an hour instead of following the clock. */
  hour?: number;
  /** Still screens keep the light but stop the drift, which saves battery. */
  drifting?: boolean;
};

/**
 * The living horizon: sky and water lit for the hour of day, with the glass
 * lens and the dark breathing sanctuary drawn by the same shader. It fills its
 * parent and sits behind a screen's content.
 */
export function LivingHorizon({
  controls,
  veil = 0,
  horizon = 0.5,
  keepLightRight = false,
  hour,
  drifting = true,
}: LivingHorizonProps) {
  const { theme } = useUniwind();
  const reducedMotion = useReducedMotionPreference();
  const isFocused = useIsFocused();
  const canvas = useCanvasRef();
  const time = useShaderClock({
    fps: CLOCK_FPS,
    enabled: drifting && !reducedMotion && isFocused,
    startAt: STILL_FRAME_SECONDS,
  });
  const width = useSharedValue(1);
  const height = useSharedValue(1);
  // Android lays out the canvas only on a React size change, not a Reanimated style update.
  const [size, setSize] = useState({ width: 1, height: 1 });
  const canvasWidth = Math.max(1, Math.round(size.width * RESOLUTION_SCALE));
  const canvasHeight = Math.max(1, Math.round(size.height * RESOLUTION_SCALE));
  const isDark = theme === "dark";
  const dark = useSharedValue(isDark ? 1 : 0);
  const horizonLine = useSharedValue(horizon);
  const fractionalHour = useFractionalHour(hour, isFocused);
  const scenes = useMemo(() => scenesAtHour(fractionalHour), [fractionalHour]);

  useEffect(() => {
    dark.set(
      reducedMotion
        ? isDark
          ? 1
          : 0
        : withTiming(isDark ? 1 : 0, { duration: durations.settle, easing: easings.ambient }),
    );
  }, [dark, isDark, reducedMotion]);

  // A hidden tab's canvas drops the frames drawn while it is off screen, such
  // as after a rotation or a theme change, and a still sky draws no others,
  // so the sky redraws when it regains focus or its canvas changes size.
  useEffect(() => {
    if (isFocused) {
      canvas.current?.redraw();
    }
  }, [canvas, isFocused, canvasWidth, canvasHeight]);

  useEffect(() => {
    horizonLine.set(
      reducedMotion ? horizon : withTiming(horizon, { duration: durations.entranceSlow, easing: easings.move }),
    );
  }, [horizon, horizonLine, reducedMotion]);

  // While a lens is drawn it sets the horizon, so the line eases back from the lens when it leaves.
  useAnimatedReaction(
    () => controls.lensRadius.get() > 0,
    (hasLens, hadLens) => {
      if (hadLens !== true || hasLens) {
        return;
      }
      horizonLine.set(controls.lensY.get() / Math.max(1, height.get()));
      horizonLine.set(
        reducedMotion ? horizon : withTiming(horizon, { duration: durations.entranceSlow, easing: easings.move }),
      );
    },
  );

  const uniforms = useDerivedValue(() => {
    const scale = RESOLUTION_SCALE;
    const w = Math.max(1, Math.round(width.get() * scale));
    const h = Math.max(1, Math.round(height.get() * scale));
    const darkness = dark.get();
    const scene = mixScenes(scenes.light, scenes.dark, darkness);
    const room = {
      top: mixVec3(LIGHT_ROOM.sanctuaryTop, DARK_ROOM.sanctuaryTop, darkness),
      bottom: mixVec3(mixVec3(LIGHT_ROOM.sanctuaryBottom, DARK_ROOM.sanctuaryBottom, darkness), scene.skyHorizon, 0.2),
      base: mixVec3(LIGHT_ROOM.base, DARK_ROOM.base, darkness),
    };

    const ring = controls.lensRadius.get() * scale;
    const x = controls.lensX.get() * scale;
    const y = controls.lensY.get() * scale;
    const open = controls.open.get();
    const hold = reducedMotion ? 0 : controls.hold.get() * (1 - open);
    const farthestCorner = Math.max(
      Math.hypot(x, y),
      Math.hypot(w - x, y),
      Math.hypot(x, h - y),
      Math.hypot(w - x, h - y),
    );
    const resting = ring * (1 + 0.04 * hold);
    const radius = ring > 0 ? resting + (farthestCorner + 60 * scale - resting) * open : 0;
    const cycle = reducedMotion ? 0.5 : breathAt(time.get());
    const breath = (cycle + (1 - cycle) * hold) * (1 - controls.rest.get()) + 0.3 * controls.rest.get();

    return {
      uRes: [w, h],
      uTime: time.get(),
      uHorizon: ring > 0 ? y / h : horizonLine.get(),
      uGlowStr: scene.glowStrength * (1 - DARK_GLOW_DIMMING * darkness),
      uDisc: scene.disc,
      uStars: scene.stars,
      uMistAmt: scene.mistAmount,
      uSkyTop: scene.skyTop,
      uSkyHor: scene.skyHorizon,
      uGlow: scene.glow,
      uWater: scene.water,
      uMist: scene.mist,
      uSanctA: room.top,
      uSanctB: room.bottom,
      uBase: room.base,
      uLight: [keepLightRight ? Math.abs(scene.lightX) : scene.lightX, scene.lightY],
      uLens: [x, y, radius],
      uRing: ring,
      uOpen: open,
      uHold: hold,
      uBreath: breath,
      uEnd: controls.end.get(),
      uVeil: veil,
      uPulse: reducedMotion ? -1 : controls.pulse.get(),
      uOrb: controls.orb.get(),
      uDark: darkness,
    };
  });

  const onLayout = (event: LayoutChangeEvent) => {
    const next = {
      width: Math.max(1, event.nativeEvent.layout.width),
      height: Math.max(1, event.nativeEvent.layout.height),
    };
    width.set(next.width);
    height.set(next.height);
    setSize(next);
  };

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      className="overflow-hidden bg-background"
      onLayout={onLayout}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      accessibilityIgnoresInvertColors
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: canvasWidth,
          height: canvasHeight,
          transform: [{ scale: 1 / RESOLUTION_SCALE }],
          transformOrigin: "left top",
        }}
      >
        <Canvas ref={canvas} style={StyleSheet.absoluteFill}>
          <Fill>
            <Shader source={SKY_EFFECT} uniforms={uniforms} />
          </Fill>
        </Canvas>
      </View>
    </View>
  );
}

/** The veiled sky behind reading screens such as Rhythm and Settings. */
export function PageSky() {
  const controls = useSkyControls();
  return <LivingHorizon controls={controls} veil={0.62} horizon={1.25} drifting={false} />;
}
