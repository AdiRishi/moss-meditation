import { Text, View } from "react-native";

import { MossIcon } from "@/components/ui/moss/moss-icon";
import { MossPressable } from "@/components/ui/moss/moss-pressable";
import { getCompletionSoundLabel, type CompletionSound } from "@/domain/meditation";
import { useThemeColors } from "@/hooks/use-theme-colors";

type SoundRowProps = {
  sound: CompletionSound;
  expanded?: boolean | undefined;
  onPick: () => void;
  onPreview: () => void;
};

/** "Ends with Soft chime": the sound that closes the next sit, with a preview. */
export function SoundRow({ sound, expanded, onPick, onPreview }: SoundRowProps) {
  const colors = useThemeColors();
  const label = getCompletionSoundLabel(sound);

  return (
    <View className="h-12 w-full max-w-[420px] flex-row items-center gap-2 self-center rounded-full border border-line-soft bg-fill pr-1.5 pl-[18px]">
      <MossPressable
        accessibilityRole="button"
        accessibilityLabel={`Completion sound, ${label}`}
        accessibilityHint="Choose the sound that ends your sit"
        accessibilityState={expanded === undefined ? undefined : { expanded }}
        feedback="dim"
        className="h-full flex-1 flex-row items-center gap-2"
        onPress={onPick}
      >
        <Text className="font-sans text-sm text-muted">Ends with</Text>
        <Text className="font-sans text-sm font-medium text-foreground">{label}</Text>
        <MossIcon name={expanded ? "chevron-up" : "chevron-down"} size={12} tintColor={colors.muted} />
      </MossPressable>
      <MossPressable
        accessibilityRole="button"
        accessibilityLabel={`Preview ${label.toLowerCase()}`}
        feedback="scale"
        pressedScale={0.92}
        hitSlop={4}
        className="size-9 items-center justify-center rounded-full bg-fill-strong"
        onPress={onPreview}
      >
        <MossIcon name="play" size={12} tintColor={colors.foreground} />
      </MossPressable>
    </View>
  );
}
