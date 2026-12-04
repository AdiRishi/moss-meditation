import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useSkyTextShadow } from "@/components/ui/sky-text";
import { TABULAR_NUMERALS } from "@/components/ui/typography";
import { formatMinuteOfDay } from "@/domain/date-time";
import type { PracticeTime } from "@/domain/meditation";
import {
  ON_TIME_WINDOW_MINUTES,
  alignSession,
  anchorTone,
  anchorsFromPracticeTimes,
  dayLinePosition,
  minuteOfDay,
  nextOpenSlot,
  sessionStartMinute,
  type AnchorTone,
  type RhythmDay,
} from "@/domain/rhythm";
import { slotStatus } from "@/domain/rhythm-language";
import { cn } from "@/lib/cn";
import { easings } from "@/lib/motion";
import { useReducedMotionPreference } from "@/providers/meditation-provider";

export const TONE_CLASSES = {
  dawn: { solid: "bg-dawn", soft: "bg-dawn-soft", ring: "border-dawn", text: "text-dawn" },
  dusk: { solid: "bg-dusk", soft: "bg-dusk-soft", ring: "border-dusk", text: "text-dusk" },
} as const satisfies Record<AnchorTone, Record<string, string>>;

const HOUR_MARKS = [
  { minute: 6 * 60, label: "6 am" },
  { minute: 12 * 60, label: "noon" },
  { minute: 18 * 60, label: "6 pm" },
];
const NOW_PULSE_MS = 3_600;

function percent(minute: number) {
  return `${(dayLinePosition(minute) * 100).toFixed(2)}%` as const;
}

function NowDot({ minute }: { minute: number }) {
  const reducedMotion = useReducedMotionPreference();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      pulse.set(0);
      return;
    }
    pulse.set(withRepeat(withTiming(1, { duration: NOW_PULSE_MS / 2, easing: easings.ambient }), -1, true));
    return () => cancelAnimation(pulse);
  }, [pulse, reducedMotion]);

  const haloStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.get() }], opacity: pulse.get() }));

  return (
    <View
      className="absolute top-1/2 -mt-[7.5px] -ml-[7.5px] size-[15px] items-center justify-center"
      style={{ left: percent(minute) }}
    >
      <Animated.View style={haloStyle} className="absolute size-[15px] rounded-full bg-fill-strong" />
      <View className="size-[5px] rounded-full bg-foreground" />
    </View>
  );
}

type DayLineProps = {
  day: RhythmDay;
  practiceTimes: readonly PracticeTime[];
  nowMs: number;
};

/**
 * Today from 5 AM to 11 PM: each anchor with its on-time window, every sit
 * taken, and a dot for now.
 */
export function DayLine({ day, practiceTimes, nowMs }: DayLineProps) {
  const skyShadow = useSkyTextShadow();
  const anchors = anchorsFromPracticeTimes(practiceTimes);
  const next = nextOpenSlot(day, nowMs);

  return (
    <View className="mt-[22px]">
      <View className="flex-row justify-between gap-3">
        {day.slots.length > 0 ? (
          day.slots.map((slot, index) => (
            <Text
              key={slot.anchor.id}
              className={cn(
                "min-w-0 font-sans text-[13px] leading-[18px] text-muted",
                index > 0 && index === day.slots.length - 1 && "text-right",
              )}
              style={[TABULAR_NUMERALS, skyShadow]}
            >
              <Text className="font-medium text-foreground">{slot.anchor.label}</Text>
              {`  ${formatMinuteOfDay(slot.anchor.minute)}\n`}
              {slotStatus(slot, slot === next, nowMs)}
            </Text>
          ))
        ) : (
          <Text className="font-sans text-[13px] leading-[18px] text-muted" style={skyShadow}>
            <Text className="font-medium text-foreground">No anchors today</Text>
            {"\nAny sit still shows here"}
          </Text>
        )}
      </View>
      <View
        className="relative mt-2 h-[26px]"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View className="absolute inset-x-0 top-1/2 h-px bg-line" />
        {day.slots.map(({ anchor }) => {
          const tone = TONE_CLASSES[anchor.tone];
          const start = dayLinePosition(anchor.minute - ON_TIME_WINDOW_MINUTES);
          const end = dayLinePosition(anchor.minute + ON_TIME_WINDOW_MINUTES);
          return (
            <View key={anchor.id} className="absolute inset-0">
              <View
                className={cn("absolute top-1/2 -mt-[7px] h-[14px] rounded-[7px]", tone.soft)}
                style={{ left: `${start * 100}%`, width: `${(end - start) * 100}%` }}
              />
              <View
                className={cn(
                  "absolute top-1/2 -mt-[5.5px] -ml-[5.5px] size-[11px] rounded-full border-[1.5px]",
                  tone.ring,
                )}
                style={{ left: percent(anchor.minute) }}
              />
            </View>
          );
        })}
        {day.sessions.map((session) => {
          const tone =
            TONE_CLASSES[alignSession(session, anchors)?.anchor.tone ?? anchorTone(sessionStartMinute(session))];
          return (
            <View
              key={session.id}
              className={cn(
                "absolute top-1/2 -mt-[6.5px] -ml-[6.5px] size-[13px] items-center justify-center rounded-full",
                tone.soft,
              )}
              style={{ left: percent(sessionStartMinute(session)) }}
            >
              <View className={cn("size-[7px] rounded-full", tone.solid)} />
            </View>
          );
        })}
        <NowDot minute={minuteOfDay(nowMs)} />
      </View>
      <View
        className="relative h-3.5 opacity-80"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {HOUR_MARKS.map((mark) => (
          <Text
            key={mark.minute}
            className="absolute -ml-6 w-12 text-center font-sans text-[10.5px] leading-[14px] text-muted"
            style={[TABULAR_NUMERALS, skyShadow, { left: percent(mark.minute) }]}
          >
            {mark.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Today's anchors as short lines, for the upright half in tabletop posture. */
export function AnchorRows({ day, nowMs }: { day: RhythmDay; nowMs: number }) {
  const skyShadow = useSkyTextShadow();
  const next = nextOpenSlot(day, nowMs);
  if (day.slots.length === 0) {
    return (
      <Text className="font-sans text-sm leading-[21px] text-muted" style={skyShadow}>
        No anchors today.
      </Text>
    );
  }
  return (
    <View className="gap-3.5">
      {day.slots.map((slot) => {
        const tone = TONE_CLASSES[slot.anchor.tone];
        return (
          <View key={slot.anchor.id} className="flex-row gap-2">
            <View
              className={cn(
                "mt-[3.5px] ml-0.5 size-[11px] rounded-full border-[1.5px]",
                tone.ring,
                slot.session && tone.solid,
              )}
            />
            <Text
              className="flex-1 font-sans text-[13px] leading-[18px] text-muted"
              style={[TABULAR_NUMERALS, skyShadow]}
            >
              <Text className="font-medium text-foreground">{slot.anchor.label}</Text>
              {` ${formatMinuteOfDay(slot.anchor.minute)}\n`}
              {slotStatus(slot, slot === next, nowMs)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
