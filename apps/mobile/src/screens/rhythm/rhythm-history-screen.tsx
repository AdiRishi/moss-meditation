import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { ScreenScrollView } from "@/components/screen-scroll-view";
import { PracticeCalendar, calendarMonthOf } from "@/components/screens/rhythm/practice-calendar";
import { SessionLog } from "@/components/screens/rhythm/session-log";
import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { PageSky } from "@/components/ui/moss/sky/living-horizon";
import { fromLocalDateKey, toLocalDateKey } from "@/domain/date-time";
import { anchorsFromPracticeTimes } from "@/domain/rhythm";
import { useRhythmInput } from "@/hooks/use-rhythm-input";
import { useThemeColors } from "@/hooks/use-theme-colors";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** The calendar and session log, pushed from Rhythm on a phone. */
export function RhythmHistoryScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const input = useRhythmInput();
  const [selectedDateKey, setSelectedDateKey] = useState(() =>
    date && DATE_KEY.test(date) ? date : toLocalDateKey(input.nowMs),
  );
  const [month, setMonth] = useState(() => calendarMonthOf(fromLocalDateKey(selectedDateKey).getTime()));

  return (
    <View className="flex-1 bg-background">
      <PageSky />
      <ScreenScrollView contentClassName="max-w-[640px] gap-0">
        <MossPressable
          accessibilityRole="button"
          accessibilityLabel="Back to Rhythm"
          feedback="dim"
          className="-ml-1.5 h-11 flex-row items-center gap-1 self-start pr-2.5"
          onPress={() => router.back()}
        >
          <MossIcon name="back" size={16} tintColor={colors.muted} />
          <Text className="font-sans text-[15px] font-medium text-muted">Rhythm</Text>
        </MossPressable>
        <PracticeCalendar
          input={input}
          month={month}
          onMonthChange={setMonth}
          selectedDateKey={selectedDateKey}
          onSelectDay={setSelectedDateKey}
        />
        <SessionLog
          input={input}
          anchors={anchorsFromPracticeTimes(input.practiceTimes)}
          selectedDateKey={selectedDateKey}
        />
      </ScreenScrollView>
    </View>
  );
}
