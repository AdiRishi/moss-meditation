import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AdaptiveSplit } from "@/components/adaptive-split";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { PracticeCalendar, calendarMonthOf } from "@/components/screens/rhythm/practice-calendar";
import { DayReadout, RhythmScoreView } from "@/components/screens/rhythm/rhythm-score";
import { SessionLog } from "@/components/screens/rhythm/session-log";
import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { SegmentedControl } from "@/components/ui/moss/segmented-control";
import { PageSky } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { fromLocalDateKey, toLocalDateKey } from "@/domain/date-time";
import { anchorsFromPracticeTimes, buildRhythmDay, buildRhythmScore, type RhythmRange } from "@/domain/rhythm";
import { rhythmDetail, rhythmStatement } from "@/domain/rhythm-language";
import { useRhythmInput } from "@/hooks/use-rhythm-input";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { useAdaptiveLayout } from "@/lib/hinge";

const RANGES = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
] as const;

export function RhythmScreen() {
  const router = useRouter();
  const layout = useAdaptiveLayout();
  const colors = useThemeColors();
  const input = useRhythmInput();
  const [range, setRange] = useState<RhythmRange>("week");
  const [selectedDateKey, setSelectedDateKey] = useState(() => toLocalDateKey(input.nowMs));
  const [month, setMonth] = useState(() => calendarMonthOf(input.nowMs));
  const anchors = anchorsFromPracticeTimes(input.practiceTimes);
  const score = buildRhythmScore(range, input);

  const selectDay = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setMonth(calendarMonthOf(fromLocalDateKey(dateKey).getTime()));
  };

  const summary = (
    <ScreenScrollView contentClassName="max-w-[640px] gap-0">
      <View className="mb-3.5 min-h-11 flex-row items-center justify-between gap-3">
        <Typography accessibilityRole="header" variant="title">
          Rhythm
        </Typography>
        <SegmentedControl accessibilityLabel="Range" options={RANGES} value={range} onChange={setRange} compact />
      </View>
      <Typography variant="h2">{rhythmStatement(score)}</Typography>
      <Typography variant="support" className="mt-2.5">
        {rhythmDetail(score, anchors)}
      </Typography>
      <RhythmScoreView
        score={score}
        anchors={anchors}
        selectedDateKey={selectedDateKey}
        onSelectDay={selectDay}
        nowMs={input.nowMs}
        stripHeight={layout === "stacked" ? 52 : layout === "tabletop" ? 44 : 58}
      />
      {layout === "side-by-side" ? null : <DayReadout day={buildRhythmDay(selectedDateKey, input)} anchors={anchors} />}
      {layout === "stacked" ? (
        <MossPressable
          accessibilityRole="button"
          accessibilityLabel="Calendar and session log"
          feedback="scale"
          pressedScale={0.98}
          className="mt-3.5 h-[52px] flex-row items-center justify-between rounded-full border border-line-soft bg-fill px-[18px]"
          onPress={() => router.push({ pathname: "/progress/history", params: { date: selectedDateKey } })}
        >
          <Text className="font-sans text-[15px] font-medium text-foreground">Calendar and session log</Text>
          <MossIcon name="forward" size={14} tintColor={colors.muted} />
        </MossPressable>
      ) : null}
    </ScreenScrollView>
  );

  return (
    <View className="flex-1 bg-background">
      <PageSky />
      <AdaptiveSplit
        primary={summary}
        secondary={
          <ScreenScrollView contentClassName="max-w-[640px] gap-0">
            <PracticeCalendar
              input={input}
              month={month}
              onMonthChange={setMonth}
              selectedDateKey={selectedDateKey}
              onSelectDay={selectDay}
            />
            <SessionLog input={input} anchors={anchors} selectedDateKey={selectedDateKey} />
          </ScreenScrollView>
        }
      />
    </View>
  );
}
