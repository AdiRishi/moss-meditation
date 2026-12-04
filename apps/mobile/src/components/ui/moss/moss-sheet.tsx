import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { cn } from "@/lib/cn";
import { MEDIUM_BREAKPOINT, useAdaptiveLayout } from "@/lib/hinge";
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

/**
 * A glass sheet over a dimmed screen. On a phone it rises from the bottom
 * edge, floating on iOS and flush with the edge on Android. Wide windows,
 * tall tablets among them, centre it, and tabletop posture keeps it on the
 * flat half. The sheet never grows past the window: its body scrolls, and
 * the title and actions stay in place.
 */
export function MossSheet({ visible, onClose, title, description, children, actions }: MossSheetProps) {
  const layout = useAdaptiveLayout();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotionPreference();
  const entering = FadeInDown.duration(durations.entranceSlow)
    .easing(easings.enter)
    .reduceMotion(motionUnless(reducedMotion));
  const placement = layout === "tabletop" ? "tabletop" : width >= MEDIUM_BREAKPOINT ? "centered" : "phone";
  const isFlush = placement === "phone" && process.env.EXPO_OS === "android";

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="absolute inset-0 bg-backdrop"
          onPress={onClose}
        />
        <View
          pointerEvents="box-none"
          className={cn(
            "items-center",
            placement === "tabletop"
              ? "absolute inset-x-0 bottom-0 h-1/2 justify-center px-2 pb-safe-offset-2"
              : "flex-1",
            placement === "centered" && "justify-center px-safe-offset-6 py-safe-offset-6",
            placement === "phone" && (isFlush ? "justify-end" : "justify-end px-2 pb-safe-offset-2"),
          )}
        >
          <Animated.View
            entering={entering}
            accessibilityViewIsModal
            className={cn(
              "max-h-full w-full max-w-[420px] border border-edge bg-sheet px-[22px] pt-[22px] shadow-xl",
              isFlush ? "max-w-none rounded-t-[28px] border-b-0 pb-safe-offset-[22px]" : "rounded-[34px] pb-[22px]",
            )}
          >
            <Text accessibilityRole="header" className="mb-1 font-serif text-[23px] leading-[29px] text-foreground">
              {title}
            </Text>
            {description ? (
              <Text className="mb-2 font-sans text-sm leading-[21px] text-muted">{description}</Text>
            ) : null}
            {children ? (
              <ScrollView className="shrink grow-0" alwaysBounceVertical={false}>
                {children}
              </ScrollView>
            ) : null}
            <View className="mt-4 flex-row gap-2">{actions}</View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}
