import { Text, type TextProps, type TextStyle } from "react-native";
import { type VariantProps, tv } from "tailwind-variants";

import { useSkyTextShadow } from "./sky-text";

const typographyVariants = tv({
  base: "font-sans text-foreground",
  variants: {
    variant: {
      /** The lens numeral that sets a sit's length. */
      numeral: "font-serif text-[88px] leading-[80px] font-light tracking-[-2.6px] lg:text-[104px] lg:leading-[94px]",
      /** The countdown during a sit. */
      timer: "font-serif text-[62px] leading-[62px] font-light tracking-[-1.2px] lg:text-[74px] lg:leading-[74px]",
      h1: "font-serif text-[33px] leading-[37px] tracking-[-0.4px]",
      h2: "font-serif text-[25px] leading-[30px] tracking-[-0.2px]",
      title: "font-serif text-[30px] leading-[36px] tracking-[-0.36px]",
      /** Newsreader numerals in a score or readout. */
      figure: "font-serif text-[23px] leading-[29px]",
      reflection: "font-serif text-[19px] leading-[26px] text-muted italic",
      body: "text-base leading-6",
      bodyBold: "text-base leading-6 font-medium",
      support: "text-sm leading-[21px] text-muted",
      small: "text-sm leading-5",
      smallBold: "text-sm leading-5 font-medium",
      eyebrow: "text-[13px] leading-[18px] font-medium text-muted",
      caption: "text-xs leading-4 text-muted",
      axis: "text-[10.5px] leading-[14px] text-faint",
    },
    tone: {
      default: "",
      muted: "text-muted",
      faint: "text-faint",
      dawn: "text-dawn",
      dusk: "text-dusk",
      danger: "text-danger",
    },
    align: {
      left: "text-left",
      center: "text-center",
      right: "text-right",
    },
  },
  defaultVariants: {
    variant: "body",
    tone: "default",
    align: "left",
  },
});

/** Lining, fixed-width numerals, so counts and times never jitter. */
export const TABULAR_NUMERALS: TextStyle = { fontVariant: ["lining-nums", "tabular-nums"] };

export type TypographyProps = TextProps & VariantProps<typeof typographyVariants>;

/** Display figures stay on one line and grow only a little with the system text size, so they fit the lens. */
const DISPLAY_PROPS: TextProps = { numberOfLines: 1, adjustsFontSizeToFit: true, maxFontSizeMultiplier: 1.2 };

/** Every Moss text. Numerals are tabular everywhere so counts and times never jitter. */
export function Typography({ className, variant, tone, align, style, ...props }: TypographyProps) {
  const skyShadow = useSkyTextShadow();
  return (
    <Text
      className={typographyVariants({ variant, tone, align, class: className })}
      style={[TABULAR_NUMERALS, skyShadow, style]}
      {...(variant === "numeral" || variant === "timer" ? DISPLAY_PROPS : undefined)}
      {...props}
    />
  );
}
