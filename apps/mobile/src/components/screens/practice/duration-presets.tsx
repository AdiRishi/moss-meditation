import { Text, View } from "react-native";

import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { TABULAR_NUMERALS } from "@/components/ui/typography";
import {
  MAX_SESSION_MINUTES,
  MIN_SESSION_MINUTES,
  SESSION_DURATION_PRESETS,
  clampSessionMinutes,
} from "@/domain/meditation";
import { cn } from "@/lib/cn";

type DurationPresetsProps = {
  minutes: number;
  onChange: (minutes: number) => void;
};

export function DurationPresets({ minutes, onChange }: DurationPresetsProps) {
  const step = (amount: number) => onChange(clampSessionMinutes(minutes + amount));

  return (
    <View
      accessibilityLabel="Duration"
      className="w-full max-w-[420px] flex-row items-center justify-between self-center"
    >
      <MossPressable
        accessibilityRole="button"
        accessibilityLabel="One minute less"
        accessibilityState={{ disabled: minutes <= MIN_SESSION_MINUTES }}
        disabled={minutes <= MIN_SESSION_MINUTES}
        feedback="scale"
        pressedScale={0.94}
        className="size-11 items-center justify-center rounded-full"
        onPress={() => step(-1)}
      >
        <Text className="font-sans text-[22px] font-light text-muted">−</Text>
      </MossPressable>
      {SESSION_DURATION_PRESETS.map((preset) => {
        const selected = preset === minutes;
        return (
          <MossPressable
            key={preset}
            accessibilityRole="radio"
            accessibilityLabel={`${preset} minutes`}
            accessibilityState={{ checked: selected }}
            feedback="scale"
            pressedScale={0.94}
            className={cn(
              "size-11 items-center justify-center rounded-full",
              selected ? "bg-action" : "border border-line-soft bg-fill",
            )}
            onPress={() => onChange(preset)}
          >
            <Text
              className={cn("font-sans text-[15px] font-medium", selected ? "text-action-ink" : "text-foreground")}
              style={TABULAR_NUMERALS}
            >
              {preset}
            </Text>
          </MossPressable>
        );
      })}
      <MossPressable
        accessibilityRole="button"
        accessibilityLabel="One minute more"
        accessibilityState={{ disabled: minutes >= MAX_SESSION_MINUTES }}
        disabled={minutes >= MAX_SESSION_MINUTES}
        feedback="scale"
        pressedScale={0.94}
        className="size-11 items-center justify-center rounded-full"
        onPress={() => step(1)}
      >
        <Text className="font-sans text-[22px] font-light text-muted">+</Text>
      </MossPressable>
    </View>
  );
}
