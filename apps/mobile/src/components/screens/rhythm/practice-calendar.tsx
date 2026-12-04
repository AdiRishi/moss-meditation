import { Pressable, Text, View } from "react-native";

import { DayRing } from "@/components/ui/moss/day-ring";
import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { TABULAR_NUMERALS } from "@/components/ui/typography";
import { fromLocalDateKey, toLocalDateKey } from "@/domain/date-time";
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
  const cells = [...Array.from({ length: lead }, () => null), ...days];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, index) => {
    const week = cells.slice(index * 7, index * 7 + 7);
    return [...week, ...Array.from({ length: 7 - week.length }, () => null)];
  });
  const earliest = Math.min(
    monthIndex(calendarMonthOf(input.nowMs)),
    ...input.sessions.map((session) => monthIndex(calendarMonthOf(fromLocalDateKey(session.localDate).getTime()))),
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
            hitSlop={2}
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
            hitSlop={2}
            className={cn("size-10 items-center justify-center rounded-full", !canGoForward && "opacity-25")}
            onPress={() => step(1)}
          >
            <MossIcon name="forward" size={16} tintColor={colors.muted} />
          </MossPressable>
        </View>
      </View>
      <View className="mt-1 flex-row">
        {WEEKDAY_HEADERS.map((letter, index) => (
          <Text
            key={index}
            className="h-[22px] flex-1 text-center font-sans text-[11px] leading-[22px] font-medium text-faint"
          >
            {letter}
          </Text>
        ))}
      </View>
      {weeks.map((week, weekIndex) => (
        <View key={weekIndex} className="flex-row">
          {week.map((day, dayIndex) => {
            if (!day) {
              return <View key={dayIndex} className="h-[42px] flex-1" />;
            }
            const selected = day.dateKey === selectedDateKey;
            const dayOfMonth = weekIndex * 7 + dayIndex - lead + 1;
            return (
              <Pressable
                key={day.dateKey}
                accessibilityRole="button"
                accessibilityLabel={`${longDate(new Date(month.year, month.month, dayOfMonth))}, ${day.sessions.length} ${day.sessions.length === 1 ? "sit" : "sits"}`}
                accessibilityState={{ selected }}
                className="h-[42px] flex-1 items-center justify-center"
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
                  style={TABULAR_NUMERALS}
                >
                  {dayOfMonth}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
