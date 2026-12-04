import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { Linking, Text, View } from "react-native";

import { CompletionSoundOptions } from "@/components/ui/moss/completion-sound-options";
import { MossButton } from "@/components/ui/moss/moss-button";
import { MossSwitch } from "@/components/ui/moss/moss-switch";
import { SegmentedControl } from "@/components/ui/moss/segmented-control";
import { SettingField, SettingRow } from "@/components/ui/moss/setting-row";
import { TimeButton } from "@/components/ui/moss/time-button";
import { WeekdayChips } from "@/components/ui/moss/weekday-chips";
import { Typography } from "@/components/ui/typography";
import { toggleWeekday, updatePracticeTime, type PracticeTime } from "@/domain/meditation";
import { ON_TIME_WINDOW_MINUTES } from "@/domain/rhythm";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useCompletionSounds } from "@/hooks/use-completion-sounds";
import { usePreferenceEdits } from "@/hooks/use-preference-edits";
import { getAppVersion } from "@/lib/app-version";
import { confirmDeleteMossData } from "@/lib/confirm-delete-moss-data";
import {
  useMeditation,
  type NotificationPreferencesSaveResult,
  type PreferenceChanges,
} from "@/providers/meditation-provider";
import { PRACTICE_REMINDER_BODY, anchorsWithQuietReminders } from "@/services/local-notifications";

import { SETTINGS_TITLES, reminderLeadMinutes, type SettingsSection } from "./settings-sections";

const LEAD_OPTIONS = [
  { value: 0, label: "At the time" },
  { value: 5, label: "5 min" },
  { value: 10, label: "10 min" },
  { value: 15, label: "15 min" },
] as const;

const THEME_OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

const SAVE_NOTICES: Partial<Record<NotificationPreferencesSaveResult["status"], string>> = {
  "sync-failed": "Your choice is saved, but notifications could not be updated. Try again.",
};

function quietRemindersNotice(anchors: readonly PracticeTime[]) {
  const names = anchors.map((time) => time.label.toLowerCase());
  const last = names.pop();
  if (!last) {
    return null;
  }
  return names.length === 0
    ? `The ${last} reminder falls within quiet hours, so Moss skips it.`
    : `The ${names.join(", ")} and ${last} reminders fall within quiet hours, so Moss skips them.`;
}

function anchorMinute(time: PracticeTime) {
  return time.hour * 60 + time.minute;
}

/**
 * Saves a settings change straight away and keeps reminders and the
 * completion alert in step with it.
 */
function useSaveSettings() {
  const { saveNotificationPreferences } = useMeditation();
  const [message, setMessage] = useState<string | null>(null);

  const save = (changes: PreferenceChanges) => {
    saveNotificationPreferences(changes, { requestPermission: true }).then(
      (result) => setMessage(SAVE_NOTICES[result.status] ?? null),
      () => setMessage("That change could not be saved. Please try again."),
    );
  };

  return { save, message };
}

function PanelHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View>
      <Typography accessibilityRole="header" variant="h2">
        {title}
      </Typography>
      {children}
    </View>
  );
}

function Notice({ children }: { children: string | null }) {
  return children ? (
    <Typography variant="small" tone="muted" className="mt-4" accessibilityLiveRegion="polite">
      {children}
    </Typography>
  ) : null;
}

function SchedulePanel() {
  const { preferences } = useMeditation();
  const { save, message } = useSaveSettings();
  const updateTime = (id: string, update: Partial<PracticeTime>) =>
    save((current) => ({ practiceTimes: updatePracticeTime(current.practiceTimes, id, update) }));

  return (
    <View>
      <PanelHead title={SETTINGS_TITLES.schedule}>
        <Typography variant="support" className="mt-2.5">
          Anchors are times to aim near. A sit that begins within {ON_TIME_WINDOW_MINUTES} minutes of one counts as on
          time.
        </Typography>
      </PanelHead>
      <SettingField label="Days you plan to sit">
        <WeekdayChips
          selected={preferences.selectedWeekdays}
          onToggle={(day) => save((current) => ({ selectedWeekdays: toggleWeekday(current.selectedWeekdays, day) }))}
        />
      </SettingField>
      <SettingField label="Anchor times">
        <AnchorTimeRows practiceTimes={preferences.practiceTimes} onChange={updateTime} />
      </SettingField>
      <Notice>{message}</Notice>
    </View>
  );
}

export function AnchorTimeRows({
  practiceTimes,
  onChange,
}: {
  practiceTimes: readonly PracticeTime[];
  onChange: (id: string, update: Partial<PracticeTime>) => void;
}) {
  return (
    <View>
      {practiceTimes.map((time, index) => (
        <SettingRow key={time.id} label={time.label} off={!time.enabled} last={index === practiceTimes.length - 1}>
          <TimeButton
            label={`${time.label} anchor`}
            minute={anchorMinute(time)}
            disabled={!time.enabled}
            onChange={(minute) => onChange(time.id, { hour: Math.floor(minute / 60), minute: minute % 60 })}
            testID={`schedule.${time.id}.time`}
          />
          <MossSwitch
            accessibilityLabel={`${time.label} anchor`}
            value={time.enabled}
            onValueChange={(enabled) => onChange(time.id, { enabled })}
          />
        </SettingRow>
      ))}
    </View>
  );
}

function AlertsPanel() {
  const { notificationPermission, preferences } = useMeditation();
  const { save, message } = useSaveSettings();
  const [previewing, setPreviewing] = useState(false);
  const lead = reminderLeadMinutes(preferences);
  const wantsNotifications = preferences.backgroundCompletionAlertsEnabled || preferences.remindersEnabled;
  const permissionBlocked = wantsNotifications && notificationPermission.status !== "granted";
  const soundMuted =
    notificationPermission.status === "granted" &&
    !notificationPermission.allowsSound &&
    preferences.backgroundCompletionAlertsEnabled;

  return (
    <View>
      <PanelHead title={SETTINGS_TITLES.alerts}>
        <Typography variant="support" className="mt-2.5">
          One device permission covers both. Each can be on or off by itself.
        </Typography>
      </PanelHead>
      <SettingField>
        <SettingRow
          label="Completion sound when locked"
          detail="Plays the closing sound if the screen locks during a sit."
        >
          <MossSwitch
            accessibilityLabel="Completion sound when locked"
            value={preferences.backgroundCompletionAlertsEnabled}
            onValueChange={(backgroundCompletionAlertsEnabled) => save({ backgroundCompletionAlertsEnabled })}
          />
        </SettingRow>
        <SettingRow label="Reminders" detail="One quiet notification before each anchor." last>
          <MossSwitch
            accessibilityLabel="Reminders"
            value={preferences.remindersEnabled}
            onValueChange={(remindersEnabled) => save({ remindersEnabled })}
          />
        </SettingRow>
      </SettingField>
      {permissionBlocked || soundMuted ? (
        <View className="mt-4 gap-3">
          <Typography variant="small" tone="muted">
            {permissionBlocked
              ? "Notifications are off in your device settings. Your choices here apply once you allow them."
              : "Notification sounds are off in your device settings, so a sit that ends while locked will be silent."}
          </Typography>
          {soundMuted || !notificationPermission.canAskAgain ? (
            <MossButton variant="quiet" onPress={() => void Linking.openSettings().catch(() => undefined)}>
              Open device settings
            </MossButton>
          ) : null}
        </View>
      ) : null}
      {preferences.remindersEnabled ? (
        <>
          <SettingField label="Remind me before each anchor">
            <SegmentedControl
              accessibilityLabel="Reminder lead time"
              options={LEAD_OPTIONS}
              value={LEAD_OPTIONS.some((option) => option.value === lead) ? lead : 0}
              onChange={(reminderLeadMinutes) =>
                save((current) => ({
                  practiceTimes: current.practiceTimes.map((time) => ({ ...time, reminderLeadMinutes })),
                }))
              }
            />
          </SettingField>
          <SettingField label="Quiet hours">
            <View className="gap-2.5 py-2">
              <View>
                <Text className="font-sans text-[15px] leading-[21px] font-medium text-foreground">
                  Hold reminders between
                </Text>
                <Text className="font-sans text-[13px] leading-[18px] text-muted">
                  Reminders that fall inside are skipped.
                </Text>
              </View>
              <View className="flex-row flex-wrap items-center gap-2.5">
                <TimeButton
                  label="Quiet hours begin"
                  minute={preferences.quietHours.startMinute}
                  onChange={(startMinute) =>
                    save((current) => ({ quietHours: { ...current.quietHours, startMinute } }))
                  }
                  testID="quiet-hours.start"
                />
                <Text className="font-sans text-[15px] text-muted">and</Text>
                <TimeButton
                  label="Quiet hours end"
                  minute={preferences.quietHours.endMinute}
                  onChange={(endMinute) => save((current) => ({ quietHours: { ...current.quietHours, endMinute } }))}
                  testID="quiet-hours.end"
                />
              </View>
            </View>
            <Notice>{quietRemindersNotice(anchorsWithQuietReminders(preferences))}</Notice>
          </SettingField>
          <SettingField>
            <MossButton variant="quiet" onPress={() => setPreviewing((value) => !value)}>
              {previewing ? "Hide the preview" : "Preview a reminder"}
            </MossButton>
            {previewing ? (
              <View
                accessibilityLabel={`Reminder preview. Moss, now. ${PRACTICE_REMINDER_BODY}`}
                accessible
                className="mt-3 rounded-3xl border border-edge bg-glass px-4 py-3"
              >
                <View className="flex-row justify-between">
                  <Text className="font-sans text-[13px] font-semibold text-foreground">Moss</Text>
                  <Text className="font-sans text-xs text-muted">now</Text>
                </View>
                <Text className="mt-0.5 font-sans text-sm leading-5 text-foreground">{PRACTICE_REMINDER_BODY}</Text>
              </View>
            ) : null}
          </SettingField>
        </>
      ) : null}
      <Notice>{message}</Notice>
    </View>
  );
}

function SoundPanel() {
  const { preferences } = useMeditation();
  const { save, message } = useSaveSettings();
  const { play } = useCompletionSounds();

  return (
    <View>
      <PanelHead title={SETTINGS_TITLES.sound}>
        <Typography variant="support" className="mt-2.5">
          The only sound Moss makes. It plays once, when your sit ends. Tap one to hear it.
        </Typography>
      </PanelHead>
      <SettingField>
        <CompletionSoundOptions
          value={preferences.completionSound}
          onSelect={(completionSound) => {
            void play(completionSound).catch(() => undefined);
            if (completionSound !== preferences.completionSound) {
              save({ completionSound });
            }
          }}
        />
      </SettingField>
      <Notice>{message}</Notice>
    </View>
  );
}

function AppearancePanel() {
  const { preferences } = useMeditation();
  const { edit, failed } = usePreferenceEdits();

  return (
    <View>
      <PanelHead title={SETTINGS_TITLES.appearance}>
        <Typography variant="support" className="mt-2.5">
          Light follows the sun through the day. Dark keeps the room deep at every hour.
        </Typography>
      </PanelHead>
      <SettingField label="Theme">
        <SegmentedControl
          accessibilityLabel="Theme"
          options={THEME_OPTIONS}
          value={preferences.appearance}
          onChange={(appearance) => edit({ appearance })}
        />
      </SettingField>
      <SettingField>
        <SettingRow
          label="Reduced motion"
          detail="Still frames and fades replace drifting light and the opening lens."
          last
        >
          <MossSwitch
            accessibilityLabel="Reduced motion"
            value={preferences.reducedMotion}
            onValueChange={(reducedMotion) => edit({ reducedMotion })}
          />
        </SettingRow>
      </SettingField>
      <Notice>{failed ? "That change could not be saved. Please try again." : null}</Notice>
    </View>
  );
}

function Fact({ title, children, last = false }: { title: string; children: string; last?: boolean }) {
  return (
    <View className={last ? "py-[13px]" : "border-b border-line-soft py-[13px]"}>
      <Text className="font-sans text-[14.5px] leading-[21px] font-medium text-foreground">{title}</Text>
      <Text className="font-sans text-[14.5px] leading-[21px] text-muted">{children}</Text>
    </View>
  );
}

function PrivacyPanel() {
  const router = useRouter();
  const { completedSessions, resetAllData } = useMeditation();
  const deleteAction = useAsyncAction();
  const sits = completedSessions.length;

  const deleteAllData = async () => {
    if (await deleteAction.run(resetAllData)) {
      router.replace("/");
    }
  };

  return (
    <View>
      <PanelHead title={SETTINGS_TITLES.privacy}>
        <Text className="mt-3.5 max-w-[400px] font-sans text-[15px] leading-[23px] text-muted">
          Moss has no account and no server. Your practice stays with you.
        </Text>
      </PanelHead>
      <View className="mt-5">
        <Fact title="Stored on this device">Sits, anchors, and settings live in a local database.</Fact>
        <Fact title="No account, no ads">You never sign in, and Moss shows no advertising.</Fact>
        <Fact title="Crash reports">Anonymous technical reports help fix bugs. They never include your practice.</Fact>
        <Fact title={`${sits} ${sits === 1 ? "sit" : "sits"} saved`} last>
          Deleting the app deletes all of it.
        </Fact>
      </View>
      <SettingField>
        <MossButton
          variant="danger"
          accessibilityHint="Permanently deletes your Moss data from this device"
          isDisabled={deleteAction.isPending}
          onPress={() => confirmDeleteMossData(() => void deleteAllData())}
        >
          {deleteAction.isPending ? "Deleting Moss data" : "Delete all Moss data"}
        </MossButton>
        {deleteAction.error ? (
          <Typography variant="small" tone="danger" className="mt-3" accessibilityLiveRegion="polite">
            Moss could not finish deleting your data. Please try again.
          </Typography>
        ) : null}
      </SettingField>
    </View>
  );
}

function AboutPanel() {
  return (
    <View>
      <PanelHead title="Moss">
        <Typography variant="reflection" className="mt-1.5">
          A quiet rhythm for daily practice.
        </Typography>
        <Text className="mt-3.5 max-w-[400px] font-sans text-[15px] leading-[23px] text-muted">
          Choose a time, sit in silence, and return gently. Moss is the structure around your practice, never the
          practice.
        </Text>
      </PanelHead>
      <View className="mt-5">
        <Fact title="Version">{getAppVersion()}</Fact>
        <Fact title="Typefaces" last>
          Newsreader and Geist, SIL Open Font License
        </Fact>
      </View>
    </View>
  );
}

const PANELS = {
  schedule: SchedulePanel,
  alerts: AlertsPanel,
  sound: SoundPanel,
  appearance: AppearancePanel,
  privacy: PrivacyPanel,
  about: AboutPanel,
} as const satisfies Record<SettingsSection, () => ReactNode>;

export function SettingsPanel({ section }: { section: SettingsSection }) {
  const Panel = PANELS[section];
  return <Panel />;
}
