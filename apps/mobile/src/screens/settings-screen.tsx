import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AdaptiveSplit } from "@/components/adaptive-split";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { SettingsPanel } from "@/components/screens/settings/settings-panels";
import {
  SETTINGS_SECTIONS,
  SETTINGS_TITLES,
  settingsSummary,
  type SettingsSection,
} from "@/components/screens/settings/settings-sections";
import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { PageSky } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { getAppVersion } from "@/lib/app-version";
import { cn } from "@/lib/cn";
import { useAdaptiveLayout } from "@/lib/hinge";
import { useMeditation } from "@/providers/meditation-provider";

/**
 * Settings as a list beside the chosen section on wide windows and folds,
 * and as a list that pushes each section on a phone.
 */
export function SettingsScreen() {
  const router = useRouter();
  const layout = useAdaptiveLayout();
  const colors = useThemeColors();
  const { preferences } = useMeditation();
  const [selected, setSelected] = useState<SettingsSection>("schedule");
  const isStacked = layout === "stacked";
  const appVersion = getAppVersion();

  const list = (
    <ScreenScrollView contentClassName={isStacked ? "max-w-[640px] gap-0" : "max-w-[360px] gap-0"}>
      <View className="mb-3.5 min-h-11 justify-center">
        <Typography accessibilityRole="header" variant="title">
          Settings
        </Typography>
      </View>
      <View className="mt-1.5">
        {SETTINGS_SECTIONS.map((section) => {
          const isOn = !isStacked && section === selected;
          return (
            <MossPressable
              key={section}
              accessibilityRole="button"
              accessibilityState={{ selected: isOn }}
              feedback="highlight"
              className={cn(
                "-mx-3 min-h-[62px] flex-row items-center gap-2.5 overflow-hidden rounded-2xl px-3 py-2.5",
                isOn && "bg-fill-strong",
              )}
              onPress={() =>
                isStacked ? router.push({ pathname: "/settings/[section]", params: { section } }) : setSelected(section)
              }
            >
              <View className="flex-1 gap-0.5">
                <Text className="font-sans text-[15.5px] leading-[21px] font-medium text-foreground">
                  {SETTINGS_TITLES[section]}
                </Text>
                <Text className="font-sans text-[13px] leading-[18px] text-muted">
                  {settingsSummary(section, preferences, appVersion)}
                </Text>
              </View>
              {isStacked ? <MossIcon name="forward" size={13} tintColor={colors.muted} /> : null}
            </MossPressable>
          );
        })}
      </View>
    </ScreenScrollView>
  );

  return (
    <View className="flex-1 bg-background">
      <PageSky />
      <AdaptiveSplit
        primary={list}
        secondary={
          <ScreenScrollView contentClassName="max-w-[560px] gap-0">
            <SettingsPanel key={selected} section={selected} />
          </ScreenScrollView>
        }
      />
    </View>
  );
}
