import { Stack } from "expo-router";
import { ThemeProvider, useTheme } from "expo-router/react-navigation";

import { OnboardingSkyProvider } from "@/components/screens/onboarding/onboarding-sky";
import { useMeditation } from "@/providers/meditation-provider";

export default function OnboardingLayout() {
  const { reducedMotion } = useMeditation();
  const theme = useTheme();

  // The native stack paints its container and every screen with the theme
  // background, which would hide the shared sky behind the steps.
  // Reduced motion drops the slide but keeps a fade, the same substitution
  // iOS makes for its own transitions.
  return (
    <OnboardingSkyProvider>
      <ThemeProvider value={{ ...theme, colors: { ...theme.colors, background: "transparent" } }}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: reducedMotion ? "fade" : "slide_from_right",
          }}
        />
      </ThemeProvider>
    </OnboardingSkyProvider>
  );
}
