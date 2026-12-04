import { Pressable, Text } from "react-native";
import Animated, { useAnimatedProps, type SharedValue } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { useThemeColors } from "@/hooks/use-theme-colors";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RADIUS = 14;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type HoldPadProps = {
  hold: SharedValue<number>;
  caption: string;
  onHoldStart: () => void;
  onHoldEnd: () => void;
};

/** The flat half's place to hold and begin, in tabletop posture. */
export function HoldPad({ hold, caption, onHoldStart, onHoldEnd }: HoldPadProps) {
  const { foreground } = useThemeColors();
  const progressProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - hold.get()),
    opacity: Math.min(hold.get() * 40, 1),
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={caption}
      onPressIn={onHoldStart}
      onPressOut={onHoldEnd}
      className="h-[76px] w-full flex-row items-center justify-center gap-3.5 rounded-full border border-line bg-fill"
    >
      <Svg width={34} height={34} viewBox="-17 -17 34 34">
        <Circle r={RADIUS} fill="none" stroke={foreground} strokeOpacity={0.25} strokeWidth={1.2} />
        <AnimatedCircle
          animatedProps={progressProps}
          r={RADIUS}
          fill="none"
          stroke={foreground}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeDasharray={[CIRCUMFERENCE, CIRCUMFERENCE]}
          transform="rotate(-90)"
        />
      </Svg>
      <Text className="font-sans text-base font-medium text-foreground">{caption}</Text>
    </Pressable>
  );
}
