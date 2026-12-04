import { useKeepAwake } from "expo-keep-awake";
import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { OpticalLens } from "@/components/screens/practice/optical-lens";
import { PracticeStage } from "@/components/screens/practice/practice-stage";
import { MossButton } from "@/components/ui/moss/moss-button";
import { MossSheet } from "@/components/ui/moss/moss-sheet";
import { useSkyControls } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { formatMinuteOfDay } from "@/domain/date-time";
import { getCompletionSoundLabel } from "@/domain/meditation";
import { anchorsFromPracticeTimes, minuteOfDay, nearestAnchor } from "@/domain/rhythm";
import { minutesLabel } from "@/domain/rhythm-language";
import { SESSION_ENDING_MS, formatRemainingTime, projectSession } from "@/domain/session-timer";
import { useAsyncAction } from "@/hooks/use-async-action";
import { announce } from "@/lib/announce";
import { useAdaptiveLayout } from "@/lib/hinge";
import { useMeditation } from "@/providers/meditation-provider";

const TICK_MS = 1_000;
const SITTING_ORB = 1;
const PAUSED_ORB = 0.55;
/** Controls fade back after this long without a touch, so the sit stays quiet. */
const DIM_AFTER_MS = 4_500;
const DIM_FADE_MS = 1_400;
const DIMMED_OPACITY = 0.38;

export function MeditationScreen() {
  useKeepAwake("meditation-session");
  const router = useRouter();
  const layout = useAdaptiveLayout();
  const {
    activeSession,
    completeSession,
    endSession,
    notificationPermission,
    pauseSession,
    pendingCompletion,
    preferences,
    resumeSession,
  } = useMeditation();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [completionError, setCompletionError] = useState(false);
  const [observedSessionId] = useState(activeSession?.id);
  const [endedEarly, setEndedEarly] = useState(false);
  const [endSheetOpen, setEndSheetOpen] = useState(false);
  const [mayHaveCompletedInBackground, setMayHaveCompletedInBackground] = useState(AppState.currentState !== "active");
  const completionStarted = useRef(false);
  const transition = useAsyncAction();
  const controls = useSkyControls({ open: 1, hold: 1, orb: SITTING_ORB });
  const { end, orb, rest } = controls;
  const progress = useSharedValue(0);
  const controlsOpacity = useSharedValue(1);
  const dimTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") {
        setMayHaveCompletedInBackground(true);
        return;
      }
      if (activeSession && !projectSession(activeSession, Date.now()).isComplete) {
        setMayHaveCompletedInBackground(false);
      }
    });
    return () => subscription.remove();
  }, [activeSession]);

  const projection = activeSession ? projectSession(activeSession, nowMs) : null;
  const isPaused = activeSession?.status === "paused";
  const phase = projection?.phase;
  const backgroundCompletionSoundAvailable =
    preferences.backgroundCompletionAlertsEnabled &&
    notificationPermission.status === "granted" &&
    notificationPermission.allowsSound;
  const shouldPlayCompletionSound = !backgroundCompletionSoundAvailable || !mayHaveCompletedInBackground;

  useEffect(() => {
    if (!activeSession || !projection) {
      return;
    }
    const linear = { duration: TICK_MS, easing: Easing.linear };
    progress.set(withTiming(projection.elapsedMs / activeSession.plannedDurationMs, linear));
    end.set(withTiming(projection.phase === "active" ? 0 : 1 - projection.remainingMs / SESSION_ENDING_MS, linear));
  }, [activeSession, end, progress, projection]);

  useEffect(() => {
    rest.set(withTiming(isPaused ? 1 : 0, { duration: DIM_FADE_MS }));
    orb.set(withTiming(isPaused ? PAUSED_ORB : SITTING_ORB, { duration: DIM_FADE_MS }));
  }, [isPaused, orb, rest]);

  const keepControlsAwake = isPaused || endSheetOpen;
  const wake = useCallback(() => {
    if (dimTimer.current) {
      clearTimeout(dimTimer.current);
    }
    controlsOpacity.set(withTiming(1, { duration: 240 }));
    if (!keepControlsAwake) {
      dimTimer.current = setTimeout(() => {
        controlsOpacity.set(withTiming(DIMMED_OPACITY, { duration: DIM_FADE_MS }));
      }, DIM_AFTER_MS);
    }
  }, [controlsOpacity, keepControlsAwake]);

  useEffect(() => {
    wake();
    return () => {
      if (dimTimer.current) {
        clearTimeout(dimTimer.current);
      }
    };
  }, [wake]);

  const controlsStyle = useAnimatedStyle(() => ({ opacity: controlsOpacity.get() }));

  useEffect(() => {
    if (!activeSession) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setEndSheetOpen(true);
      return true;
    });
    return () => subscription.remove();
  }, [activeSession]);

  useEffect(() => {
    if (phase === "ending") {
      announce("Gently returning.");
    } else if (phase === "complete") {
      announce("Saving your sit.");
    }
  }, [phase]);

  useEffect(() => {
    if (!activeSession || !projection?.isComplete || completionStarted.current || completionError) {
      return;
    }
    completionStarted.current = true;
    void (async () => {
      try {
        const completed = await completeSession();
        const sessionId = completed?.id ?? pendingCompletion?.id ?? observedSessionId;
        router.replace({
          pathname: "/session-complete",
          params: sessionId ? { id: sessionId, ...(shouldPlayCompletionSound ? { playSound: "1" } : {}) } : {},
        });
      } catch {
        completionStarted.current = false;
        setCompletionError(true);
      }
    })();
  }, [
    activeSession,
    completeSession,
    completionError,
    observedSessionId,
    pendingCompletion?.id,
    projection?.isComplete,
    router,
    shouldPlayCompletionSound,
  ]);

  if (!activeSession || !projection) {
    const playSound =
      pendingCompletion && !endedEarly && pendingCompletion.id === observedSessionId && shouldPlayCompletionSound
        ? "1"
        : undefined;
    // The stage keeps its place in the tree, so the sky stays drawn while the
    // next screen fades in over it.
    return (
      <View className="flex-1">
        <PracticeStage controls={controls} heading={null} lens={() => null} footer={null} />
        <Redirect
          href={
            pendingCompletion
              ? {
                  pathname: "/session-complete",
                  params: { id: pendingCompletion.id, ...(playSound ? { playSound } : {}) },
                }
              : { pathname: "/(tabs)/today", params: { returning: "1" } }
          }
        />
      </View>
    );
  }

  const wholeMinutes = Math.floor(projection.elapsedMs / 60_000);
  const isEnding = projection.phase !== "active";
  const soundLabel = getCompletionSoundLabel(activeSession.completionSound).toLowerCase();
  const startMinute = minuteOfDay(activeSession.startedAtMs);
  const anchor = nearestAnchor(startMinute, anchorsFromPracticeTimes(preferences.practiceTimes));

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

  const footer = (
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
  );

  return (
    <View className="flex-1" onTouchStart={wake}>
      <PracticeStage
        controls={controls}
        heading={null}
        aside={
          layout === "side-by-side" ? (
            <Text className="font-sans text-[13px] leading-[19px] text-muted">
              <Text className="font-medium text-foreground">{anchor ? `${anchor.label} sit` : "Sit"}</Text>
              {`\nBegan at ${formatMinuteOfDay(startMinute)}`}
            </Text>
          ) : null
        }
        lens={(size) => (
          <OpticalLens
            size={size}
            progress={progress}
            hold={controls.hold}
            open={controls.open}
            accessible
            accessibilityRole="timer"
            accessibilityLabel={`${formatRemainingTime(projection.remainingMs)} remaining`}
          >
            <Typography variant="timer" align="center" selectable>
              {formatRemainingTime(projection.remainingMs)}
            </Typography>
          </OpticalLens>
        )}
        footer={footer}
      />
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
    </View>
  );
}
