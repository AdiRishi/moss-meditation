import { Redirect } from "expo-router";

import { AppTabs } from "@/components/app-tabs";
import { SCREEN_WITHOUT_HEADER, ScreenEdgesContext } from "@/components/screen-padding";
import { useMeditation } from "@/providers/meditation-provider";

export default function TabsLayout() {
  const { activeSession, pendingCompletion } = useMeditation();

  // The tabs stay drawn while a sit or its arrival fades in over them.
  return (
    <ScreenEdgesContext value={SCREEN_WITHOUT_HEADER}>
      <AppTabs />
      {pendingCompletion ? (
        <Redirect href={{ pathname: "/session-complete", params: { id: pendingCompletion.id } }} />
      ) : activeSession ? (
        <Redirect href="/meditation" />
      ) : null}
    </ScreenEdgesContext>
  );
}
