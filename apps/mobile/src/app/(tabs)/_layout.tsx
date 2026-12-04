import { Redirect, useSegments } from "expo-router";

import { AppTabs } from "@/components/app-tabs";
import { SCREEN_WITHOUT_HEADER, ScreenEdgesContext } from "@/components/screen-padding";
import { useMeditation } from "@/providers/meditation-provider";

export default function TabsLayout() {
  const { activeSession, pendingCompletion } = useMeditation();
  const segments = useSegments();
  const inPractice = activeSession !== null || pendingCompletion !== null;

  // A sit hides the tab bar, so a sit that begins or is opened on another tab brings Today forward.
  return (
    <ScreenEdgesContext value={SCREEN_WITHOUT_HEADER}>
      {inPractice && segments[1] !== "today" ? <Redirect href="/(tabs)/today" /> : null}
      <AppTabs hidden={inPractice} />
    </ScreenEdgesContext>
  );
}
