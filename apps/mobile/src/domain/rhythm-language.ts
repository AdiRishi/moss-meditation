import { formatMinuteOfDay } from "./date-time";
import type { CompletedSession, Weekday } from "./meditation";
import {
  DAY_LINE_START_MINUTE,
  ON_TIME_WINDOW_MINUTES,
  alignSession,
  minuteOfDay,
  nextOpenSlot,
  sessionMinutes,
  sessionStartMinute,
  type Anchor,
  type AnchorSlot,
  type RhythmDay,
  type RhythmScore,
} from "./rhythm";

const RIGHT_ON_MINUTES = 2;
const LANDS_CLOSE_MINUTES = 5;
/** From here until the day line starts, Today speaks to the night rather than nudging toward a sit. */
const NIGHT_START_MINUTE = 22 * 60;

export function minutesLabel(minutes: number) {
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

export function spanLabel(minutes: number) {
  if (minutes < 60) {
    return minutesLabel(minutes);
  }
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}

function sitsLabel(count: number) {
  return `${count} ${count === 1 ? "sit" : "sits"}`;
}

function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function todayHeadline(day: RhythmDay, nowMs: number) {
  const nowMinute = minuteOfDay(nowMs);
  const isNight = nowMinute < DAY_LINE_START_MINUTE || nowMinute >= NIGHT_START_MINUTE;
  const next = nextOpenSlot(day, nowMs);
  if (next) {
    const minutesAway = next.anchor.minute - nowMinute;
    if (isNight) {
      return `${next.anchor.label} sit at ${formatMinuteOfDay(next.anchor.minute)}. Rest until then`;
    }
    return `${next.anchor.label} sit ${minutesAway < 1 ? "now" : `in ${spanLabel(minutesAway)}`}`;
  }
  // A later anchor already kept leaves an earlier open one behind; Today does not point back to it.
  const lastKept = day.slots.findLast((slot) => slot.session);
  const open = day.slots.find((slot) => !slot.session && (!lastKept || slot.anchor.minute > lastKept.anchor.minute));
  if (open) {
    return isNight ? "Late now. Rest, or sit if you like" : `Your ${open.anchor.label.toLowerCase()} sit is still open`;
  }
  if (lastKept && day.slots.some((slot) => !slot.session)) {
    return `${lastKept.anchor.label} sit kept today`;
  }
  if (!day.planned) {
    return "A rest day. Sit if you like";
  }
  if (day.slots.length === 0) {
    return "Sit whenever you like";
  }
  if (day.slots.length === 1) {
    return "Today’s sit is kept";
  }
  return day.slots.length === 2 ? "Both sits kept today" : "All sits kept today";
}

export function slotStatus(slot: AnchorSlot, isNext: boolean, nowMs: number) {
  if (slot.session) {
    const start = formatMinuteOfDay(sessionStartMinute(slot.session));
    return `Sat at ${start}, ${slot.onTime ? "on time" : `${sessionMinutes(slot.session)} min`}`;
  }
  const nowMinute = minuteOfDay(nowMs);
  if (slot.anchor.minute >= nowMinute) {
    return isNext ? `Up next, in ${spanLabel(slot.anchor.minute - nowMinute)}` : "Later today";
  }
  return nowMinute - slot.anchor.minute <= ON_TIME_WINDOW_MINUTES ? "Open now" : "Still open";
}

/** "4 min after the morning anchor", for the session log and day readout. */
export function anchorOffsetWords(session: CompletedSession, anchors: readonly Anchor[]) {
  const alignment = alignSession(session, anchors);
  if (!alignment) {
    return "";
  }
  const name = alignment.anchor.label.toLowerCase();
  const drift = alignment.driftMinutes;
  if (Math.abs(drift) <= RIGHT_ON_MINUTES) {
    return `right on the ${name} anchor`;
  }
  if (alignment.away) {
    return "away from your anchors";
  }
  return `${Math.abs(drift)} min ${drift < 0 ? "before" : "after"} the ${name} anchor`;
}

/** "Began at 7:04 AM, 4 minutes after your morning anchor.", for the arrival after a sit. */
export function timingPhrase(session: CompletedSession, anchors: readonly Anchor[]) {
  const began = `Began at ${formatMinuteOfDay(sessionStartMinute(session))}`;
  const alignment = alignSession(session, anchors);
  if (!alignment) {
    return `${began}.`;
  }
  const name = alignment.anchor.label.toLowerCase();
  const drift = alignment.driftMinutes;
  if (Math.abs(drift) <= RIGHT_ON_MINUTES) {
    return `${began}, right on your ${name} anchor.`;
  }
  if (alignment.away) {
    return `${began}, away from your anchors. It counts all the same.`;
  }
  return `${began}, ${spanLabel(Math.abs(drift))} ${drift < 0 ? "before" : "after"} your ${name} anchor.`;
}

export function driftNote(typicalDrift: number | null) {
  if (typicalDrift === null) {
    return "No sits yet";
  }
  if (Math.abs(typicalDrift) <= RIGHT_ON_MINUTES) {
    return "Usually right on it";
  }
  return `Usually ${Math.abs(typicalDrift)} min ${typicalDrift > 0 ? "after" : "before"}`;
}

export function rhythmStatement(score: RhythmScore) {
  const when = score.range === "week" ? "this week" : "in the past four weeks";
  return score.plannedDays > 0
    ? `You sat on ${score.satDays} of ${score.plannedDays} planned days ${when}.`
    : `Nothing was planned ${when}.`;
}

export function rhythmDetail(score: RhythmScore, anchors: readonly Anchor[]) {
  const drifts = anchors.flatMap((anchor) => {
    const drift = score.typicalDrift[anchor.id];
    if (drift === null || drift === undefined) {
      return [];
    }
    const time = formatMinuteOfDay(anchor.minute);
    return Math.abs(drift) <= LANDS_CLOSE_MINUTES
      ? [`${anchor.label} sits land close to ${time}`]
      : [`${anchor.label} sits run about ${Math.abs(drift)} minutes ${drift > 0 ? "after" : "before"} ${time}`];
  });
  const [first, second] = drifts;
  const insight = first ? ` ${first}${second ? `, and ${lowerFirst(second)}` : ""}.` : "";
  return `${sitsLabel(score.sessions)}, ${minutesLabel(score.minutes)}.${insight}`;
}

export function minutesPerSitDay(score: RhythmScore) {
  return score.activeDays > 0 ? `About ${Math.round(score.minutes / score.activeDays)} min on days you sit` : "";
}

export function weekSoFar(score: RhythmScore) {
  return `${score.satDays} of ${score.plannedDays} planned days so far this week`;
}

export function emptyDayText(day: RhythmDay) {
  if (day.isFuture) {
    return day.planned ? "Planned." : "A rest day.";
  }
  if (!day.planned) {
    return "A rest day.";
  }
  return day.isToday ? "Nothing yet today." : "No sit that day.";
}

export function daysSummary(weekdays: readonly Weekday[]) {
  const matches = (days: readonly Weekday[]) =>
    days.length === weekdays.length && days.every((day) => weekdays.includes(day));
  if (weekdays.length === 7) {
    return "Every day";
  }
  if (matches([1, 2, 3, 4, 5])) {
    return "Weekdays";
  }
  if (matches([1, 2, 3, 4, 5, 6])) {
    return "Monday to Saturday";
  }
  return `${weekdays.length} ${weekdays.length === 1 ? "day" : "days"} a week`;
}

export function scheduleSummary(weekdays: readonly Weekday[], anchors: readonly Anchor[]) {
  if (anchors.length === 0) {
    return `${daysSummary(weekdays)}, no anchor times`;
  }
  return `${daysSummary(weekdays)}, ${sitsLabel(anchors.length)} a day`;
}
