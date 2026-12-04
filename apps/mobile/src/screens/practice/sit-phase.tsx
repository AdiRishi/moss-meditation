import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import type { PracticeScene } from "@/components/screens/practice/practice-stage";
import { MossButton } from "@/components/ui/moss/moss-button";
import { MossSheet } from "@/components/ui/moss/moss-sheet";
import type { SkyControls } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { formatMinuteOfDay } from "@/domain/date-time";
import { getCompletionSoundLabel, type ActiveSession } from "@/domain/meditation";
import { anchorsFromPracticeTimes, minuteOfDay, nearestAnchor } from "@/domain/rhythm";
import { minutesLabel } from "@/domain/rhythm-language";
import { SESSION_ENDING_MS, formatRemainingTime, projectSession } from "@/domain/session-timer";
import { useAsyncAction } from "@/hooks/use-async-action";
import { announce } from "@/lib/announce";
import { useAdaptiveLayout } from "@/lib/hinge";
import { durations, easings, motionUnless } from "@/lib/motion";
import { useMeditation } from "@/providers/meditation-provider";

const TICK_MS = 1_000;
const SITTING_ORB = 1;
const PAUSED_ORB = 0.55;
/** Controls fade back after this long without a touch, so the sit stays quiet. */
const DIM_AFTER_MS = 4_500;
const DIM_FADE_MS = 1_400;
const DIMMED_OPACITY = 0.38;
const KEEP_AWAKE_TAG = "meditation-session";

export type SitPhase = {
  scene: PracticeScene | null;
  /** The ring of the sit, which Today unwinds from when a sit ends unsaved. */
  progress: SharedValue<number>;
  /** The sit whose arrival plays the completion sound, once it is saved. */
  chimeSessionId: string | null;
};

/**
 * A sit on the practice stage: the remaining time inside the lens, its ring
 * filling once over the planned length, and controls that dim while nobody
 * touches the screen. Completing the sit hands the stage to the arrival.
 */
export function useSitPhase(controls: SkyControls, session: ActiveSession | null): SitPhase {
  const layout = useAdaptiveLayout();
  const {
    completeSession,
    endSession,
    notificationPermission,
    pauseSession,
    preferences,
    reducedMotion,
    resumeSession,
  } = useMeditation();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [completionError, setCompletionError] = useState(false);
  const [observedSessionId, setObservedSessionId] = useState(session?.id ?? null);
  const [endedEarly, setEndedEarly] = useState(false);
  const [endSheetOpen, setEndSheetOpen] = useState(false);
  const [mayHaveCompletedInBackground, setMayHaveCompletedInBackground] = useState(AppState.currentState !== "active");
  const completionStarted = useRef(false);
  const transition = useAsyncAction();
  const { end, orb, rest } = controls;
  const progress = useSharedValue(0);
  const controlsOpacity = useSharedValue(1);
  const dimTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionId = session?.id ?? null;
  const isPaused = session?.status === "paused";

  if (sessionId !== null && sessionId !== observedSessionId) {
    setObservedSessionId(sessionId);
    setEndedEarly(false);
    setCompletionError(false);
    setEndSheetOpen(false);
    setMayHaveCompletedInBackground(AppState.currentState !== "active");
  }

  useEffect(() => {
    completionStarted.current = false;
    if (!sessionId) {
      return;
    }
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
    const interval = setInterval(() => setNowMs(Date.now()), TICK_MS);
    return () => {
      clearInterval(interval);
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    };
  }, [sessionId]);

  useEffect(() => {
    if (!session) {
      return;
    }
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") {
        setMayHaveCompletedInBackground(true);
        return;
      }
      setNowMs(Date.now());
      if (!projectSession(session, Date.now()).isComplete) {
        setMayHaveCompletedInBackground(false);
      }
    });
    return () => subscription.remove();
  }, [session]);

  // One timing per run of the sit draws the ring to its end, and the rising
  // light starts on its own once the final stretch begins.
  useEffect(() => {
    if (!session) {
      return;
    }
    const { elapsedMs, remainingMs } = projectSession(session, Date.now());
    const linear = { easing: Easing.linear, reduceMotion: ReduceMotion.Never };
    cancelAnimation(progress);
    cancelAnimation(end);
    progress.set(elapsedMs / session.plannedDurationMs);
    end.set(remainingMs >= SESSION_ENDING_MS ? 0 : 1 - remainingMs / SESSION_ENDING_MS);
    if (session.status !== "running" || remainingMs === 0) {
      return;
    }
    progress.set(withTiming(1, { ...linear, duration: remainingMs }));
    end.set(
      withDelay(
        Math.max(0, remainingMs - SESSION_ENDING_MS),
        withTiming(1, { ...linear, duration: Math.min(remainingMs, SESSION_ENDING_MS) }),
        ReduceMotion.Never,
      ),
    );
    return () => cancelAnimation(progress);
  }, [end, progress, session]);

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    rest.set(withTiming(isPaused ? 1 : 0, { duration: DIM_FADE_MS }));
    orb.set(withTiming(isPaused ? PAUSED_ORB : SITTING_ORB, { duration: DIM_FADE_MS }));
  }, [isPaused, orb, rest, sessionId]);

  const keepControlsAwake = isPaused || endSheetOpen;
  const wake = useCallback(() => {
    if (dimTimer.current) {
      clearTimeout(dimTimer.current);
    }
    controlsOpacity.set(withTiming(1, { duration: 240, reduceMotion: ReduceMotion.Never }));
    if (!keepControlsAwake) {
      dimTimer.current = setTimeout(() => {
        controlsOpacity.set(withTiming(DIMMED_OPACITY, { duration: DIM_FADE_MS, reduceMotion: ReduceMotion.Never }));
      }, DIM_AFTER_MS);
    }
  }, [controlsOpacity, keepControlsAwake]);

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    wake();
    return () => {
      if (dimTimer.current) {
        clearTimeout(dimTimer.current);
      }
    };
  }, [sessionId, wake]);

  const controlsStyle = useAnimatedStyle(() => ({ opacity: controlsOpacity.get() }));

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setEndSheetOpen(true);
      return true;
    });
    return () => subscription.remove();
  }, [sessionId]);

  const projection = session ? projectSession(session, nowMs) : null;
  const phase = projection?.phase;

  useEffect(() => {
    if (phase === "ending") {
      announce("Gently returning.");
    } else if (phase === "complete") {
      announce("Saving your sit.");
    }
  }, [phase]);

  useEffect(() => {
    if (!projection?.isComplete || completionStarted.current || completionError) {
      return;
    }
    completionStarted.current = true;
    completeSession().catch(() => {
      completionStarted.current = false;
      setCompletionError(true);
    });
  }, [completeSession, completionError, projection?.isComplete]);

  const backgroundCompletionSoundAvailable =
    preferences.backgroundCompletionAlertsEnabled &&
    notificationPermission.status === "granted" &&
    notificationPermission.allowsSound;
  const chimes = !endedEarly && (!backgroundCompletionSoundAvailable || !mayHaveCompletedInBackground);
  const result = { progress, chimeSessionId: chimes ? observedSessionId : null };

  if (!session || !projection) {
    return { ...result, scene: null };
  }

  const wholeMinutes = Math.floor(projection.elapsedMs / 60_000);
  const isEnding = projection.phase !== "active";
  const soundLabel = getCompletionSoundLabel(session.completionSound).toLowerCase();
  const startMinute = minuteOfDay(session.startedAtMs);
  const anchor = nearestAnchor(startMinute, anchorsFromPracticeTimes(preferences.practiceTimes));
  const entering = FadeIn.duration(durations.settle).easing(easings.enter).reduceMotion(motionUnless(reducedMotion));

  const endSit = () => {
    setEndSheetOpen(false);
    setEndedEarly(true);
    void transition.run(async () => {
      await endSession();
    });
  };

  const line = isPaused ? (
    <Text className="text-center font-sans text-sm leading-[26px] text-muted">Paused</Text>
  ) : isEnding ? (
    <Text className="text-center font-serif text-xl leading-[26px] text-foreground italic">Gently returning.</Text>
  ) : (
    <Text className="text-center font-sans text-sm leading-[26px] text-muted">Silent until the {soundLabel}</Text>
  );

  return {
    ...result,
    scene: {
      heading: null,
      aside:
        layout === "side-by-side" ? (
          <Animated.View key="sit" entering={entering}>
            <Text className="font-sans text-[13px] leading-[19px] text-muted">
              <Text className="font-medium text-foreground">{anchor ? `${anchor.label} sit` : "Sit"}</Text>
              {`\nBegan at ${formatMinuteOfDay(startMinute)}`}
            </Text>
          </Animated.View>
        ) : undefined,
      lens: {
        progress,
        content: (
          <Animated.View key="sit" entering={entering}>
            <Typography variant="timer" align="center" className="pt-[6px]">
              {formatRemainingTime(projection.remainingMs)}
            </Typography>
          </Animated.View>
        ),
        viewProps: {
          accessible: true,
          accessibilityRole: "timer",
          accessibilityLabel: `${formatRemainingTime(projection.remainingMs)} remaining`,
        },
      },
      footer: (
        <Animated.View key="sit" entering={entering}>
          <Animated.View style={controlsStyle} className="w-full items-center gap-3">
            <View className="min-h-[26px]" accessibilityLiveRegion="polite">
              {line}
            </View>
            {completionError || transition.error ? (
              <Typography variant="small" tone="danger" align="center" accessibilityLiveRegion="polite">
                Your sit is safe. Please try that again.
              </Typography>
            ) : null}
            {completionError ? (
              <MossButton compact onPress={() => setCompletionError(false)}>
                Try again
              </MossButton>
            ) : projection.isComplete ? null : isPaused ? (
              <View className="flex-row gap-2.5">
                <MossButton variant="quiet" compact onPress={() => setEndSheetOpen(true)}>
                  End
                </MossButton>
                <MossButton
                  compact
                  isDisabled={transition.isPending}
                  onPress={() =>
                    void transition.run(async () => {
                      await resumeSession();
                    })
                  }
                >
                  Resume
                </MossButton>
              </View>
            ) : (
              <MossButton
                variant="quiet"
                compact
                isDisabled={transition.isPending}
                onPress={() =>
                  void transition.run(async () => {
                    await pauseSession();
                  })
                }
              >
                Pause
              </MossButton>
            )}
          </Animated.View>
        </Animated.View>
      ),
      sheet: (
        <MossSheet
          visible={endSheetOpen}
          onClose={() => setEndSheetOpen(false)}
          title="End this sit?"
          description={
            wholeMinutes >= 1
              ? `You have sat for ${minutesLabel(wholeMinutes)}. Ending now saves it.`
              : "Sits under a minute are not saved."
          }
          actions={
            <>
              <MossButton variant="quiet" className="flex-1 px-4" onPress={endSit}>
                End sit
              </MossButton>
              <MossButton className="flex-1 px-4" onPress={() => setEndSheetOpen(false)}>
                Keep sitting
              </MossButton>
            </>
          }
        />
      ),
      onTouchStart: wake,
    },
  };
}
