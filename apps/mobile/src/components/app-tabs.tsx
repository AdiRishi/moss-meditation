import { NativeTabs } from "expo-router/native-tabs";

import { useThemeColors } from "@/hooks/use-theme-colors";
import { RouteErrorScreen } from "@/screens/error/generic-error-screen";

/**
 * Today, Rhythm, and Settings. iPad shows them as a sidebar; phones and
 * foldables show a tab bar. A sit and its arrival hide them. A tab that throws
 * shows its own error screen and leaves the other tabs reachable.
 */
export function AppTabs({ hidden = false }: { hidden?: boolean }) {
  const colors = useThemeColors();

  return (
    <NativeTabs
      hidden={hidden}
      activityEnabled
      unstable_screenErrorBoundary={RouteErrorScreen}
      sidebarAdaptable
      backgroundColor={colors.surface}
      indicatorColor={colors.accentSoft}
      tintColor={colors.foreground}
      labelVisibilityMode="labeled"
      iconColor={{ default: colors.muted, selected: colors.foreground }}
      labelStyle={{
        default: { color: colors.muted },
        selected: { color: colors.foreground },
      }}
    >
      <NativeTabs.Trigger name="today">
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "sun.horizon", selected: "sun.horizon.fill" }} md="wb_twilight" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Label>Rhythm</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "circle.dotted", selected: "circle.dotted.circle.fill" }}
          md="donut_large"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
