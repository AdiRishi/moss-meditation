import { ObservedRoute } from "@/components/observed-route";
import { SettingsSectionScreen } from "@/screens/settings-section-screen";

export default function SettingsSection() {
  return (
    <ObservedRoute>
      <SettingsSectionScreen />
    </ObservedRoute>
  );
}
