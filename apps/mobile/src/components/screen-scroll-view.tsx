import { ScrollView, View, type ScrollViewProps } from "react-native";

import { cn } from "@/lib/cn";

import { useScreenPadding } from "./screen-padding";

type ScreenScrollViewProps = Omit<ScrollViewProps, "contentContainerClassName"> & {
  /** Classes for the content column, such as its maximum width. */
  contentClassName?: string;
};

/**
 * The scrolling body of a screen inside native tabs, a native stack, or an
 * `AdaptiveSplit` pane. It pads its content with `useScreenPadding()`.
 * Other `ScrollView` props pass through.
 */
export function ScreenScrollView({ className, contentClassName, children, ...props }: ScreenScrollViewProps) {
  const padding = useScreenPadding();

  return (
    <ScrollView
      className={cn("flex-1", className)}
      contentContainerClassName={padding.className}
      contentContainerStyle={padding.style}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode={process.env.EXPO_OS === "ios" ? "interactive" : "on-drag"}
      keyboardShouldPersistTaps="handled"
      {...props}
    >
      <View className={cn("w-full gap-6 self-center", contentClassName)}>{children}</View>
    </ScrollView>
  );
}
