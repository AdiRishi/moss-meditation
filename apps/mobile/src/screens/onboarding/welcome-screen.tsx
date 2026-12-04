import { useRouter } from "expo-router";

import { OnboardingStep } from "@/components/screens/onboarding/onboarding-step";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useMeditation } from "@/providers/meditation-provider";

export function WelcomeScreen() {
  const router = useRouter();
  const { preferences, savePreferences } = useMeditation();
  const action = useAsyncAction();

  const next = async () => {
    if (await action.run(() => savePreferences({ ...preferences, onboardingStep: "goal" }))) {
      router.push("/onboarding/goal");
    }
  };

  return (
    <OnboardingStep
      step={0}
      reflection="A quiet rhythm for daily practice."
      title="Moss keeps the time, so you can let go of it."
      body="Choose how long to sit. The session stays silent, and a soft sound brings you back."
      onNext={() => void next()}
      busy={action.isPending}
      error={action.error ? "That could not be saved. Please try again." : null}
    />
  );
}
