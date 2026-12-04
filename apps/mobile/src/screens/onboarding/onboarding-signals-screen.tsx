import { useRouter } from "expo-router";
import { Text, View } from "react-native";

import { OnboardingStep } from "@/components/screens/onboarding/onboarding-step";
import { reminderLeadMinutes } from "@/components/screens/settings/settings-sections";
import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { MossSwitch } from "@/components/ui/moss/moss-switch";
import { SettingRow } from "@/components/ui/moss/setting-row";
import { COMPLETION_SOUNDS } from "@/domain/meditation";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useCompletionSounds } from "@/hooks/use-completion-sounds";
import { usePreferenceEdits } from "@/hooks/use-preference-edits";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { cn } from "@/lib/cn";
import { useMeditation } from "@/providers/meditation-provider";

export function OnboardingSignalsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { preferences, saveNotificationPreferences } = useMeditation();
  const { play } = useCompletionSounds();
  const action = useAsyncAction();
  const lead = reminderLeadMinutes(preferences);
  const { edit: update, failed } = usePreferenceEdits();

  const finish = async () => {
    const finished = await action.run(async () => {
      await saveNotificationPreferences(
        { onboardingStep: "complete", onboardingCompleted: true },
        { requestPermission: preferences.backgroundCompletionAlertsEnabled || preferences.remindersEnabled },
      );
    });
    if (finished) {
      router.replace("/(tabs)/today");
    }
  };

  return (
    <OnboardingStep
      step={3}
      title="How should Moss reach you?"
      body="One sound ends each sit. Reminders are optional and stay quiet."
      onBack={() => router.back()}
      onNext={() => void finish()}
      nextLabel="Start practising"
      busy={action.isPending}
      error={
        action.error
          ? "Setup could not finish. Your choices are still here. Please try again."
          : failed
            ? "That could not be saved. Please try again."
            : null
      }
    >
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Completion sound"
        className="mt-1 flex-row flex-wrap gap-1.5"
      >
        {COMPLETION_SOUNDS.map((sound) => {
          const selected = sound.id === preferences.completionSound;
          return (
            <MossPressable
              key={sound.id}
              accessibilityRole="radio"
              accessibilityLabel={sound.label}
              accessibilityState={{ checked: selected }}
              accessibilityHint="Plays a preview"
              feedback="scale"
              pressedScale={0.96}
              className={cn(
                "h-[42px] flex-row items-center gap-2 rounded-full pr-4 pl-3",
                selected ? "bg-action" : "border border-line-soft bg-fill",
              )}
              onPress={() => {
                void play(sound.id).catch(() => undefined);
                update({ completionSound: sound.id });
              }}
            >
              <MossIcon name="play" size={10} tintColor={selected ? colors.accentForeground : colors.foreground} />
              <Text
                className={cn("font-sans text-[13.5px] font-medium", selected ? "text-action-ink" : "text-foreground")}
              >
                {sound.label}
              </Text>
            </MossPressable>
          );
        })}
      </View>
      <View className="mt-3">
        <SettingRow label="Play it when the screen is locked">
          <MossSwitch
            accessibilityLabel="Play the completion sound when the screen is locked"
            value={preferences.backgroundCompletionAlertsEnabled}
            onValueChange={(backgroundCompletionAlertsEnabled) => update({ backgroundCompletionAlertsEnabled })}
          />
        </SettingRow>
        <SettingRow
          label="Remind me before each anchor"
          detail={`${lead ? `${lead} minutes ahead` : "At each anchor"}, never during quiet hours`}
          last
        >
          <MossSwitch
            accessibilityLabel="Reminders"
            value={preferences.remindersEnabled}
            onValueChange={(remindersEnabled) => update({ remindersEnabled })}
          />
        </SettingRow>
      </View>
    </OnboardingStep>
  );
}
