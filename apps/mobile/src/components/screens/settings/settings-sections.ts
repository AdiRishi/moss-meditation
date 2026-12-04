import { getCompletionSoundLabel, type AppPreferences } from "@/domain/meditation";
import { anchorsFromPracticeTimes } from "@/domain/rhythm";
import { scheduleSummary } from "@/domain/rhythm-language";

export const SETTINGS_SECTIONS = ["schedule", "alerts", "sound", "appearance", "privacy", "about"] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export function isSettingsSection(value: string | undefined): value is SettingsSection {
  return SETTINGS_SECTIONS.some((section) => section === value);
}

const APPEARANCE_LABELS = { system: "System", light: "Light", dark: "Dark" } as const;

export function reminderLeadMinutes(preferences: AppPreferences) {
  return preferences.practiceTimes[0]?.reminderLeadMinutes ?? 0;
}

export const SETTINGS_TITLES = {
  schedule: "Schedule and anchor times",
  alerts: "Alerts and reminders",
  sound: "Completion sound",
  appearance: "Appearance",
  privacy: "Privacy",
  about: "About",
} as const satisfies Record<SettingsSection, string>;

export function settingsSummary(section: SettingsSection, preferences: AppPreferences, appVersion: string) {
  switch (section) {
    case "schedule":
      return scheduleSummary(preferences.selectedWeekdays, anchorsFromPracticeTimes(preferences.practiceTimes));
    case "alerts": {
      if (!preferences.remindersEnabled) {
        return "Reminders off";
      }
      const lead = reminderLeadMinutes(preferences);
      return lead ? `${lead} minutes before each anchor` : "At each anchor";
    }
    case "sound":
      return getCompletionSoundLabel(preferences.completionSound);
    case "appearance":
      return `${APPEARANCE_LABELS[preferences.appearance]}${preferences.reducedMotion ? ", reduced motion" : ""}`;
    case "privacy":
      return "On this device only";
    case "about":
      return `Moss ${appVersion}`;
  }
}
