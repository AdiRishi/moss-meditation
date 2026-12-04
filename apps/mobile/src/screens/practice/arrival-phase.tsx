import { useEffect, useState } from "react";
import { BackHandler, Text, View } from "react-native";
import Animated, { Easing, FadeIn, ReduceMotion, useSharedValue, withTiming } from "react-native-reanimated";

import type { PracticeScene } from "@/components/screens/practice/practice-stage";
import { MossButton } from "@/components/ui/moss/moss-button";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import type { SkyControls } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { FEELINGS, type CompletedSession } from "@/domain/meditation";
import { anchorsFromPracticeTimes, sessionMinutes } from "@/domain/rhythm";
import { minutesLabel, timingPhrase } from "@/domain/rhythm-language";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useCompletionSounds } from "@/hooks/use-completion-sounds";
import { cn } from "@/lib/cn";
import { impactHaptic } from "@/lib/haptics";
import { durations, easings } from "@/lib/motion";
import { useMeditation } from "@/providers/meditation-provider";

export const ARRIVED_ORB = 0.75;
/** The sound and its ripple play out before the words return. */
const ARRIVAL_PAUSE_MS = 3_200;
const RIPPLE_SECONDS = 2.6;

/**
 * The arrival after a sit on the practice stage: how long the sit was, when
 * it began against its anchor, and an optional feeling. A sit seen through to
 * its end arrives with the completion sound and its ripple first.
 */
export function useArrivalPhase(
  controls: SkyControls,
  session: CompletedSession | null,
  chimeSessionId: string | null,
): PracticeScene | null {
  const { acknowledgeSession, preferences, reducedMotion, setSessionFeeling } = useMeditation();
  const { play, stop } = useCompletionSounds();
  const action = useAsyncAction();
  const progress = useSharedValue(1);
  const [arrival, setArrival] = useState<{ id: string; chimes: boolean } | null>(null);
  const { end, orb, pulse } = controls;
  const sessionId = session?.id ?? null;
  const completionSound = session?.completionSound;

  if (sessionId !== null && sessionId !== arrival?.id) {
    setArrival({ id: sessionId, chimes: sessionId === chimeSessionId });
  }
  const chimes = arrival !== null && arrival.id === sessionId && arrival.chimes;

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    const settle = { duration: durations.settle, easing: easings.ambient };
    orb.set(withTiming(ARRIVED_ORB, settle));
    end.set(withTiming(1, settle));
  }, [end, orb, sessionId]);

  useEffect(() => {
    if (!sessionId || !completionSound || !chimes) {
      return;
    }
    impactHaptic();
    pulse.set(0);
    pulse.set(withTiming(RIPPLE_SECONDS, { duration: RIPPLE_SECONDS * 1000, easing: Easing.linear }));
    void play(completionSound).catch(() => undefined);
  }, [chimes, completionSound, play, pulse, sessionId]);

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => subscription.remove();
  }, [sessionId]);

  if (!session) {
    return null;
  }

  const minutes = sessionMinutes(session);
  // The words wait for the sound either way; reduced motion shortens only their fade.
  const entering = FadeIn.duration(reducedMotion ? durations.crossfade : durations.settle)
    .delay(chimes ? ARRIVAL_PAUSE_MS : 150)
    .easing(easings.enter)
    .reduceMotion(ReduceMotion.Never);

  const done = () =>
    void action.run(async () => {
      await stop();
      await acknowledgeSession(session.id);
    });

  return {
    headingPlacement: "center",
    heading: (
      <Animated.View key="arrival" entering={entering}>
        <Typography variant="reflection">Welcome back.</Typography>
        <Typography accessibilityRole="header" variant="h1" className="mt-1.5">
          You sat for {minutesLabel(minutes)}.
        </Typography>
        <Typography variant="support" className="mt-2.5" selectable>
          {timingPhrase(session, anchorsFromPracticeTimes(preferences.practiceTimes))}
        </Typography>
      </Animated.View>
    ),
    lens: {
      progress,
      content: (
        <Animated.View
          key="arrival"
          entering={entering}
          className="items-center"
          accessible
          accessibilityLabel={minutesLabel(minutes)}
        >
          <Typography variant="numeral" align="center">
            {minutes}
          </Typography>
          <Typography variant="eyebrow" align="center" className="mt-1.5" maxFontSizeMultiplier={1.2}>
            {minutes === 1 ? "minute" : "minutes"}
          </Typography>
        </Animated.View>
      ),
    },
    footer: (
      <Animated.View key="arrival" entering={entering} className="w-full max-w-[420px] gap-2.5 self-center">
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
                  "h-[42px] flex-1 items-center justify-center rounded-full px-2",
                  selected ? "bg-action" : "border border-line-soft bg-fill",
                )}
                onPress={() => {
                  impactHaptic();
                  void action.run(async () => {
                    await setSessionFeeling(session.id, selected ? null : feeling.id);
                  });
                }}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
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
        <MossButton className="mt-1.5 w-full" isDisabled={action.isPending} onPress={done}>
          Done
        </MossButton>
      </Animated.View>
    ),
  };
}
