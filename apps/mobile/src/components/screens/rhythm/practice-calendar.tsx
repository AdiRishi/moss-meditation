import { Pressable, Text, View } from "react-native";

import { DayRing } from "@/components/ui/moss/day-ring";
import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { toLocalDateKey } from "@/domain/date-time";
import { buildRhythmDays, type RhythmInput } from "@/domain/rhythm";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { cn } from "@/lib/cn";

import { longDate, monthTitle } from "./rhythm-format";

const WEEKDAY_HEADERS = ["M", "T", "W", "T", "F", "S", "S"];

export type CalendarMonth = { year: number; month: number };

export function calendarMonthOf(timeMs: number): CalendarMonth {
  const date = new Date(timeMs);
  return { year: date.getFullYear(), month: date.getMonth() };
}

function monthIndex({ year, month }: CalendarMonth) {
  return year * 12 + month;
}

type PracticeCalendarProps = {
  input: RhythmInput;
  month: CalendarMonth;
  onMonthChange: (month: CalendarMonth) => void;
  selectedDateKey: string;
  onSelectDay: (dateKey: string) => void;
};

/** A month of day rings. Months before the first sit and after this one stay out of reach. */
export function PracticeCalendar({ input, month, onMonthChange, selectedDateKey, onSelectDay }: PracticeCalendarProps) {
  const colors = useThemeColors();
  const first = new Date(month.year, month.month, 1);
  const dayCount = new Date(month.year, month.month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const dateKeys = Array.from({ length: dayCount }, (_, index) =>
    toLocalDateKey(new Date(month.year, month.month, index + 1).getTime()),
  );
  const days = buildRhythmDays(dateKeys, input);
  const earliest = Math.min(
    monthIndex(calendarMonthOf(input.nowMs)),
    ...input.sessions.map((session) => monthIndex(calendarMonthOf(session.startedAtMs))),
  );
  const canGoBack = monthIndex(month) > earliest;
  const canGoForward = monthIndex(month) < monthIndex(calendarMonthOf(input.nowMs));
  const step = (amount: number) => {
    const next = new Date(month.year, month.month + amount, 1);
    onMonthChange({ year: next.getFullYear(), month: next.getMonth() });
  };

  return (
    <View>
      <View className="min-h-11 flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-serif text-[22px] leading-7 text-foreground">
          {monthTitle(first)}
        </Text>
        <View className="flex-row gap-1">
          <MossPressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            accessibilityState={{ disabled: !canGoBack }}
            disabled={!canGoBack}
            feedback="dim"
            className={cn("size-10 items-center justify-center rounded-full", !canGoBack && "opacity-25")}
            onPress={() => step(-1)}
          >
            <MossIcon name="back" size={16} tintColor={colors.muted} />
          </MossPressable>
          <MossPressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: !canGoForward }}
            disabled={!canGoForward}
            feedback="dim"
            className={cn("size-10 items-center justify-center rounded-full", !canGoForward && "opacity-25")}
            onPress={() => step(1)}
          >
            <MossIcon name="forward" size={16} tintColor={colors.muted} />
          </MossPressable>
        </View>
      </View>
      <View className="mt-1 flex-row flex-wrap">
        {WEEKDAY_HEADERS.map((letter, index) => (
          <Text
            key={index}
            className="h-[22px] w-[14.2857%] text-center font-sans text-[11px] leading-[22px] font-medium text-faint"
          >
            {letter}
          </Text>
        ))}
        {Array.from({ length: lead }, (_, index) => (
          <View key={`lead-${index}`} className="h-[42px] w-[14.2857%]" />
        ))}
        {days.map((day, index) => {
          const selected = day.dateKey === selectedDateKey;
          return (
            <Pressable
              key={day.dateKey}
              accessibilityRole="button"
              accessibilityLabel={`${longDate(new Date(month.year, month.month, index + 1))}, ${day.sessions.length} ${day.sessions.length === 1 ? "sit" : "sits"}`}
              accessibilityState={{ selected }}
              className="h-[42px] w-[14.2857%] items-center justify-center"
              onPress={() => onSelectDay(day.dateKey)}
            >
              {selected ? <View className="absolute size-10 rounded-full bg-fill-strong" /> : null}
              <View className="absolute">
                <DayRing day={day} size={34} inCalendar />
              </View>
              <Text
                className={cn(
                  "font-sans text-[13px]",
                  day.isToday ? "font-semibold text-foreground" : day.isFuture ? "text-faint" : "text-muted",
                )}
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {index + 1}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
