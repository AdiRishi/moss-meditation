import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Text } from "react-native";

import { TABULAR_NUMERALS } from "@/components/ui/typography";
import { formatMinuteOfDay } from "@/domain/date-time";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { cn } from "@/lib/cn";

import { MossButton } from "./moss-button";
import { MossPressable } from "./moss-pressable";
import { MossSheet } from "./moss-sheet";

type TimeButtonProps = {
  /** Names the time, such as "Morning anchor" or "Quiet hours begin". */
  label: string;
  minute: number;
  onChange: (minute: number) => void;
  disabled?: boolean;
  testID?: string;
};

function dateAtMinute(minute: number) {
  const date = new Date();
  date.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
  return date;
}

function minuteOfDate(date: Date) {
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * A time of day that opens a picker. iOS sets the time in a sheet with wheels;
 * Android opens the system clock dialog.
 */
export function TimeButton({ label, minute, onChange, disabled = false, testID }: TimeButtonProps) {
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(minute);
  const isIOS = process.env.EXPO_OS === "ios";

  const open = () => {
    setDraft(minute);
    setIsOpen(true);
  };

  return (
    <>
      <MossPressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatMinuteOfDay(minute)}`}
        accessibilityState={{ disabled }}
        feedback="dim"
        disabled={disabled}
        hitSlop={{ top: 3, bottom: 3 }}
        className={cn(
          "h-[38px] shrink-0 items-center justify-center rounded-xl border border-line-soft bg-fill px-3.5",
          disabled && "opacity-45",
        )}
        onPress={open}
        testID={testID}
      >
        <Text className="font-sans text-[15px] font-medium text-foreground" style={TABULAR_NUMERALS}>
          {formatMinuteOfDay(minute)}
        </Text>
      </MossPressable>
      {isIOS ? (
        <MossSheet
          visible={isOpen}
          onClose={() => setIsOpen(false)}
          title={label}
          actions={
            <>
              <MossButton variant="quiet" className="flex-1 px-4" onPress={() => setIsOpen(false)}>
                Cancel
              </MossButton>
              <MossButton
                className="flex-1 px-4"
                onPress={() => {
                  setIsOpen(false);
                  onChange(draft);
                }}
              >
                Set time
              </MossButton>
            </>
          }
        >
          <DateTimePicker
            accessibilityLabel={label}
            display="spinner"
            minuteInterval={5}
            mode="time"
            style={{ alignSelf: "center" }}
            textColor={colors.foreground}
            value={dateAtMinute(draft)}
            onValueChange={(_, date) => setDraft(minuteOfDate(date))}
            testID={testID ? `${testID}.picker` : undefined}
          />
        </MossSheet>
      ) : isOpen ? (
        <DateTimePicker
          display="default"
          minuteInterval={5}
          mode="time"
          value={dateAtMinute(minute)}
          positiveButton={{ label: "OK", textColor: colors.foreground }}
          negativeButton={{ label: "Cancel", textColor: colors.muted }}
          onDismiss={() => setIsOpen(false)}
          onValueChange={(_, date) => {
            setIsOpen(false);
            onChange(minuteOfDate(date));
          }}
          testID={testID ? `${testID}.picker` : undefined}
        />
      ) : null}
    </>
  );
}
