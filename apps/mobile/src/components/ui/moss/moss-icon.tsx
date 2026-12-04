import { SymbolView, type SymbolViewProps } from "expo-symbols";

export type MossIconName = "back" | "forward" | "chevron-down" | "play";

const ICONS = {
  back: { ios: "chevron.left", android: "chevron_left", web: "chevron_left" },
  forward: { ios: "chevron.right", android: "chevron_right", web: "chevron_right" },
  "chevron-down": { ios: "chevron.down", android: "expand_more", web: "expand_more" },
  play: { ios: "play.fill", android: "play_arrow", web: "play_arrow" },
} as const satisfies Record<MossIconName, SymbolViewProps["name"]>;

type MossIconProps = Omit<SymbolViewProps, "name"> & {
  name: MossIconName;
};

export function MossIcon({ name, size = 22, weight = "light", ...props }: MossIconProps) {
  return <SymbolView name={ICONS[name]} size={size} weight={weight} resizeMode="scaleAspectFit" {...props} />;
}
