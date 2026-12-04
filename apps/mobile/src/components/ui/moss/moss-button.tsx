import type { ReactNode } from "react";
import { Text, type PressableProps } from "react-native";
import { tv, type VariantProps } from "tailwind-variants";

import { MossPressable } from "./moss-pressable";

const button = tv({
  slots: {
    root: "flex-row items-center justify-center gap-2 rounded-full",
    label: "font-sans font-medium",
  },
  variants: {
    variant: {
      primary: { root: "h-[52px] bg-action px-[26px]", label: "text-base text-action-ink" },
      quiet: { root: "h-[52px] border border-line-soft bg-fill px-[26px]", label: "text-base text-foreground" },
      danger: { root: "h-[52px] border border-line-soft bg-fill px-[26px]", label: "text-base text-danger" },
      text: { root: "h-11 px-3.5", label: "text-[15px] text-muted" },
    },
    compact: {
      true: { root: "h-12 min-w-[124px]", label: "text-[15px]" },
    },
    disabled: {
      true: { root: "opacity-45" },
    },
  },
  defaultVariants: { variant: "primary" },
});

type MossButtonProps = Omit<PressableProps, "children" | "disabled" | "style"> &
  Omit<VariantProps<typeof button>, "disabled"> & {
    /** Strings get the label styling; other nodes render as they are. */
    children: ReactNode;
    className?: string;
    isDisabled?: boolean;
  };

export function MossButton({ children, className, variant, compact, isDisabled = false, ...props }: MossButtonProps) {
  const { root, label } = button({ variant, compact, disabled: isDisabled });
  return (
    <MossPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      feedback={variant === "text" ? "dim" : "scale"}
      pressedScale={0.98}
      disabled={isDisabled}
      className={root({ class: className })}
      {...props}
    >
      {typeof children === "string" ? (
        <Text className={label()} numberOfLines={1}>
          {children}
        </Text>
      ) : (
        children
      )}
    </MossPressable>
  );
}
