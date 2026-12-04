import { Redirect } from "expo-router";

import { AppTabs } from "@/components/app-tabs";
import { SCREEN_WITHOUT_HEADER, ScreenEdgesContext } from "@/components/screen-padding";
import { useMeditation } from "@/providers/meditation-provider";

export default function TabsLayout() {
  const { activeSession, pendingCompletion } = useMeditation();

  if (pendingCompletion) {
    return <Redirect href={{ pathname: "/session-complete", params: { id: pendingCompletion.id } }} />;
  }
  if (activeSession) {
    return <Redirect href="/meditation" />;
  }

  return (
    <ScreenEdgesContext value={SCREEN_WITHOUT_HEADER}>
      <AppTabs />
    </ScreenEdgesContext>
  );
}
