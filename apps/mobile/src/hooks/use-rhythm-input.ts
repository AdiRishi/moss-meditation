import type { RhythmInput } from "@/domain/rhythm";
import { useMeditation } from "@/providers/meditation-provider";

import { useNow } from "./use-now";

/** Sits, anchors, and planned days as of now, for the rhythm functions. */
export function useRhythmInput(): RhythmInput {
  const { completedSessions, preferences } = useMeditation();
  const nowMs = useNow();
  return {
    sessions: completedSessions,
    practiceTimes: preferences.practiceTimes,
    weekdays: preferences.selectedWeekdays,
    nowMs,
  };
}
