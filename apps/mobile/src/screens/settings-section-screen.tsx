import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Text, View } from "react-native";

import { ScreenScrollView } from "@/components/screen-scroll-view";
import { SettingsPanel } from "@/components/screens/settings/settings-panels";
import { isSettingsSection } from "@/components/screens/settings/settings-sections";
import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { PageSky } from "@/components/ui/moss/sky/living-horizon";
import { useThemeColors } from "@/hooks/use-theme-colors";

/** One settings section, pushed from the list on a phone. */
export function SettingsSectionScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { section } = useLocalSearchParams<{ section: string }>();

  if (!isSettingsSection(section)) {
    return <Redirect href="/settings" />;
  }

  return (
    <View className="flex-1 bg-background">
      <PageSky />
      <ScreenScrollView contentClassName="max-w-[560px] gap-0">
        <MossPressable
          accessibilityRole="button"
          accessibilityLabel="Back to Settings"
          feedback="dim"
          className="-ml-1.5 h-11 flex-row items-center gap-1 self-start pr-2.5"
          onPress={() => router.back()}
        >
          <MossIcon name="back" size={16} tintColor={colors.muted} />
          <Text className="font-sans text-[15px] font-medium text-muted">Settings</Text>
        </MossPressable>
        <SettingsPanel section={section} />
      </ScreenScrollView>
    </View>
  );
}
