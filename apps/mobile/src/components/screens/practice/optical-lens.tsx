import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import Animated, { useAnimatedProps, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, G, Line } from "react-native-svg";

import { useThemeColors } from "@/hooks/use-theme-colors";

import { useLensFrame } from "./practice-stage";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedG = Animated.createAnimatedComponent(G);

const VIEWBOX = 260;
const RING_RADIUS = 104;
const BREATH_RADIUS = 124;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const BREATH_CIRCUMFERENCE = 2 * Math.PI * BREATH_RADIUS;
/** The share of the lens, from its centre, that the shader treats as glass. */
export const LENS_GLASS_RATIO = RING_RADIUS / VIEWBOX;
/** Touches beyond this share of the radius land on the rim, which sets the time. */
export const LENS_RIM_RATIO = 84 / 130;
/** Below this size the words inside the lens shrink with it. */
const FULL_TYPE_SIZE = 240;

const TICKS = Array.from({ length: 60 }, (_, index) => {
  const major = index % 5 === 0;
  const angle = (index / 60) * Math.PI * 2;
  const outer = major ? 118 : 114.5;
  return {
    major,
    x1: Math.sin(angle) * 111,
    y1: -Math.cos(angle) * 111,
    x2: Math.sin(angle) * outer,
    y2: -Math.cos(angle) * outer,
  };
});

type OpticalLensProps = Omit<ViewProps, "children"> & {
  size: number;
  /** How much of the ring is drawn, from 0 to 1. */
  progress: SharedValue<number>;
  /** The dial's ticks and knob, shown while a sit's length can still change. */
  dial?: boolean | undefined;
  children: ReactNode;
};

/**
 * The glass lens: a ring that shows the length of a sit, set over the living
 * horizon so the sky refracts through it. It reports its centre and radius to
 * the stage's sky, and reads the hold and the opening from the stage's sky
 * controls.
 */
export function OpticalLens({ size, progress, dial = false, children, ...viewProps }: OpticalLensProps) {
  const { foreground, accentForeground } = useThemeColors();
  const { controls, frame, register, remeasure } = useLensFrame();
  const { hold, open } = controls;
  const lens = useRef<ComponentRef<typeof View>>(null);

  useEffect(
    () =>
      register(() => {
        const target = frame.current;
        if (!target) {
          return;
        }
        lens.current?.measureLayout(target, (left, top, width, height) => {
          controls.lensX.set(left + width / 2);
          controls.lensY.set(top + height / 2);
          controls.lensRadius.set(width * LENS_GLASS_RATIO);
        });
      }),
    [controls, frame, register],
  );

  const dialProps = useAnimatedProps(() => ({ opacity: dial ? Math.max(0, 1 - hold.get() * 2.4) : 0 }));
  const arcProps = useAnimatedProps(() => {
    const fraction = Math.min(1, Math.max(0, progress.get()));
    return {
      strokeDashoffset: RING_CIRCUMFERENCE * (1 - fraction),
      strokeOpacity: fraction > 0.002 ? 1 : 0,
      strokeWidth: 1.5 + 0.9 * (1 - open.get()),
    };
  });
  const knobProps = useAnimatedProps(() => {
    const angle = Math.min(1, Math.max(0, progress.get())) * Math.PI * 2;
    return {
      cx: Math.sin(angle) * RING_RADIUS,
      cy: -Math.cos(angle) * RING_RADIUS,
      opacity: dial ? Math.max(0, 1 - hold.get() * 2.4) : 0,
    };
  });
  const breathProps = useAnimatedProps(() => ({
    strokeDashoffset: BREATH_CIRCUMFERENCE * (1 - hold.get()),
    opacity: Math.min(hold.get() * 40, 1) * Math.max(0, 1 - open.get() * 5),
  }));

  return (
    <View
      ref={lens}
      pointerEvents="box-only"
      onLayout={remeasure}
      style={{ width: size, height: size }}
      className="items-center justify-center rounded-full"
      {...viewProps}
    >
      <Svg
        width={size}
        height={size}
        viewBox={`${-VIEWBOX / 2} ${-VIEWBOX / 2} ${VIEWBOX} ${VIEWBOX}`}
        style={{ position: "absolute", overflow: "visible" }}
      >
        <AnimatedG animatedProps={dialProps}>
          {TICKS.map((tick, index) => (
            <Line
              key={index}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={foreground}
              strokeOpacity={tick.major ? 0.5 : 0.22}
              strokeWidth={1}
              strokeLinecap="round"
            />
          ))}
        </AnimatedG>
        <Circle r={RING_RADIUS} fill="none" stroke={foreground} strokeOpacity={0.24} strokeWidth={1} />
        <AnimatedCircle
          animatedProps={arcProps}
          r={RING_RADIUS}
          fill="none"
          stroke={foreground}
          strokeLinecap="round"
          strokeDasharray={[RING_CIRCUMFERENCE, RING_CIRCUMFERENCE]}
          transform="rotate(-90)"
        />
        <AnimatedCircle
          animatedProps={breathProps}
          r={BREATH_RADIUS}
          fill="none"
          stroke={foreground}
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeDasharray={[BREATH_CIRCUMFERENCE, BREATH_CIRCUMFERENCE]}
          transform="rotate(-90)"
        />
        <AnimatedCircle animatedProps={knobProps} r={7.5} fill={accentForeground} stroke={foreground} strokeWidth={2} />
      </Svg>
      <View style={size < FULL_TYPE_SIZE ? { transform: [{ scale: size / FULL_TYPE_SIZE }] } : undefined}>
        {children}
      </View>
    </View>
  );
}
