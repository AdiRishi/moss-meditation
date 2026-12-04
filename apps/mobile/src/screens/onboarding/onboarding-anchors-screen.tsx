import { useRouter } from "expo-router";

import { OnboardingStep } from "@/components/screens/onboarding/onboarding-step";
import { AnchorTimeRows } from "@/components/screens/settings/settings-panels";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useMeditation } from "@/providers/meditation-provider";

export function OnboardingAnchorsScreen() {
  const router = useRouter();
  const { preferences, savePreferences } = useMeditation();
  const action = useAsyncAction();

  const next = async () => {
    if (await action.run(() => savePreferences({ ...preferences, onboardingStep: "reminders" }))) {
      router.push("/onboarding/reminders");
    }
  };

  return (
    <OnboardingStep
      step={2}
      title="When in the day?"
      body="Anchors are times to aim near, not appointments. Moss shows how close you land and keeps no score."
      onBack={() => router.back()}
      onNext={() => void next()}
      busy={action.isPending}
      error={action.error ? "That could not be saved. Please try again." : null}
    >
      <AnchorTimeRows
        practiceTimes={preferences.practiceTimes}
        onChange={(id, update) =>
          void action.run(() =>
            savePreferences({
              ...preferences,
              practiceTimes: preferences.practiceTimes.map((time) => (time.id === id ? { ...time, ...update } : time)),
            }),
          )
        }
      />
    </OnboardingStep>
  );
}
