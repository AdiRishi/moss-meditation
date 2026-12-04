import { fromLocalDateKey } from "@/domain/date-time";
import type { CompletedSession } from "@/domain/meditation";

/**
 * A completed sit that began at a local wall-clock time on `dateKey`. Each
 * scenario passes the date, start, and length that its outcome depends on.
 */
export function completedSit(
  dateKey: string,
  start: { hour: number; minute: number },
  durationMinutes: number,
  overrides: Partial<CompletedSession> = {},
): CompletedSession {
  const date = fromLocalDateKey(dateKey);
  date.setHours(start.hour, start.minute, 0, 0);
  const startedAtMs = date.getTime();
  const completedAtMs = startedAtMs + durationMinutes * 60_000;
  return {
    id: `sit-${dateKey}-${start.hour}-${start.minute}`,
    startedAtMs,
    completedAtMs,
    localDate: dateKey,
    timezoneOffsetMinutes: new Date(startedAtMs).getTimezoneOffset(),
    durationMs: durationMinutes * 60_000,
    completionSound: "soft-chime",
    feeling: null,
    acknowledgedAtMs: completedAtMs,
    ...overrides,
  };
}
