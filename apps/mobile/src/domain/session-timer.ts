import { toLocalDateKey } from "./date-time";
import type { ActiveSession, CompletedSession, CompletionSound, SessionDuration } from "./meditation";
import { activeSessionSchema, completedSessionSchema } from "./meditation";

/** The final stretch of a sit, when the light begins to return. */
export const SESSION_ENDING_MS = 8_000;

export type SessionProjection = {
  elapsedMs: number;
  remainingMs: number;
  isComplete: boolean;
  phase: "active" | "ending" | "complete";
};

export function createActiveSession(input: {
  id: string;
  durationMinutes: SessionDuration;
  startedAtMs: number;
  completionSound: CompletionSound;
}) {
  const plannedDurationMs = input.durationMinutes * 60_000;
  const completionAtMs = input.startedAtMs + plannedDurationMs;
  return activeSessionSchema.parse({
    id: input.id,
    plannedDurationMs,
    startedAtMs: input.startedAtMs,
    accumulatedActiveMs: 0,
    resumedAtMs: input.startedAtMs,
    status: "running",
    completionSound: input.completionSound,
    completionLocalDate: toLocalDateKey(completionAtMs),
    completionTimezoneOffsetMinutes: new Date(completionAtMs).getTimezoneOffset(),
  });
}

export function projectSession(session: ActiveSession, nowMs: number): SessionProjection {
  const runningElapsed =
    session.status === "running" && session.resumedAtMs !== null ? Math.max(0, nowMs - session.resumedAtMs) : 0;
  const elapsedMs = Math.min(session.plannedDurationMs, session.accumulatedActiveMs + runningElapsed);
  const remainingMs = Math.max(0, session.plannedDurationMs - elapsedMs);

  return {
    elapsedMs,
    remainingMs,
    isComplete: remainingMs === 0,
    phase: remainingMs === 0 ? "complete" : remainingMs <= SESSION_ENDING_MS ? "ending" : "active",
  };
}

export function pauseSession(session: ActiveSession, nowMs: number): ActiveSession {
  if (session.status === "paused") {
    return session;
  }

  const projection = projectSession(session, nowMs);
  return {
    ...session,
    accumulatedActiveMs: projection.elapsedMs,
    resumedAtMs: null,
    status: "paused",
  };
}

export function resumeSession(session: ActiveSession, nowMs: number): ActiveSession {
  if (session.status === "running") {
    return session;
  }

  const completionAtMs = nowMs + projectSession(session, nowMs).remainingMs;
  return {
    ...session,
    resumedAtMs: nowMs,
    status: "running",
    completionLocalDate: toLocalDateKey(completionAtMs),
    completionTimezoneOffsetMinutes: new Date(completionAtMs).getTimezoneOffset(),
  };
}

export function completeSession(session: ActiveSession, nowMs: number): CompletedSession {
  const projection = projectSession(session, nowMs);
  if (!projection.isComplete) {
    throw new Error("A session cannot be completed while time remains.");
  }

  const overtimeMs = Math.max(
    0,
    session.accumulatedActiveMs + Math.max(0, nowMs - (session.resumedAtMs ?? nowMs)) - session.plannedDurationMs,
  );
  const completedAtMs = Math.max(session.startedAtMs, nowMs - overtimeMs);

  return completedSessionSchema.parse({
    id: session.id,
    startedAtMs: session.startedAtMs,
    completedAtMs,
    localDate: session.completionLocalDate,
    timezoneOffsetMinutes: session.completionTimezoneOffsetMinutes,
    durationMs: session.plannedDurationMs,
    completionSound: session.completionSound,
    feeling: null,
    acknowledgedAtMs: null,
  });
}

/**
 * Ends a sit before its planned time. Whole minutes sat are kept as a shorter
 * sit; anything under a minute is not saved.
 */
export function endSessionEarly(session: ActiveSession, nowMs: number): CompletedSession | null {
  const wholeMinutes = Math.floor(projectSession(session, nowMs).elapsedMs / 60_000);
  if (wholeMinutes < 1) {
    return null;
  }

  const completedAtMs = Math.max(session.startedAtMs, nowMs);
  return completedSessionSchema.parse({
    id: session.id,
    startedAtMs: session.startedAtMs,
    completedAtMs,
    localDate: toLocalDateKey(completedAtMs),
    timezoneOffsetMinutes: new Date(completedAtMs).getTimezoneOffset(),
    durationMs: wholeMinutes * 60_000,
    completionSound: session.completionSound,
    feeling: null,
    acknowledgedAtMs: null,
  });
}

export function formatRemainingTime(remainingMs: number) {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
