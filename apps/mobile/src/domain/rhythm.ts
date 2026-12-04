import { addLocalDays, fromLocalDateKey, startOfLocalWeek, toLocalDateKey } from "./date-time";
import type { CompletedSession, PracticeTime, Weekday } from "./meditation";

/** A sit that begins within this many minutes of an anchor counts as on time. */
export const ON_TIME_WINDOW_MINUTES = 30;
/** Sits further than this from every anchor are away from the rhythm, not late for it. */
export const ANCHOR_REACH_MINUTES = 180;
/** The Today day line runs from 5 AM to 11 PM. */
export const DAY_LINE_START_MINUTE = 5 * 60;
export const DAY_LINE_END_MINUTE = 23 * 60;

const NOON_MINUTE = 12 * 60;

export type AnchorTone = "dawn" | "dusk";

export type Anchor = {
  id: string;
  label: string;
  minute: number;
  tone: AnchorTone;
};

export type AnchorSlot = {
  anchor: Anchor;
  /** The sit closest to this anchor among the day's sits that fall nearest to it. */
  session: CompletedSession | null;
  /** Signed minutes from the anchor to the start of `session`: negative is early. */
  driftMinutes: number | null;
  onTime: boolean;
  /** The anchor's moment has passed, or it was kept, so the slot counts toward the score. */
  due: boolean;
};

export type RhythmDay = {
  dateKey: string;
  weekday: Weekday;
  isToday: boolean;
  isFuture: boolean;
  planned: boolean;
  sessions: CompletedSession[];
  slots: AnchorSlot[];
  minutes: number;
  /** Minutes sat nearest each anchor, keyed by anchor id. */
  minutesByAnchor: Record<string, number>;
};

export type RhythmRange = "week" | "month";

export type RhythmScore = {
  range: RhythmRange;
  days: RhythmDay[];
  /** Planned days that have reached at least one due anchor. */
  plannedDays: number;
  /** Planned days with at least one sit. */
  satDays: number;
  /** Any day with a sit, planned or not. */
  activeDays: number;
  sessions: number;
  minutes: number;
  /** The median drift of sits near each anchor, keyed by anchor id; `null` before the first sit. */
  typicalDrift: Record<string, number | null>;
};

export type RhythmInput = {
  sessions: readonly CompletedSession[];
  practiceTimes: readonly PracticeTime[];
  weekdays: readonly Weekday[];
  nowMs: number;
};

export function anchorTone(minute: number): AnchorTone {
  return minute >= NOON_MINUTE ? "dusk" : "dawn";
}

export function anchorsFromPracticeTimes(practiceTimes: readonly PracticeTime[]): Anchor[] {
  return practiceTimes
    .filter((time) => time.enabled)
    .map((time) => {
      const minute = time.hour * 60 + time.minute;
      return { id: time.id, label: time.label, minute, tone: anchorTone(minute) };
    })
    .sort((left, right) => left.minute - right.minute);
}

export function minuteOfDay(timeMs: number) {
  const date = new Date(timeMs);
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * The wall-clock minute a sit began. It reads the clock in the time zone
 * offset saved when the sit completed, so a sit that crosses a daylight
 * saving change can land an hour from the clock it began on.
 */
export function sessionStartMinute(session: CompletedSession) {
  const wallClock = new Date(session.startedAtMs - session.timezoneOffsetMinutes * 60_000);
  return wallClock.getUTCHours() * 60 + wallClock.getUTCMinutes();
}

export function sessionMinutes(session: CompletedSession) {
  return Math.round(session.durationMs / 60_000);
}

export function nearestAnchor(minute: number, anchors: readonly Anchor[]): Anchor | null {
  let nearest: Anchor | null = null;
  for (const anchor of anchors) {
    if (!nearest || Math.abs(minute - anchor.minute) < Math.abs(minute - nearest.minute)) {
      nearest = anchor;
    }
  }
  return nearest;
}

export type SessionAlignment = {
  anchor: Anchor;
  driftMinutes: number;
  onTime: boolean;
  /** Further than `ANCHOR_REACH_MINUTES` from every anchor. */
  away: boolean;
};

export function alignSession(session: CompletedSession, anchors: readonly Anchor[]): SessionAlignment | null {
  const start = sessionStartMinute(session);
  const anchor = nearestAnchor(start, anchors);
  if (!anchor) {
    return null;
  }
  const driftMinutes = start - anchor.minute;
  return {
    anchor,
    driftMinutes,
    onTime: Math.abs(driftMinutes) <= ON_TIME_WINDOW_MINUTES,
    away: Math.abs(driftMinutes) > ANCHOR_REACH_MINUTES,
  };
}

function sessionsByDate(sessions: readonly CompletedSession[]) {
  const byDate = new Map<string, CompletedSession[]>();
  for (const session of sessions) {
    const list = byDate.get(session.localDate) ?? [];
    list.push(session);
    byDate.set(session.localDate, list);
  }
  for (const list of byDate.values()) {
    list.sort((left, right) => left.startedAtMs - right.startedAtMs);
  }
  return byDate;
}

function buildDay(
  dateKey: string,
  sessions: CompletedSession[],
  anchors: readonly Anchor[],
  weekdays: ReadonlySet<number>,
  nowMs: number,
): RhythmDay {
  const todayKey = toLocalDateKey(nowMs);
  const nowMinute = minuteOfDay(nowMs);
  const weekday = fromLocalDateKey(dateKey).getDay() as Weekday;
  const isToday = dateKey === todayKey;
  const isFuture = dateKey > todayKey;
  const planned = weekdays.has(weekday);
  const minutesByAnchor: Record<string, number> = {};
  const nearestSessions = new Map<string, { session: CompletedSession; drift: number }[]>();

  for (const session of sessions) {
    const alignment = alignSession(session, anchors);
    if (!alignment) {
      continue;
    }
    const id = alignment.anchor.id;
    minutesByAnchor[id] = (minutesByAnchor[id] ?? 0) + sessionMinutes(session);
    nearestSessions.set(id, [...(nearestSessions.get(id) ?? []), { session, drift: alignment.driftMinutes }]);
  }

  const slots = planned
    ? anchors.map((anchor): AnchorSlot => {
        let closest: { session: CompletedSession; drift: number } | null = null;
        for (const candidate of nearestSessions.get(anchor.id) ?? []) {
          if (!closest || Math.abs(candidate.drift) < Math.abs(closest.drift)) {
            closest = candidate;
          }
        }
        return {
          anchor,
          session: closest?.session ?? null,
          driftMinutes: closest?.drift ?? null,
          onTime: closest !== null && Math.abs(closest.drift) <= ON_TIME_WINDOW_MINUTES,
          due: !isFuture && (!isToday || closest !== null || anchor.minute + ON_TIME_WINDOW_MINUTES < nowMinute),
        };
      })
    : [];

  return {
    dateKey,
    weekday,
    isToday,
    isFuture,
    planned,
    sessions,
    slots,
    minutes: sessions.reduce((total, session) => total + sessionMinutes(session), 0),
    minutesByAnchor,
  };
}

export function buildRhythmDays(dateKeys: readonly string[], input: RhythmInput): RhythmDay[] {
  const anchors = anchorsFromPracticeTimes(input.practiceTimes);
  const byDate = sessionsByDate(input.sessions);
  const weekdays = new Set<number>(input.weekdays);
  return dateKeys.map((dateKey) => buildDay(dateKey, byDate.get(dateKey) ?? [], anchors, weekdays, input.nowMs));
}

export function buildRhythmDay(dateKey: string, input: RhythmInput): RhythmDay {
  const sessions = input.sessions.filter((session) => session.localDate === dateKey);
  return buildDay(
    dateKey,
    sessions.sort((left, right) => left.startedAtMs - right.startedAtMs),
    anchorsFromPracticeTimes(input.practiceTimes),
    new Set<number>(input.weekdays),
    input.nowMs,
  );
}

/** Monday to Sunday of the week holding `nowMs`. */
export function weekDateKeys(nowMs: number) {
  const start = startOfLocalWeek(nowMs);
  return Array.from({ length: 7 }, (_, index) => toLocalDateKey(addLocalDays(start, index)));
}

/** The 28 days ending today. */
export function monthDateKeys(nowMs: number) {
  return Array.from({ length: 28 }, (_, index) => toLocalDateKey(addLocalDays(nowMs, index - 27)));
}

function median(values: number[]) {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

export function buildRhythmScore(range: RhythmRange, input: RhythmInput): RhythmScore {
  const days = buildRhythmDays(range === "week" ? weekDateKeys(input.nowMs) : monthDateKeys(input.nowMs), input);
  const pastDays = days.filter((day) => !day.isFuture);
  const counted = pastDays.filter(
    (day) => day.planned && (!day.isToday || day.sessions.length > 0 || day.slots.some((slot) => slot.due)),
  );
  const sessions = pastDays.flatMap((day) => day.sessions);
  const anchors = anchorsFromPracticeTimes(input.practiceTimes);
  const typicalDrift: Record<string, number | null> = {};
  for (const anchor of anchors) {
    typicalDrift[anchor.id] = median(
      sessions.flatMap((session) => {
        const alignment = alignSession(session, anchors);
        return alignment && alignment.anchor.id === anchor.id && !alignment.away ? [alignment.driftMinutes] : [];
      }),
    );
  }

  return {
    range,
    days,
    plannedDays: counted.length,
    satDays: counted.filter((day) => day.sessions.length > 0).length,
    activeDays: pastDays.filter((day) => day.sessions.length > 0).length,
    sessions: sessions.length,
    minutes: sessions.reduce((total, session) => total + sessionMinutes(session), 0),
    typicalDrift,
  };
}

/** The first anchor today that has not been kept and is still ahead. */
export function nextOpenSlot(day: RhythmDay, nowMs: number): AnchorSlot | null {
  const nowMinute = minuteOfDay(nowMs);
  return day.slots.find((slot) => !slot.session && slot.anchor.minute >= nowMinute) ?? null;
}

/** Where a minute of the day falls along the Today day line, from 0 to 1. */
export function dayLinePosition(minute: number) {
  const position = (minute - DAY_LINE_START_MINUTE) / (DAY_LINE_END_MINUTE - DAY_LINE_START_MINUTE);
  return Math.min(1, Math.max(0, position));
}
