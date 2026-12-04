import { Text, View } from "react-native";

import { cn } from "@/lib/cn";

import { MossPressable } from "./moss-pressable";

type Option<Value extends string | number> = { value: Value; label: string };

type SegmentedControlProps<Value extends string | number> = {
  accessibilityLabel: string;
  options: readonly Option<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  /** Shorter segments for a page header. */
  compact?: boolean;
  className?: string;
};

export function SegmentedControl<Value extends string | number>({
  accessibilityLabel,
  options,
  value,
  onChange,
  compact = false,
  className,
}: SegmentedControlProps<Value>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className={cn("flex-row gap-0.5 rounded-full border border-line-soft bg-fill p-[3px]", className)}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <MossPressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            feedback="dim"
            className={cn(
              "flex-1 items-center justify-center rounded-full px-3.5",
              compact ? "h-8" : "h-9",
              selected && "bg-action",
            )}
            onPress={() => onChange(option.value)}
          >
            <Text
              numberOfLines={1}
              className={cn("font-sans text-[13.5px] font-medium", selected ? "text-action-ink" : "text-muted")}
            >
              {option.label}
            </Text>
          </MossPressable>
        );
      })}
    </View>
  );
}
