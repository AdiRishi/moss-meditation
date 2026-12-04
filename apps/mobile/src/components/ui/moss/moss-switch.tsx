import { Switch } from "heroui-native";
import { View } from "react-native";

type MossSwitchProps = {
  accessibilityLabel: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
};

/**
 * HeroUI's switch at Moss's size: the accent track carries the ink-on-paper
 * action colour, and a hairline keeps the off track visible on dark panels.
 */
export function MossSwitch({ accessibilityLabel, value, onValueChange, disabled = false }: MossSwitchProps) {
  return (
    <Switch
      accessibilityLabel={accessibilityLabel}
      isSelected={value}
      onSelectedChange={onValueChange}
      isDisabled={disabled}
      hitSlop={8}
      className="h-[30px] w-[50px] shrink-0"
      // The thumb travels the root's outer width, so a border on the root would push it off centre.
      background={<View pointerEvents="none" className="absolute inset-0 rounded-full border border-line" />}
    >
      <Switch.Thumb className="start-[3px] size-6" />
    </Switch>
  );
}
