import { useState } from "react";

import { PracticeStage } from "@/components/screens/practice/practice-stage";
import { useSkyControls } from "@/components/ui/moss/sky/living-horizon";
import { useMeditation } from "@/providers/meditation-provider";

import { ARRIVED_ORB, useArrivalPhase } from "./practice/arrival-phase";
import { useSitPhase } from "./practice/sit-phase";
import { IDLE_ORB, useTodayPhase, type TodayEntry } from "./practice/today-phase";

type PracticePhase = "today" | "sit" | "arrival";

/**
 * Today, a sit, and the arrival after it, on one stage. The provider's state
 * picks the phase: a pending completion is the arrival, an active session is
 * the sit, and otherwise it is Today. The lens and the sky stay mounted through
 * every change of phase.
 */
export function TodayScreen() {
  const { activeSession, pendingCompletion } = useMeditation();
  const phase: PracticePhase = pendingCompletion ? "arrival" : activeSession ? "sit" : "today";
  const [shown, setShown] = useState<{ phase: PracticePhase; entry: TodayEntry | null }>({ phase, entry: null });
  const controls = useSkyControls(
    phase === "arrival"
      ? { open: 1, hold: 1, end: 1, orb: ARRIVED_ORB }
      : phase === "sit"
        ? { open: 1, hold: 1, orb: 1 }
        : { orb: IDLE_ORB },
  );

  if (shown.phase !== phase) {
    setShown({
      phase,
      entry:
        phase === "today" && shown.phase !== "today"
          ? { from: shown.phase, key: (shown.entry?.key ?? 0) + 1 }
          : shown.entry,
    });
  }

  const sit = useSitPhase(controls, activeSession);
  const arrival = useArrivalPhase(controls, pendingCompletion, sit.chimeSessionId);
  const today = useTodayPhase({ controls, entry: shown.entry, sitProgress: sit.progress });
  const scene = arrival ?? sit.scene ?? today;

  return (
    <>
      <PracticeStage controls={controls} inPractice={phase !== "today"} scene={scene} />
      {scene.sheet}
    </>
  );
}
