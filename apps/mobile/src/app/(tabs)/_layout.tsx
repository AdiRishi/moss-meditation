import { AppTabs } from "@/components/app-tabs";
import { SCREEN_WITHOUT_HEADER, ScreenEdgesContext } from "@/components/screen-padding";
import { useMeditation } from "@/providers/meditation-provider";

export default function TabsLayout() {
  const { activeSession, pendingCompletion } = useMeditation();

  return (
    <ScreenEdgesContext value={SCREEN_WITHOUT_HEADER}>
      <AppTabs hidden={activeSession !== null || pendingCompletion !== null} />
    </ScreenEdgesContext>
  );
}
