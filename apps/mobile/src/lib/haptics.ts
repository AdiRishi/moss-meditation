import * as Haptics from "expo-haptics";

export function impactHaptic() {
  const feedback =
    process.env.EXPO_OS === "android"
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  void feedback.catch(() => undefined);
}

export function successHaptic() {
  const feedback =
    process.env.EXPO_OS === "android"
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  void feedback.catch(() => undefined);
}
