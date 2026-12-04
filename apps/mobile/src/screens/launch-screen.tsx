import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { LivingHorizon, useSkyControls } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { durations, easings, motionUnless } from "@/lib/motion";
import { useMeditation } from "@/providers/meditation-provider";

const ONBOARDING_ROUTES = {
  welcome: "/onboarding/welcome",
  goal: "/onboarding/goal",
  schedule: "/onboarding/schedule",
  reminders: "/onboarding/reminders",
  complete: "/(tabs)/today",
} as const;

export function LaunchScreen() {
  const { activeSession, isReady, pendingCompletion, preferences, reducedMotion } = useMeditation();
  const [brandMomentComplete, setBrandMomentComplete] = useState(false);
  const breath = useSharedValue(1);
  const controls = useSkyControls();
  // A sit in progress or waiting to be closed is a return, not a launch.
  const resumesPractice = activeSession !== null || pendingCompletion !== null;

  useEffect(() => {
    if (!isReady || resumesPractice) {
      return;
    }

    const timeout = setTimeout(() => setBrandMomentComplete(true), durations.brandMoment);
    return () => clearTimeout(timeout);
  }, [isReady, resumesPractice]);

  useEffect(() => {
    if (!isReady || reducedMotion) {
      return;
    }

    breath.set(withTiming(1.02, { duration: durations.brandMoment, easing: easings.ambient }));
  }, [breath, isReady, reducedMotion]);

  const breathStyle = useAnimatedStyle(() => ({ transform: [{ scale: breath.get() }] }));

  if (!isReady) {
    return null;
  }

  if (!brandMomentComplete && !resumesPractice) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <LivingHorizon controls={controls} veil={0.08} horizon={0.62} />
        <Animated.View
          entering={FadeIn.duration(durations.entranceSlow)
            .easing(easings.enter)
            .reduceMotion(motionUnless(reducedMotion))}
          exiting={FadeOut.duration(durations.crossfade).easing(easings.exit).reduceMotion(motionUnless(reducedMotion))}
          className="items-center gap-5"
        >
          <Animated.View style={breathStyle}>
            <Typography variant="numeral" align="center">
              Moss
            </Typography>
          </Animated.View>
          <Typography variant="reflection" align="center">
            A quiet rhythm{"\n"}for daily practice.
          </Typography>
        </Animated.View>
      </View>
    );
  }

  if (pendingCompletion) {
    return <Redirect href={{ pathname: "/session-complete", params: { id: pendingCompletion.id } }} />;
  }

  if (activeSession) {
    return <Redirect href="/meditation" />;
  }

  if (!preferences.onboardingCompleted) {
    return <Redirect href={ONBOARDING_ROUTES[preferences.onboardingStep]} />;
  }

  return <Redirect href="/(tabs)/today" />;
}
