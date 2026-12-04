import { useEffect } from "react";
import { Pressable } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { cn } from "@/lib/cn";
import { durations, easings } from "@/lib/motion";
import { useReducedMotionPreference } from "@/providers/meditation-provider";

type MossSwitchProps = {
  accessibilityLabel: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
};

const THUMB_TRAVEL = 20;

export function MossSwitch({ accessibilityLabel, value, onValueChange, disabled = false }: MossSwitchProps) {
  const reducedMotion = useReducedMotionPreference();
  const position = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    position.set(
      reducedMotion
        ? value
          ? 1
          : 0
        : withTiming(value ? 1 : 0, { duration: durations.crossfade, easing: easings.move }),
    );
  }, [position, reducedMotion, value]);

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * THUMB_TRAVEL }] }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
      className={cn(
        "h-[30px] w-[50px] shrink-0 justify-center rounded-full border border-line-soft px-[3px]",
        value ? "bg-action" : "bg-fill-strong",
        disabled && "opacity-45",
      )}
    >
      <Animated.View
        style={thumbStyle}
        className={cn("size-6 rounded-full shadow-sm", value ? "bg-white dark:bg-action-ink" : "bg-white")}
      />
    </Pressable>
  );
}
