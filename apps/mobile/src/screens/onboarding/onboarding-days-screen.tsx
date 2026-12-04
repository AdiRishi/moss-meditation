import { useRouter } from "expo-router";

import { OnboardingStep } from "@/components/screens/onboarding/onboarding-step";
import { WeekdayChips } from "@/components/ui/moss/weekday-chips";
import { Typography } from "@/components/ui/typography";
import { toggleWeekday } from "@/domain/meditation";
import { daysSummary } from "@/domain/rhythm-language";
import { useAsyncAction } from "@/hooks/use-async-action";
import { usePreferenceEdits } from "@/hooks/use-preference-edits";
import { useMeditation } from "@/providers/meditation-provider";

export function OnboardingDaysScreen() {
  const router = useRouter();
  const { preferences, savePreferences } = useMeditation();
  const action = useAsyncAction();
  const { edit, failed } = usePreferenceEdits();

  const next = async () => {
    if (await action.run(() => savePreferences({ onboardingStep: "schedule" }))) {
      router.push("/onboarding/schedule");
    }
  };

  return (
    <OnboardingStep
      step={1}
      title="Which days will you sit?"
      body="Pick a rhythm you can keep. You can change it whenever life does."
      onBack={() => router.back()}
      onNext={() => void next()}
      busy={action.isPending}
      error={action.error || failed ? "That could not be saved. Please try again." : null}
    >
      <WeekdayChips
        selected={preferences.selectedWeekdays}
        onToggle={(day) => edit((current) => ({ selectedWeekdays: toggleWeekday(current.selectedWeekdays, day) }))}
      />
      <Typography variant="support" className="mt-2.5">
        {daysSummary(preferences.selectedWeekdays)}
      </Typography>
    </OnboardingStep>
  );
}
