import { Pressable, Text, View } from "react-native";

import { TONE_CLASSES } from "@/components/screens/practice/day-line";
import { DayRing } from "@/components/ui/moss/day-ring";
import { TABULAR_NUMERALS } from "@/components/ui/typography";
import { formatMinuteOfDay, formatMinuteOfDayShort, fromLocalDateKey } from "@/domain/date-time";
import type { CompletedSession } from "@/domain/meditation";
import {
  ON_TIME_WINDOW_MINUTES,
  alignSession,
  minuteOfDay,
  sessionMinutes,
  sessionStartMinute,
  type Anchor,
  type RhythmDay,
  type RhythmScore,
} from "@/domain/rhythm";
import { anchorOffsetWords, driftNote, emptyDayText, minutesPerSitDay } from "@/domain/rhythm-language";
import { cn } from "@/lib/cn";

import { longDate } from "./rhythm-format";

const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const AXIS_WIDTH = 34;
/** The strip spans an hour either side of the anchor. */
const STRIP_REACH_MINUTES = 60;
const MIN_BAR_SCALE_MINUTES = 20;

type RhythmScoreViewProps = {
  score: RhythmScore;
  anchors: readonly Anchor[];
  selectedDateKey: string;
  onSelectDay: (dateKey: string) => void;
  nowMs: number;
  /** Shorter strips for a phone or the upright half of a fold. */
  stripHeight?: number;
};

function Columns({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <View className={cn("flex-row", className)}>
      {children}
      <View style={{ width: AXIS_WIDTH }} />
    </View>
  );
}

/**
 * The selected day's column behind one band of the score, inside a parent
 * that spans the days. Each band draws its own, so the highlight stops short
 * of the labels between bands.
 */
function DayHighlight({ index, count, className }: { index: number; count: number; className?: string }) {
  if (index < 0) {
    return null;
  }
  return (
    <View
      pointerEvents="none"
      className={cn("absolute inset-y-0 rounded-xl bg-fill", className)}
      style={{ left: `${(index * 100) / count}%`, width: `${100 / count}%` }}
    />
  );
}

function stripTop(drift: number) {
  return Math.min(94, Math.max(6, 50 + (drift / STRIP_REACH_MINUTES) * 50));
}

function MonthDot({ day }: { day: RhythmDay }) {
  if (day.isFuture) {
    return null;
  }
  const kept = day.slots.filter((slot) => slot.session).length;
  const state = !day.planned
    ? day.sessions.length > 0
      ? "full"
      : null
    : kept > 0
      ? kept === day.slots.length
        ? "full"
        : "part"
      : day.slots.some((slot) => slot.due)
        ? "open"
        : null;
  if (!state) {
    return null;
  }
  return (
    <View
      className={cn(
        "size-1.5 rounded-full",
        state === "full" && "bg-foreground",
        state === "part" && "bg-foreground opacity-40",
        state === "open" && "border border-line",
      )}
    />
  );
}

function AnchorStrip({
  anchor,
  days,
  month,
  height,
  nowMs,
  anchors,
  selectedIndex,
}: {
  anchor: Anchor;
  days: readonly RhythmDay[];
  selectedIndex: number;
  month: boolean;
  height: number;
  nowMs: number;
  anchors: readonly Anchor[];
}) {
  const tone = TONE_CLASSES[anchor.tone];
  const dotSize = month ? 5 : 9;
  const axis = [
    { top: "8%", minute: anchor.minute - STRIP_REACH_MINUTES },
    { top: "50%", minute: anchor.minute },
    { top: "92%", minute: anchor.minute + STRIP_REACH_MINUTES },
  ] as const;

  return (
    <View className="mt-1.5 flex-row" style={{ height }}>
      <View className="flex-1 flex-row">
        <View className="absolute inset-0 overflow-hidden rounded-[10px] bg-fill">
          <View className={cn("absolute inset-x-0 top-1/4 bottom-1/4", tone.soft)} />
          <View className={cn("absolute inset-x-0 top-1/2 h-px opacity-55", tone.solid)} />
          <DayHighlight index={selectedIndex} count={days.length} className="rounded-none bg-fill-strong" />
        </View>
        {days.map((day) => {
          const sits = day.sessions.flatMap((session) => {
            const alignment = alignSession(session, anchors);
            return alignment?.anchor.id === anchor.id ? [{ id: session.id, drift: alignment.driftMinutes }] : [];
          });
          const due =
            sits.length === 0 &&
            day.isToday &&
            day.planned &&
            anchor.minute + ON_TIME_WINDOW_MINUTES >= minuteOfDay(nowMs);
          return (
            <View key={day.dateKey} className="flex-1">
              {sits.map((sit) => {
                const out = Math.abs(sit.drift) > ON_TIME_WINDOW_MINUTES;
                return (
                  <View
                    key={sit.id}
                    className={cn(
                      "absolute left-1/2 rounded-full",
                      out ? cn("border-[1.6px]", tone.ring) : tone.solid,
                      Math.abs(sit.drift) > STRIP_REACH_MINUTES && "opacity-55",
                    )}
                    style={{
                      top: `${stripTop(sit.drift)}%`,
                      width: dotSize,
                      height: dotSize,
                      marginTop: -dotSize / 2,
                      marginLeft: -dotSize / 2,
                    }}
                  />
                );
              })}
              {due ? (
                <View className="absolute top-1/2 left-1/2 -mt-[4.5px] -ml-[4.5px] size-[9px] rounded-full border border-faint opacity-70" />
              ) : null}
            </View>
          );
        })}
      </View>
      <View style={{ width: AXIS_WIDTH }}>
        {axis.map((mark) => (
          <Text
            key={mark.top}
            className="absolute right-0 -translate-y-1/2 font-sans text-[10px] leading-3 text-faint"
            style={[TABULAR_NUMERALS, { top: mark.top }]}
          >
            {formatMinuteOfDayShort(((mark.minute % 1440) + 1440) % 1440)}
          </Text>
        ))}
      </View>
    </View>
  );
}

function StripLabel({ title, note }: { title: string; note: string }) {
  return (
    <View className="mt-4 flex-row items-baseline justify-between gap-2.5" style={{ paddingRight: AXIS_WIDTH }}>
      <Text className="font-sans text-[12.5px] leading-[18px] font-medium text-foreground">{title}</Text>
      <Text className="shrink text-right font-sans text-[12.5px] leading-[18px] text-muted">{note}</Text>
    </View>
  );
}

/**
 * The week or month at a glance: a ring per planned day, where each sit landed
 * against its anchor, and the minutes sat each day. Tapping a column selects
 * that day.
 */
export function RhythmScoreView({
  score,
  anchors,
  selectedDateKey,
  onSelectDay,
  nowMs,
  stripHeight = 58,
}: RhythmScoreViewProps) {
  const month = score.range === "month";
  const count = score.days.length;
  const selectedIndex = score.days.findIndex((day) => day.dateKey === selectedDateKey);
  const maxMinutes = Math.max(MIN_BAR_SCALE_MINUTES, ...score.days.map((day) => day.minutes));

  return (
    <View className="mt-[22px]">
      <View>
        <View className="absolute -top-1.5 bottom-0 left-0" style={{ right: AXIS_WIDTH }}>
          <DayHighlight index={selectedIndex} count={count} />
        </View>
        <Columns className={month ? "h-5" : "h-[34px]"}>
          {score.days.map((day) => {
            const date = fromLocalDateKey(day.dateKey);
            return (
              <View key={day.dateKey} className="flex-1 items-center">
                {month ? null : (
                  <Text
                    className={cn(
                      "font-sans text-[11px] leading-[14px]",
                      day.isToday ? "font-semibold text-foreground" : "font-medium text-faint",
                    )}
                  >
                    {WEEKDAY_LETTERS[day.weekday]}
                  </Text>
                )}
                {/* A month's columns are narrower than a two-digit date, so the date overhangs its column. */}
                <Text
                  className={cn(
                    "w-6 text-center font-sans text-[11px] leading-[14px]",
                    day.isToday ? "font-semibold text-foreground" : "text-muted",
                  )}
                  style={TABULAR_NUMERALS}
                >
                  {month && day.weekday !== 1 ? "" : date.getDate()}
                </Text>
              </View>
            );
          })}
        </Columns>

        <Columns className={cn("items-center", month ? "h-4" : "h-[30px]")}>
          {score.days.map((day) => (
            <View key={day.dateKey} className="flex-1 items-center">
              {month ? <MonthDot day={day} /> : <DayRing day={day} size={24} />}
            </View>
          ))}
        </Columns>
      </View>

      {anchors.map((anchor) => (
        <View key={anchor.id}>
          <StripLabel
            title={`${anchor.label}, ${formatMinuteOfDay(anchor.minute)}`}
            note={driftNote(score.typicalDrift[anchor.id] ?? null)}
          />
          <AnchorStrip
            anchor={anchor}
            anchors={anchors}
            days={score.days}
            month={month}
            height={stripHeight}
            nowMs={nowMs}
            selectedIndex={selectedIndex}
          />
        </View>
      ))}

      <StripLabel title="Minutes" note={minutesPerSitDay(score)} />
      <View className="mt-1.5">
        <View className="absolute inset-y-0 left-0" style={{ right: AXIS_WIDTH }}>
          <DayHighlight index={selectedIndex} count={count} className="rounded-b-none" />
        </View>
        <Columns className="h-[46px] items-end border-b border-line-soft">
          {score.days.map((day) => (
            <View key={day.dateKey} className="h-full flex-1 items-center justify-end">
              <View className="overflow-hidden rounded-t-[3px]" style={{ width: month ? 5 : 14 }}>
                {anchors.length === 0 && day.minutes > 0 ? (
                  <View className="bg-muted" style={{ height: (day.minutes / maxMinutes) * 46 }} />
                ) : null}
                {[...anchors].reverse().map((anchor) => {
                  const minutes = day.minutesByAnchor[anchor.id];
                  return minutes ? (
                    <View
                      key={anchor.id}
                      className={TONE_CLASSES[anchor.tone].solid}
                      style={{ height: (minutes / maxMinutes) * 46 }}
                    />
                  ) : null;
                })}
              </View>
            </View>
          ))}
        </Columns>
      </View>

      <View className="absolute -top-1.5 -bottom-1.5 left-0 flex-row" style={{ right: AXIS_WIDTH }}>
        {score.days.map((day) => (
          <Pressable
            key={day.dateKey}
            accessibilityRole="button"
            accessibilityLabel={`${longDate(fromLocalDateKey(day.dateKey))}, ${day.sessions.length} ${day.sessions.length === 1 ? "sit" : "sits"}`}
            accessibilityState={{ selected: day.dateKey === selectedDateKey }}
            className="flex-1 rounded-xl"
            onPress={() => onSelectDay(day.dateKey)}
          />
        ))}
      </View>
    </View>
  );
}

/** The selected day in words, under the score. */
export function DayReadout({ day, anchors }: { day: RhythmDay; anchors: readonly Anchor[] }) {
  return (
    <View accessibilityLiveRegion="polite" className="mt-5 gap-0.5 border-t border-line-soft pt-3.5">
      <Text className="font-sans text-[13.5px] leading-5 font-medium text-foreground">
        {longDate(fromLocalDateKey(day.dateKey))}
      </Text>
      {day.sessions.length > 0 ? (
        day.sessions.map((session) => (
          <Text key={session.id} className="font-sans text-[13.5px] leading-5 text-muted" style={TABULAR_NUMERALS}>
            {sessionLine(session, anchors)}
          </Text>
        ))
      ) : (
        <Text className="font-sans text-[13.5px] leading-5 text-muted">{emptyDayText(day)}</Text>
      )}
    </View>
  );
}

function sessionLine(session: CompletedSession, anchors: readonly Anchor[]) {
  const offset = anchorOffsetWords(session, anchors);
  return `${formatMinuteOfDay(sessionStartMinute(session))}, ${sessionMinutes(session)} min${offset ? `, ${offset}` : ""}`;
}
