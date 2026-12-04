import { createContext, use, type ReactNode } from "react";
import type { TextStyle } from "react-native";
import { useUniwind } from "uniwind";

const SKY_TEXT_SHADOW: TextStyle = {
  textShadowColor: "rgba(8, 10, 22, 0.6)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 14,
};

const SkyTextShadowContext = createContext<TextStyle | undefined>(undefined);

/**
 * Marks text that sits straight on the living horizon. In the dark theme that
 * light text can cross the sun's glow, so it gains a soft dark shadow.
 * `Typography` applies it; a plain `Text` reads it with `useSkyTextShadow()`.
 */
export function OverSky({ children }: { children: ReactNode }) {
  const { theme } = useUniwind();
  return <SkyTextShadowContext value={theme === "dark" ? SKY_TEXT_SHADOW : undefined}>{children}</SkyTextShadowContext>;
}

export function useSkyTextShadow() {
  return use(SkyTextShadowContext);
}
