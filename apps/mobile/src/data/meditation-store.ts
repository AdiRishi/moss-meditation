import type {
  ActiveSession,
  AppPreferences,
  CompletedSession,
  CompletionSound,
  Feeling,
  SessionDuration,
} from "@/domain/meditation";

export type StartSessionInput = {
  id: string;
  durationMinutes: SessionDuration;
  startedAtMs: number;
  completionSound: CompletionSound;
  preferences: AppPreferences;
};

export interface MeditationStore {
  loadPreferences(): Promise<AppPreferences>;
  savePreferences(preferences: AppPreferences): Promise<void>;
  loadActiveSession(): Promise<ActiveSession | null>;
  listCompletedSessions(): Promise<CompletedSession[]>;
  startSession(input: StartSessionInput): Promise<ActiveSession>;
  pauseActiveSession(nowMs: number): Promise<ActiveSession>;
  resumeActiveSession(nowMs: number): Promise<ActiveSession>;
  completeActiveSession(nowMs: number): Promise<CompletedSession | null>;
  /** Ends the active sit early, keeping it as a completed sit when at least one whole minute was sat. */
  endActiveSession(nowMs: number): Promise<CompletedSession | null>;
  updateSessionFeeling(id: string, feeling: Feeling | null): Promise<void>;
  acknowledgeSession(id: string, acknowledgedAtMs: number): Promise<void>;
  resetAllData(): Promise<void>;
}
