import { Stack } from "expo-router";

import { OnboardingSkyProvider } from "@/components/screens/onboarding/onboarding-sky";
import { useMeditation } from "@/providers/meditation-provider";

export default function OnboardingLayout() {
  const { reducedMotion } = useMeditation();

  // Reduced motion drops the slide but keeps a fade, the same substitution
  // iOS makes for its own transitions.
  return (
    <OnboardingSkyProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reducedMotion ? "fade" : "slide_from_right",
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
    </OnboardingSkyProvider>
  );
}
