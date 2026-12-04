import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

import { useMeditation } from "@/providers/meditation-provider";
import { getMossNotificationKind } from "@/services/local-notifications";

export function NotificationResponseNavigator() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  const { activeSession, error, isReady, pendingCompletion, preferences, refresh } = useMeditation();
  const handledIdentifier = useRef<string | null>(null);

  useEffect(() => {
    if (!response) {
      handledIdentifier.current = null;
      return;
    }

    if (!isReady) {
      return;
    }

    if (error) {
      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        handledIdentifier.current = null;
      }
      return;
    }

    const request = response.notification.request;
    const kind = getMossNotificationKind(request.content.data);
    if (!kind || handledIdentifier.current === request.identifier) {
      return;
    }

    handledIdentifier.current = request.identifier;
    try {
      Notifications.clearLastNotificationResponse();
    } catch {
      // The response remains guarded by its handled identifier.
    }

    if (kind === "session-completion") {
      void refresh().then((didRefresh) => {
        if (didRefresh) {
          router.navigate("/(tabs)/today");
        }
      });
      return;
    }

    // A sit in progress or awaiting its arrival lives on Today too.
    if (activeSession || pendingCompletion || preferences.onboardingCompleted) {
      router.navigate("/(tabs)/today");
    } else {
      router.replace("/");
    }
  }, [activeSession, error, isReady, pendingCompletion, preferences.onboardingCompleted, refresh, response, router]);

  return null;
}
