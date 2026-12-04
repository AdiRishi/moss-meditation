import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import { View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LivingHorizon, type SkyControls } from "@/components/ui/moss/sky/living-horizon";
import { useAdaptiveLayout, type AdaptiveLayout } from "@/lib/hinge";

type LensFrame = {
  controls: SkyControls;
  frame: RefObject<ComponentRef<typeof View> | null>;
  /** Re-reads the lens position after anything around it moves. */
  remeasure: () => void;
  register: (measure: () => void) => () => void;
};

const LensFrameContext = createContext<LensFrame | null>(null);

export function useLensFrame() {
  const frame = use(LensFrameContext);
  if (!frame) {
    throw new Error("The lens must render inside a PracticeStage.");
  }
  return frame;
}

const WIDE_LAYOUT_MIN_WIDTH = 840;
const CAPTION_SPACE = 26;

function lensDesignSize(layout: AdaptiveLayout, width: number) {
  if (layout === "tabletop") {
    return 226;
  }
  if (layout === "side-by-side") {
    return width >= WIDE_LAYOUT_MIN_WIDTH ? 292 : 244;
  }
  return 250;
}

function LensZone({
  layout,
  lens,
  caption,
  onLayout,
}: {
  layout: AdaptiveLayout;
  lens: (size: number) => ReactNode;
  caption?: ReactNode;
  onLayout: () => void;
}) {
  const { width } = useWindowDimensions();
  const [space, setSpace] = useState<{ width: number; height: number } | null>(null);
  const designSize = lensDesignSize(layout, width);
  const size = space
    ? Math.max(120, Math.min(designSize, space.width, space.height - (caption ? CAPTION_SPACE : 0)))
    : designSize;

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width: zoneWidth, height } = event.nativeEvent.layout;
    setSpace({ width: zoneWidth, height });
    onLayout();
  };

  return (
    <View
      onLayout={handleLayout}
      className={
        layout === "tabletop"
          ? "items-center justify-center self-stretch"
          : "min-h-0 flex-1 items-center justify-center gap-1.5"
      }
      style={layout === "tabletop" ? { width: designSize } : undefined}
    >
      {lens(size)}
      {caption && layout !== "tabletop" ? <View className="min-h-5">{caption}</View> : null}
    </View>
  );
}

type PracticeStageProps = {
  controls: SkyControls;
  /** The statement above the lens: Today's headline, or the arrival after a sit. */
  heading: ReactNode;
  /** Wide layouts only: quiet context under the heading, such as the week. */
  aside?: ReactNode;
  lens: (size: number) => ReactNode;
  caption?: ReactNode;
  /** The controls under the lens, or the flat half's deck in tabletop posture. */
  footer: ReactNode;
};

/**
 * Today, a sit, and the arrival after it share this stage, so the lens stays
 * in one place while the screen around it changes. The living horizon fills
 * the stage and refracts through the lens wherever the lens lands.
 */
export function PracticeStage({ controls, heading, aside, lens, caption, footer }: PracticeStageProps) {
  const layout = useAdaptiveLayout();
  const frame = useRef<ComponentRef<typeof View>>(null);
  const measures = useRef(new Set<() => void>());

  const pendingFrame = useRef<number | null>(null);

  // A layout event can arrive before the native views have moved, as when a
  // foldable opens, so the lens reads its position on the next frame.
  const remeasure = useCallback(() => {
    if (pendingFrame.current !== null) {
      return;
    }
    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = null;
      for (const measure of measures.current) {
        measure();
      }
    });
  }, []);
  useEffect(
    () => () => {
      if (pendingFrame.current !== null) {
        cancelAnimationFrame(pendingFrame.current);
      }
    },
    [],
  );
  const register = useCallback((measure: () => void) => {
    measures.current.add(measure);
    return () => {
      measures.current.delete(measure);
    };
  }, []);
  const context = useMemo(() => ({ controls, frame, remeasure, register }), [controls, register, remeasure]);
  const zone = <LensZone layout={layout} lens={lens} caption={caption} onLayout={remeasure} />;

  return (
    <View className="flex-1 bg-background">
      <LivingHorizon controls={controls} keepLightRight={layout !== "stacked"} />
      <LensFrameContext value={context}>
        <SafeAreaView ref={frame} style={{ flex: 1 }} onLayout={remeasure}>
          {layout === "stacked" ? (
            <View className="flex-1 px-6 pt-2.5 pb-4">
              <View className="min-h-[214px]" onLayout={remeasure}>
                {heading}
              </View>
              {zone}
              <View className="min-h-[150px] justify-end" onLayout={remeasure}>
                {footer}
              </View>
            </View>
          ) : layout === "tabletop" ? (
            <View className="flex-1">
              <View className="flex-1 flex-row items-center gap-[18px] px-[26px]">
                <View className="flex-1" onLayout={remeasure}>
                  {heading}
                </View>
                {zone}
                <View className="flex-1" />
              </View>
              <View className="h-6" />
              <View className="flex-1 justify-center border-t border-edge bg-deck px-14 pt-[26px] pb-5">{footer}</View>
            </View>
          ) : (
            <View className="flex-1 flex-row lg:pl-4">
              <View className="flex-1 justify-between gap-5 pt-[22px] pr-3 pb-7 pl-6 lg:pt-11 lg:pr-7 lg:pb-10 lg:pl-9">
                <View onLayout={remeasure}>{heading}</View>
                {aside}
              </View>
              <View className="w-6" />
              <View className="flex-1 pt-3 pr-6 pb-[30px] lg:px-14 lg:pt-5 lg:pb-11">
                {zone}
                <View className="min-h-[150px] justify-end">{footer}</View>
              </View>
            </View>
          )}
        </SafeAreaView>
      </LensFrameContext>
    </View>
  );
}
