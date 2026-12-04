import { Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { COMPLETION_SOUNDS, type CompletionSound } from "@/domain/meditation";
import { useThemeColors } from "@/hooks/use-theme-colors";
import { cn } from "@/lib/cn";

import { MossPressable } from "./moss-pressable";

/** A drawing of each sound's loudness over time, so the choices differ at a glance. */
const ENVELOPES = {
  "soft-chime": "M1 18 4 4c8 2 22 10 43 13",
  "low-bowl": "M1 18c5-12 9-13 13-12 10 2 20 6 33 8",
  "wood-tone": "M1 18 3 5l6 12M22 18l2-9 5 8 18 1",
} as const satisfies Record<CompletionSound, string>;

type CompletionSoundOptionsProps = {
  value: CompletionSound;
  /** Called for every tap, including the selected sound, so a tap can also preview it. */
  onSelect: (sound: CompletionSound) => void;
};

export function CompletionSoundOptions({ value, onSelect }: CompletionSoundOptionsProps) {
  const colors = useThemeColors();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Completion sound">
      {COMPLETION_SOUNDS.map((sound, index) => {
        const selected = sound.id === value;
        return (
          <MossPressable
            key={sound.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${sound.label}. ${sound.note}`}
            accessibilityHint="Plays a preview"
            feedback="dim"
            className={cn(
              "min-h-[60px] flex-row items-center gap-3 py-2",
              index < COMPLETION_SOUNDS.length - 1 && "border-b border-line-soft",
            )}
            onPress={() => onSelect(sound.id)}
          >
            <Svg width={48} height={20} viewBox="0 0 48 20">
              <Path
                d={ENVELOPES[sound.id]}
                fill="none"
                stroke={colors.muted}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <View className="min-w-0 flex-1">
              <Text className="font-sans text-[15px] leading-[21px] font-medium text-foreground">{sound.label}</Text>
              <Text className="font-sans text-[13px] leading-[18px] text-muted">{sound.note}</Text>
            </View>
            <View
              className={cn(
                "size-[22px] rounded-full",
                selected ? "border-[7px] border-action" : "border-[1.5px] border-line",
              )}
            />
          </MossPressable>
        );
      })}
    </View>
  );
}
