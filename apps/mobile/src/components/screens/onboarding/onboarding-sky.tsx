import { useFocusEffect } from "expo-router";
import { useIsFocused } from "expo-router/react-navigation";
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useRef,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { LivingHorizon, useSkyControls, type SkyControls } from "@/components/ui/moss/sky/living-horizon";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { useAdaptiveLayout } from "@/lib/hinge";

/** First light: onboarding always opens at dawn. */
const ONBOARDING_HOUR = 6.6;
const ONBOARDING_VEIL = 0.08;
/** The share of the welcome lens, from its centre, that the shader draws as glass. */
const LENS_GLASS_RATIO = 0.46;

type OnboardingSky = {
  controls: SkyControls;
  frame: RefObject<ComponentRef<typeof View> | null>;
};

const OnboardingSkyContext = createContext<OnboardingSky | null>(null);

/**
 * One sky behind every onboarding step, so it stays put while the steps slide
 * past. While the welcome lens shows, the horizon runs through its centre.
 */
export function OnboardingSkyProvider({ children }: { children: ReactNode }) {
  const layout = useAdaptiveLayout();
  const controls = useSkyControls();
  const frame = useRef<ComponentRef<typeof View>>(null);
  const restingHorizon = layout === "tabletop" ? 0.42 : layout === "stacked" ? 0.36 : 0.5;
  const value = useMemo(() => ({ controls, frame }), [controls]);

  return (
    <View ref={frame} className="flex-1 bg-background">
      <LivingHorizon
        controls={controls}
        veil={ONBOARDING_VEIL}
        hour={ONBOARDING_HOUR}
        horizon={restingHorizon}
        keepLightRight={layout !== "stacked"}
      />
      <OnboardingSkyContext value={value}>{children}</OnboardingSkyContext>
    </View>
  );
}

function useOnboardingSky() {
  const sky = use(OnboardingSkyContext);
  if (!sky) {
    throw new Error("Onboarding steps must render inside OnboardingSkyProvider.");
  }
  return sky;
}

/** A ring the sky refracts through, which sets the welcome step's horizon. */
export function WelcomeLens({ size }: { size: number }) {
  const { foreground } = useThemeColors();
  const { controls, frame } = useOnboardingSky();
  const isFocused = useIsFocused();
  const lens = useRef<ComponentRef<typeof View>>(null);

  // A step that has slid away under the next one still lays out, and must not move the shared sky's lens.
  const measure = useCallback(() => {
    const target = frame.current;
    if (!target || !isFocused) {
      return;
    }
    lens.current?.measureLayout(target, (left, top, width, height) => {
      controls.lensX.set(left + width / 2);
      controls.lensY.set(top + height / 2);
      controls.lensRadius.set(width * LENS_GLASS_RATIO);
    });
  }, [controls, frame, isFocused]);

  useFocusEffect(
    useCallback(() => {
      measure();
      return () => controls.lensRadius.set(0);
    }, [controls, measure]),
  );

  return (
    <View ref={lens} onLayout={measure} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        <Circle r={92} fill="none" stroke={foreground} strokeOpacity={0.3} strokeWidth={1} />
      </Svg>
    </View>
  );
}
