import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { BackHandler, Text, View } from "react-native";
import Animated, { Easing, FadeIn, useSharedValue, withTiming } from "react-native-reanimated";

import { OpticalLens } from "@/components/screens/practice/optical-lens";
import { PracticeStage } from "@/components/screens/practice/practice-stage";
import { MossButton } from "@/components/ui/moss/moss-button";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { useSkyControls } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { FEELINGS } from "@/domain/meditation";
import { anchorsFromPracticeTimes, sessionMinutes } from "@/domain/rhythm";
import { minutesLabel, timingPhrase } from "@/domain/rhythm-language";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useCompletionSounds } from "@/hooks/use-completion-sounds";
import { cn } from "@/lib/cn";
import { impactHaptic } from "@/lib/haptics";
import { durations, easings, motionUnless } from "@/lib/motion";
import { useMeditation } from "@/providers/meditation-provider";

const ARRIVED_ORB = 0.75;
/** The sound and its ripple play out before the words return. */
const ARRIVAL_PAUSE_MS = 3_200;
const RIPPLE_SECONDS = 2.6;

export function SessionCompleteScreen() {
  const router = useRouter();
  const { id, playSound } = useLocalSearchParams<{ id?: string; playSound?: string }>();
  const { acknowledgeSession, completedSessions, pendingCompletion, preferences, reducedMotion, setSessionFeeling } =
    useMeditation();
  const { play, stop } = useCompletionSounds();
  const action = useAsyncAction();
  const completionSoundStarted = useRef(false);
  const controls = useSkyControls({ open: 1, hold: 1, end: 1, orb: ARRIVED_ORB });
  const progress = useSharedValue(1);
  const session = completedSessions.find((item) => item.id === id) ?? pendingCompletion;
  const sessionId = session?.id;
  const sessionCompletionSound = session?.completionSound;
  const arriving = playSound === "1";
  const { pulse } = controls;

  useEffect(() => {
    if (!sessionId || !sessionCompletionSound || !arriving || completionSoundStarted.current) {
      return;
    }
    completionSoundStarted.current = true;
    impactHaptic();
    pulse.set(0);
    pulse.set(withTiming(RIPPLE_SECONDS, { duration: RIPPLE_SECONDS * 1000, easing: Easing.linear }));
    void play(sessionCompletionSound).catch(() => undefined);
  }, [arriving, play, pulse, sessionCompletionSound, sessionId]);

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => subscription.remove();
  }, [sessionId]);

  if (!session) {
    return <Redirect href="/(tabs)/today" />;
  }

  const minutes = sessionMinutes(session);
  const entering = FadeIn.duration(durations.settle)
    .delay(arriving ? ARRIVAL_PAUSE_MS : 150)
    .easing(easings.enter)
    .reduceMotion(motionUnless(reducedMotion));

  const done = async () => {
    const completed = await action.run(async () => {
      await stop();
      await acknowledgeSession(session.id);
    });
    if (completed) {
      router.replace({ pathname: "/(tabs)/today", params: { returning: "1" } });
    }
  };

  return (
    <PracticeStage
      controls={controls}
      heading={
        <Animated.View entering={entering}>
          <Typography variant="reflection">Welcome back.</Typography>
          <Typography accessibilityRole="header" variant="h1" className="mt-1.5">
            You sat for {minutesLabel(minutes)}.
          </Typography>
          <Typography variant="support" className="mt-2.5" selectable>
            {timingPhrase(session, anchorsFromPracticeTimes(preferences.practiceTimes))}
          </Typography>
        </Animated.View>
      }
      lens={(size) => (
        <OpticalLens size={size} progress={progress} hold={controls.hold} open={controls.open}>
          <Animated.View
            entering={entering}
            className="items-center"
            accessible
            accessibilityLabel={minutesLabel(minutes)}
          >
            <Typography variant="numeral" align="center">
              {minutes}
            </Typography>
            <Typography variant="eyebrow" align="center" className="mt-1.5">
              {minutes === 1 ? "minute" : "minutes"}
            </Typography>
          </Animated.View>
        </OpticalLens>
      )}
      footer={
        <Animated.View entering={entering} className="w-full max-w-[420px] gap-2.5 self-center">
          <View className="flex-row justify-between">
            <Text className="font-sans text-[13px] leading-[18px] font-medium text-foreground">How do you feel?</Text>
            <Text className="font-sans text-[13px] leading-[18px] text-faint">Optional</Text>
          </View>
          <View accessibilityRole="radiogroup" accessibilityLabel="How do you feel?" className="flex-row gap-1.5">
            {FEELINGS.map((feeling) => {
              const selected = session.feeling === feeling.id;
              return (
                <MossPressable
                  key={feeling.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: action.isPending }}
                  disabled={action.isPending}
                  feedback="scale"
                  pressedScale={0.96}
                  className={cn(
                    "h-[42px] flex-1 items-center justify-center rounded-full",
                    selected ? "bg-action" : "border border-line-soft bg-fill",
                  )}
                  onPress={() => {
                    impactHaptic();
                    void action.run(async () => {
                      await setSessionFeeling(session.id, feeling.id);
                    });
                  }}
                >
                  <Text
                    className={cn(
                      "font-sans text-[13.5px] font-medium",
                      selected ? "text-action-ink" : "text-foreground",
                    )}
                  >
                    {feeling.label}
                  </Text>
                </MossPressable>
              );
            })}
          </View>
          {action.error ? (
            <Typography variant="small" tone="danger" align="center" accessibilityLiveRegion="polite">
              That change could not be saved. Please try again.
            </Typography>
          ) : null}
          <MossButton className="mt-1.5 w-full" isDisabled={action.isPending} onPress={() => void done()}>
            Done
          </MossButton>
        </Animated.View>
      }
    />
  );
}
