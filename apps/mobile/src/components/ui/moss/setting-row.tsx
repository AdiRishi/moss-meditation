import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { cn } from "@/lib/cn";

type SettingRowProps = {
  label: string;
  detail?: string;
  /** Controls at the end of the row, such as a switch or a time. */
  children?: ReactNode;
  /** Dims the label and controls of a switched-off row. */
  off?: boolean;
  last?: boolean;
};

/** One line of a settings group, divided from the next by a hairline. */
export function SettingRow({ label, detail, children, off = false, last = false }: SettingRowProps) {
  return (
    <View className={cn("min-h-[60px] flex-row items-center gap-3 py-2", !last && "border-b border-line-soft")}>
      <View className={cn("min-w-0 flex-1", off && "opacity-45")}>
        <Text className="font-sans text-[15px] leading-[21px] font-medium text-foreground">{label}</Text>
        {detail ? <Text className="font-sans text-[13px] leading-[18px] text-muted">{detail}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** A labelled group of controls inside a settings panel. */
export function SettingField({
  label,
  children,
  className,
}: {
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <View className={cn("mt-[26px]", className)}>
      {label ? (
        <Text className="mb-2.5 font-sans text-[13px] leading-[18px] font-medium text-muted">{label}</Text>
      ) : null}
      {children}
    </View>
  );
}
