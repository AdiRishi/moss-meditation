import { ObservedRoute } from "@/components/observed-route";
import { OnboardingAnchorsScreen } from "@/screens/onboarding/onboarding-anchors-screen";

export default function OnboardingAnchors() {
  return (
    <ObservedRoute>
      <OnboardingAnchorsScreen />
    </ObservedRoute>
  );
}
