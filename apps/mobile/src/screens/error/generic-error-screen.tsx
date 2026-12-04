import type { ErrorBoundaryProps } from "expo-router";
import { View } from "react-native";

import { SCREEN_ALONE, ScreenEdgesContext } from "@/components/screen-padding";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { MossButton } from "@/components/ui/moss/moss-button";
import { PageSky } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";

type ErrorDetails = {
  code?: string | number;
  status?: string;
};

type GenericErrorScreenProps = {
  title?: string;
  message?: string;
  errorDetails?: ErrorDetails;
  onRetry?: () => void;
  onGoHome?: () => void;
};

function Detail({ label, children }: { label: string; children: string | number }) {
  return (
    <View className="flex-row justify-between gap-4">
      <Typography variant="caption" tone="muted">
        {label}
      </Typography>
      <Typography variant="small" numberOfLines={2} className="shrink text-right" selectable>
        {children}
      </Typography>
    </View>
  );
}

export function GenericErrorScreen({
  title = "Something went wrong",
  message = "We encountered an unexpected issue while processing your request.",
  errorDetails,
  onRetry,
  onGoHome,
}: GenericErrorScreenProps) {
  return (
    <View className="flex-1 bg-background">
      <PageSky />
      <ScreenEdgesContext value={SCREEN_ALONE}>
        <ScreenScrollView contentClassName="max-w-[420px] gap-8 pt-10">
          <View className="gap-3">
            <Typography accessibilityRole="header" variant="h1">
              {title}
            </Typography>
            <Typography tone="muted" selectable>
              {message}
            </Typography>
          </View>

          {errorDetails ? (
            <View className="gap-2 rounded-[20px] border border-line-soft bg-glass px-4 py-3.5">
              <Typography variant="eyebrow">Error details</Typography>
              {errorDetails.code != null ? <Detail label="Code">{errorDetails.code}</Detail> : null}
              {errorDetails.status != null ? <Detail label="Status">{errorDetails.status}</Detail> : null}
            </View>
          ) : null}

          {onRetry || onGoHome ? (
            <View className="gap-3">
              {onRetry ? <MossButton onPress={onRetry}>Try again</MossButton> : null}
              {onGoHome ? (
                <MossButton variant={onRetry ? "quiet" : "primary"} onPress={onGoHome}>
                  Go home
                </MossButton>
              ) : null}
            </View>
          ) : null}
        </ScreenScrollView>
      </ScreenEdgesContext>
    </View>
  );
}

/** The fallback for a route that throws, at the root or inside a tab. */
export function RouteErrorScreen({ error, retry }: ErrorBoundaryProps) {
  return (
    <GenericErrorScreen
      title="Something went wrong"
      message="Moss ran into an unexpected issue. Your practice data remains on this device."
      errorDetails={{ status: error.message }}
      onRetry={() => void retry()}
    />
  );
}
