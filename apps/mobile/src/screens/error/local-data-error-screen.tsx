import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { View } from "react-native";

import { SCREEN_WITHOUT_HEADER, ScreenEdgesContext } from "@/components/screen-padding";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { MossButton } from "@/components/ui/moss/moss-button";
import { Typography } from "@/components/ui/typography";
import { useAsyncAction } from "@/hooks/use-async-action";
import { confirmDeleteMossData } from "@/lib/confirm-delete-moss-data";

type LocalDataErrorScreenProps = {
  onRetry: () => void | Promise<void>;
  onReset: () => void | Promise<void>;
};

export function LocalDataErrorScreen({ onRetry, onReset }: LocalDataErrorScreenProps) {
  const resetAction = useAsyncAction();

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  const confirmReset = () => {
    confirmDeleteMossData(
      () =>
        void resetAction.run(async () => {
          await onReset();
        }),
    );
  };

  return (
    <ScreenEdgesContext value={SCREEN_WITHOUT_HEADER}>
      <ScreenScrollView contentClassName="justify-center gap-8">
        <View className="gap-3">
          <Typography accessibilityRole="header" variant="h1">
            Your practice data needs a moment.
          </Typography>
          <Typography tone="muted" selectable>
            Moss could not open its local storage. You can try again without changing anything.
          </Typography>
        </View>
        <View className="gap-3">
          <MossButton isDisabled={resetAction.isPending} onPress={onRetry}>
            Try again
          </MossButton>
          <MossButton variant="quiet" isDisabled={resetAction.isPending} onPress={confirmReset}>
            {resetAction.isPending ? "Deleting Moss data…" : "Delete all Moss data"}
          </MossButton>
          {resetAction.error ? (
            <Typography variant="small" tone="danger" align="center">
              Moss couldn’t finish deleting your data. Please try again.
            </Typography>
          ) : null}
          <Typography variant="caption" tone="muted" align="center">
            This permanently deletes settings and practice history stored on this device.
          </Typography>
        </View>
      </ScreenScrollView>
    </ScreenEdgesContext>
  );
}
