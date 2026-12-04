import { Text, View } from "react-native";

import { TABULAR_NUMERALS } from "@/components/ui/typography";
import { formatMinuteOfDay, fromLocalDateKey } from "@/domain/date-time";
import { FEELINGS, type CompletedSession } from "@/domain/meditation";
import { buildRhythmDay, sessionMinutes, sessionStartMinute, type Anchor, type RhythmInput } from "@/domain/rhythm";
import { anchorOffsetWords, emptyDayText } from "@/domain/rhythm-language";
import { cn } from "@/lib/cn";

import { capitalize, longDate, shortDate } from "./rhythm-format";

const EARLIER_LIMIT = 8;

function LogItem({ session, anchors, last }: { session: CompletedSession; anchors: readonly Anchor[]; last: boolean }) {
  const feeling = FEELINGS.find((item) => item.id === session.feeling)?.label ?? "";
  return (
    <View className={cn("flex-row items-baseline gap-2.5 py-2.5", !last && "border-b border-line-soft")}>
      <Text className="w-[70px] font-sans text-[13.5px] leading-[19px] text-muted" style={TABULAR_NUMERALS}>
        {formatMinuteOfDay(sessionStartMinute(session))}
      </Text>
      <View className="flex-1">
        <Text className="font-sans text-[13.5px] leading-[19px] font-medium text-foreground">
          {sessionMinutes(session)} min
        </Text>
        <Text className="font-sans text-[13.5px] leading-[19px] text-muted">
          {capitalize(anchorOffsetWords(session, anchors))}
        </Text>
      </View>
      <Text className="font-sans text-[12.5px] text-muted">{feeling}</Text>
    </View>
  );
}

function DayHeading({ children, className }: { children: string; className?: string }) {
  return (
    <Text
      accessibilityRole="header"
      className={cn("mb-1 font-sans text-[13px] leading-[18px] font-medium text-muted", className)}
    >
      {children}
    </Text>
  );
}

type SessionLogProps = {
  input: RhythmInput;
  anchors: readonly Anchor[];
  selectedDateKey: string;
};

/** The selected day's sits, then the sits before it, newest first. */
export function SessionLog({ input, anchors, selectedDateKey }: SessionLogProps) {
  const selected = buildRhythmDay(selectedDateKey, input);
  const earlier = input.sessions
    .filter((session) => session.localDate < selectedDateKey)
    .sort((left, right) =>
      left.localDate === right.localDate
        ? left.startedAtMs - right.startedAtMs
        : right.localDate.localeCompare(left.localDate),
    )
    .slice(0, EARLIER_LIMIT);
  const groups: { dateKey: string; sessions: CompletedSession[] }[] = [];
  for (const session of earlier) {
    const group = groups.at(-1);
    if (group?.dateKey === session.localDate) {
      group.sessions.push(session);
    } else {
      groups.push({ dateKey: session.localDate, sessions: [session] });
    }
  }

  return (
    <View className="mt-[18px]">
      <DayHeading>{longDate(fromLocalDateKey(selectedDateKey))}</DayHeading>
      {selected.sessions.length > 0 ? (
        selected.sessions.map((session, index) => (
          <LogItem key={session.id} session={session} anchors={anchors} last={index === selected.sessions.length - 1} />
        ))
      ) : (
        <Text className="py-2.5 font-sans text-[13.5px] leading-5 text-muted">{emptyDayText(selected)}</Text>
      )}
      {groups.map((group) => (
        <View key={group.dateKey}>
          <DayHeading className="mt-[18px]">{shortDate(fromLocalDateKey(group.dateKey))}</DayHeading>
          {group.sessions.map((session, index) => (
            <LogItem key={session.id} session={session} anchors={anchors} last={index === group.sessions.length - 1} />
          ))}
        </View>
      ))}
    </View>
  );
}
