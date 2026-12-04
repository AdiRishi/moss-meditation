import type { ReactNode } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { durations, easings, motionUnless } from "@/lib/motion";
import { useReducedMotionPreference } from "@/providers/meditation-provider";

type MossSheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** One or two buttons, laid side by side at the foot of the sheet. */
  actions: ReactNode;
};

/** A glass sheet that rises from the bottom edge over a dimmed screen. */
export function MossSheet({ visible, onClose, title, description, children, actions }: MossSheetProps) {
  const reducedMotion = useReducedMotionPreference();
  const entering = FadeInDown.duration(durations.entranceSlow)
    .easing(easings.enter)
    .reduceMotion(motionUnless(reducedMotion));

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-end px-2 pb-safe-offset-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="absolute inset-0 bg-[rgb(8_10_20/0.28)] dark:bg-[rgb(0_0_0/0.5)]"
          onPress={onClose}
        />
        <Animated.View
          entering={entering}
          accessibilityViewIsModal
          className="w-full max-w-[420px] rounded-[34px] border border-edge bg-sheet px-[22px] pt-2.5 pb-[22px] shadow-xl"
        >
          <View className="mx-auto mb-3.5 h-1 w-[38px] rounded-sm bg-foreground opacity-20" />
          <Text accessibilityRole="header" className="mb-1 font-serif text-[23px] leading-[29px] text-foreground">
            {title}
          </Text>
          {description ? <Text className="mb-2 font-sans text-sm leading-[21px] text-muted">{description}</Text> : null}
          {children}
          <View className="mt-4 flex-row gap-2">{actions}</View>
        </Animated.View>
      </View>
    </Modal>
  );
}
