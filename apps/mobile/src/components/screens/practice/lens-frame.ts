import { createContext, use, type ComponentRef, type RefObject } from "react";
import type { View } from "react-native";

import type { SkyControls } from "@/components/ui/moss/sky/living-horizon";

export type LensFrame = {
  controls: SkyControls;
  frame: RefObject<ComponentRef<typeof View> | null>;
  /** Re-reads the lens position after anything around it moves. */
  remeasure: () => void;
  register: (measure: () => void) => () => void;
};

export const LensFrameContext = createContext<LensFrame | null>(null);

export function useLensFrame() {
  const frame = use(LensFrameContext);
  if (!frame) {
    throw new Error("The lens must render inside a PracticeStage.");
  }
  return frame;
}
