import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MossButton } from "@/components/ui/moss/moss-button";
import { OverSky } from "@/components/ui/sky-text";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/cn";
import { useAdaptiveLayout } from "@/lib/hinge";

import { WelcomeLens } from "./onboarding-sky";

export const ONBOARDING_STEP_COUNT = 4;

type OnboardingStepProps = {
  /** Zero-based position among the four steps. */
  step: number;
  reflection?: string;
  title: string;
  body: string;
  children?: ReactNode;
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  busy?: boolean;
  error?: string | null;
};

function StepDots({ step }: { step: number }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step + 1} of ${ONBOARDING_STEP_COUNT}`}
      className="flex-row gap-1.5"
    >
      {Array.from({ length: ONBOARDING_STEP_COUNT }, (_, index) => (
        <View
          key={index}
          className={cn("h-1.5 rounded-[3px] bg-foreground", index === step ? "w-[22px]" : "w-1.5 opacity-20")}
        />
      ))}
    </View>
  );
}

/**
 * One onboarding step: words, the step's controls, and a foot with progress
 * and navigation. Wide windows put the words beside the controls; tabletop
 * posture puts them on the upright half.
 */
export function OnboardingStep({
  step,
  reflection,
  title,
  body,
  children,
  onBack,
  onNext,
  nextLabel = "Continue",
  busy = false,
  error = null,
}: OnboardingStepProps) {
  const layout = useAdaptiveLayout();
  const isWelcome = step === 0;

  const words = (
    <OverSky>
      {reflection ? <Typography variant="reflection">{reflection}</Typography> : null}
      <Typography accessibilityRole="header" variant="h1" className={reflection ? "mt-2.5" : ""}>
        {title}
      </Typography>
      <Typography variant="support" className="mt-2.5">
        {body}
      </Typography>
    </OverSky>
  );

  const foot = (
    <View className="mt-[26px]">
      {error ? (
        <Typography variant="small" tone="danger" className="mb-3" accessibilityLiveRegion="polite">
          {error}
        </Typography>
      ) : null}
      <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-4">
        <StepDots step={step} />
        <View className="ml-auto flex-row items-center gap-1">
          {onBack ? (
            <MossButton variant="text" onPress={onBack}>
              Back
            </MossButton>
          ) : null}
          <MossButton className="min-w-[132px]" isDisabled={busy} onPress={onNext}>
            {nextLabel}
          </MossButton>
        </View>
      </View>
    </View>
  );

  if (layout === "tabletop") {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <View className="flex-1 flex-row items-center gap-5 px-10">
          {isWelcome ? (
            <View className="flex-1 items-center">
              <WelcomeLens size={180} />
            </View>
          ) : null}
          <View className="flex-1">{words}</View>
        </View>
        <View className="h-6" />
        <ScrollView
          className="flex-1 border-t border-edge bg-deck"
          contentContainerClassName="grow justify-between px-14 pt-[26px] pb-[30px]"
        >
          <View>{children}</View>
          {foot}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (layout === "side-by-side") {
    return (
      <SafeAreaView style={{ flex: 1, flexDirection: "row" }}>
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow pt-5 pr-3 pb-11 pl-9 lg:pt-10 lg:pr-8 lg:pb-16 lg:pl-[72px]"
        >
          <View className="flex-1 items-center justify-center">{isWelcome ? <WelcomeLens size={196} /> : null}</View>
          {words}
        </ScrollView>
        <View className="w-6" />
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow justify-end pt-5 pr-9 pb-11 pl-3 lg:pt-10 lg:pr-[72px] lg:pb-16 lg:pl-8"
        >
          {children}
          {foot}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerClassName="grow px-6 pt-2.5 pb-[34px]">
        <View className="w-full max-w-[560px] flex-1 self-center">
          <View className="flex-1 items-center justify-center">{isWelcome ? <WelcomeLens size={196} /> : null}</View>
          {words}
          {children ? <View className="mt-[22px]">{children}</View> : null}
          {foot}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
