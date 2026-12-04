import { Text, View } from "react-native";

import { DayRing } from "@/components/ui/moss/day-ring";
import type { RhythmScore } from "@/domain/rhythm";
import { weekSoFar } from "@/domain/rhythm-language";
import { cn } from "@/lib/cn";

const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/** This week's day rings, for the wide Today pane. */
export function WeekMini({ score }: { score: RhythmScore }) {
  return (
    <View>
      <View
        className="max-w-[300px] flex-row"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {score.days.map((day) => (
          <View key={day.dateKey} className="flex-1 items-center gap-1.5">
            <Text
              className={cn(
                "font-sans text-[11px] leading-[14px] font-medium",
                day.isToday ? "text-foreground" : "text-faint",
              )}
            >
              {WEEKDAY_LETTERS[day.weekday]}
            </Text>
            <DayRing day={day} />
          </View>
        ))}
      </View>
      <Text className="mt-2.5 font-sans text-sm leading-[21px] text-muted">{weekSoFar(score)}</Text>
    </View>
  );
}
