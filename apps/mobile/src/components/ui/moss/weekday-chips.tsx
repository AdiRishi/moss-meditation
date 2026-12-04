import { useState } from "react";
import { Text, View } from "react-native";

import type { Weekday } from "@/domain/meditation";
import { cn } from "@/lib/cn";

import { MossPressable } from "./moss-pressable";

const WEEKDAYS: readonly { day: Weekday; label: string; name: string }[] = [
  { day: 1, label: "M", name: "Monday" },
  { day: 2, label: "T", name: "Tuesday" },
  { day: 3, label: "W", name: "Wednesday" },
  { day: 4, label: "T", name: "Thursday" },
  { day: 5, label: "F", name: "Friday" },
  { day: 6, label: "S", name: "Saturday" },
  { day: 0, label: "S", name: "Sunday" },
];

const CHIP_SIZE = 42;
const CHIP_GAP = 4;

type WeekdayChipsProps = {
  selected: readonly Weekday[];
  onChange: (selected: Weekday[]) => void;
};

/** The days a person plans to sit. At least one day stays selected. */
export function WeekdayChips({ selected, onChange }: WeekdayChipsProps) {
  const toggle = (day: Weekday) => {
    if (!selected.includes(day)) {
      onChange([...selected, day]);
    } else if (selected.length > 1) {
      onChange(selected.filter((item) => item !== day));
    }
  };

  // Seven full chips overflow a narrow column, such as half an iPad mini, and
  // Yoga collapses flex items with an aspect ratio, so the row measures itself.
  const [rowWidth, setRowWidth] = useState<number | null>(null);
  const size = rowWidth
    ? Math.min(CHIP_SIZE, (rowWidth - CHIP_GAP * (WEEKDAYS.length - 1)) / WEEKDAYS.length)
    : CHIP_SIZE;

  return (
    <View
      accessibilityLabel="Days you plan to sit"
      className="max-w-[380px] flex-row justify-between"
      style={{ gap: CHIP_GAP }}
      onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
    >
      {WEEKDAYS.map(({ day, label, name }) => {
        const isOn = selected.includes(day);
        return (
          <MossPressable
            key={day}
            accessibilityRole="checkbox"
            accessibilityLabel={name}
            accessibilityState={{ checked: isOn }}
            feedback="scale"
            pressedScale={0.94}
            className={cn(
              "items-center justify-center rounded-full",
              isOn ? "bg-action" : "border border-line-soft bg-fill",
            )}
            style={{ width: size, height: size }}
            onPress={() => toggle(day)}
          >
            <Text className={cn("font-sans text-[13px] font-medium", isOn ? "text-action-ink" : "text-muted")}>
              {label}
            </Text>
          </MossPressable>
        );
      })}
    </View>
  );
}
