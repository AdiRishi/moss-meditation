import { useFocusEffect } from "expo-router";
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import { View, type LayoutChangeEvent } from "react-native";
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
  frameHeight: number;
  setLensHorizon: (fraction: number | null) => void;
};

const OnboardingSkyContext = createContext<OnboardingSky | null>(null);

/** One sky behind every onboarding step, so it stays put while the steps slide past. */
export function OnboardingSkyProvider({ children }: { children: ReactNode }) {
  const layout = useAdaptiveLayout();
  const controls = useSkyControls();
  const frame = useRef<ComponentRef<typeof View>>(null);
  const [frameHeight, setFrameHeight] = useState(1);
  const [lensHorizon, setLensHorizon] = useState<number | null>(null);
  const restingHorizon = layout === "tabletop" ? 0.42 : layout === "stacked" ? 0.36 : 0.5;
  const value = useMemo(() => ({ controls, frame, frameHeight, setLensHorizon }), [controls, frameHeight]);

  return (
    <View
      ref={frame}
      className="flex-1 bg-background"
      onLayout={(event: LayoutChangeEvent) => setFrameHeight(Math.max(1, event.nativeEvent.layout.height))}
    >
      <LivingHorizon
        controls={controls}
        veil={ONBOARDING_VEIL}
        hour={ONBOARDING_HOUR}
        horizon={lensHorizon ?? restingHorizon}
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
  const { controls, frame, frameHeight, setLensHorizon } = useOnboardingSky();
  const lens = useRef<ComponentRef<typeof View>>(null);

  const measure = useCallback(() => {
    const target = frame.current;
    if (!target) {
      return;
    }
    lens.current?.measureLayout(target, (left, top, width, height) => {
      const centreY = top + height / 2;
      controls.lensX.set(left + width / 2);
      controls.lensY.set(centreY);
      controls.lensRadius.set(width * LENS_GLASS_RATIO);
      setLensHorizon(centreY / frameHeight);
    });
  }, [controls, frame, frameHeight, setLensHorizon]);

  useFocusEffect(
    useCallback(() => {
      measure();
      return () => {
        controls.lensRadius.set(0);
        setLensHorizon(null);
      };
    }, [controls, measure, setLensHorizon]),
  );

  return (
    <View ref={lens} onLayout={measure} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        <Circle r={92} fill="none" stroke={foreground} strokeOpacity={0.3} strokeWidth={1} />
      </Svg>
    </View>
  );
}
