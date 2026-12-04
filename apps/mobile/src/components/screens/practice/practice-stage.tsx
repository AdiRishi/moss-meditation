import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Dimensions, View, useWindowDimensions, type LayoutChangeEvent, type ViewProps } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import type { SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LivingHorizon, type SkyControls } from "@/components/ui/moss/sky/living-horizon";
import { OverSky } from "@/components/ui/sky-text";
import { cn } from "@/lib/cn";
import {
  LARGE_BREAKPOINT,
  MEDIUM_BREAKPOINT,
  useAdaptiveLayout,
  type AdaptiveLayout,
  type WindowSize,
} from "@/lib/hinge";

import { LensFrameContext } from "./lens-frame";
import { OpticalLens } from "./optical-lens";
import { frameRectIn, steadyInsets, type Edges, type FrameRect, type RestingEdges } from "./steady-insets";

/** A touch on the lens, in points from the lens's top-left corner. */
export type LensTouch = {
  begin: (x: number, y: number, radius: number) => void;
  move: (x: number, y: number, radius: number) => void;
  /** The finger lifted. */
  end: () => void;
  /** The system took the touch away, as for an incoming call or a system gesture. */
  cancel: () => void;
};

/** What one phase of practice (Today, a sit, or the arrival after it) shows on the stage. */
export type PracticeScene = {
  /** The statement above the lens: Today's headline, or the arrival after a sit. */
  heading: ReactNode;
  /** Where the heading sits in its column on wide layouts. */
  headingPlacement?: "top" | "center";
  /** Wide layouts only: quiet context under the heading, such as the week. */
  aside?: ReactNode;
  lens: {
    /** How much of the ring is drawn, from 0 to 1. */
    progress: SharedValue<number>;
    /** The dial's ticks and knob, shown while a sit's length can still change. */
    dial?: boolean;
    content: ReactNode;
    touch?: LensTouch;
    viewProps?: Omit<ViewProps, "children" | "style">;
  };
  caption?: ReactNode;
  /** The controls under the lens, or the flat half's deck in tabletop posture. */
  footer: ReactNode;
  /** A sheet the phase opens over the stage. */
  sheet?: ReactNode;
  onTouchStart?: () => void;
};

const CAPTION_SPACE = 26;
/**
 * Side by side, a window shorter than this, such as a phone turned to
 * landscape, packs the lens column tightly and sizes the lens by its height.
 * An open iPhone Duo or a landscape iPad stays taller.
 */
const SHORT_WINDOW_HEIGHT = 520;
const SHORT_WINDOW_LENS_SHARE = 0.36;

export function isShortWindow({ height }: WindowSize) {
  return height < SHORT_WINDOW_HEIGHT;
}

function lensDesignSize(layout: AdaptiveLayout, { width, height }: WindowSize) {
  if (layout === "tabletop") {
    return 226;
  }
  if (layout === "side-by-side") {
    const size = width >= LARGE_BREAKPOINT ? 292 : 244;
    return isShortWindow({ width, height })
      ? Math.min(size, Math.max(120, Math.round(height * SHORT_WINDOW_LENS_SHARE)))
      : size;
  }
  return width >= MEDIUM_BREAKPOINT ? 320 : 250;
}

function LensZone({ layout, scene, onLayout }: { layout: AdaptiveLayout; scene: PracticeScene; onLayout: () => void }) {
  const window = useWindowDimensions();
  const [space, setSpace] = useState<{ width: number; height: number } | null>(null);
  const designSize = lensDesignSize(layout, window);
  const captionSpace = layout === "tabletop" ? 0 : CAPTION_SPACE;
  const size = space ? Math.max(120, Math.min(designSize, space.width, space.height - captionSpace)) : designSize;
  const { touch } = scene.lens;

  const gesture = usePanGesture({
    minDistance: 0,
    runOnJS: true,
    enabled: touch !== undefined,
    testID: "practice.lens",
    onBegin: (event) => touch?.begin(event.x, event.y, size / 2),
    onUpdate: (event) => touch?.move(event.x, event.y, size / 2),
    // A stationary hold can finalize as failed because the pan never
    // activated, so the touch stream, not the gesture's end state, tells a
    // lifted finger from a cancelled one.
    onTouchesUp: (event) => {
      if (event.numberOfTouches === 0) {
        touch?.end();
      }
    },
    onTouchesCancel: () => touch?.cancel(),
  });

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
      <GestureDetector gesture={gesture}>
        <OpticalLens size={size} progress={scene.lens.progress} dial={scene.lens.dial} {...scene.lens.viewProps}>
          {scene.lens.content}
        </OpticalLens>
      </GestureDetector>
      {layout === "tabletop" ? null : (
        <View className="min-h-5">
          <OverSky>{scene.caption}</OverSky>
        </View>
      )}
    </View>
  );
}

/** How long the stage holds its resting edges after a sit when the bars come back at a different size. */
const RETURN_SETTLE_MS = 600;

function useSteadyInsets(inPractice: boolean, frame: FrameRect | null): Edges {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [resting, setResting] = useState<RestingEdges | null>(null);
  const steady = steadyInsets(resting, { inPractice, frame, insets, window });
  if (steady.resting !== resting) {
    setResting(steady.resting);
  }

  const returning = !inPractice && steady.resting?.holding === true;
  useEffect(() => {
    if (!returning) {
      return;
    }
    const timer = setTimeout(
      () => setResting((current) => current && { ...current, holding: false }),
      RETURN_SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [returning]);

  return steady.insets;
}

type PracticeStageProps = {
  controls: SkyControls;
  /** A sit or its arrival is on the stage, and the tab bar is hidden. */
  inPractice: boolean;
  scene: PracticeScene;
};

/**
 * Today, a sit, and the arrival after it share this one stage, so the lens
 * never leaves its place while the words around it change. The living horizon
 * fills the stage and refracts through the lens wherever the lens lands.
 */
export function PracticeStage({ controls, inPractice, scene }: PracticeStageProps) {
  const layout = useAdaptiveLayout();
  const window = useWindowDimensions();
  const frame = useRef<ComponentRef<typeof View>>(null);
  const measures = useRef(new Set<() => void>());
  const pendingFrame = useRef<number | null>(null);
  const [frameRect, setFrameRect] = useState<FrameRect | null>(null);
  const insets = useSteadyInsets(inPractice, frameRect);
  const short = isShortWindow(window);

  // A layout event can arrive before the native views have moved, as when a
  // foldable opens, so the stage and lens read their positions on the next
  // frame, against the window size of that moment.
  const remeasure = useCallback(() => {
    if (pendingFrame.current !== null) {
      return;
    }
    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = null;
      frame.current?.measureInWindow((x, y, width, height) => {
        const rect = frameRectIn(Dimensions.get("window"), { x, y, width, height });
        if (rect) {
          setFrameRect(rect);
        }
      });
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
  useEffect(remeasure, [
    insets.top,
    insets.right,
    insets.bottom,
    insets.left,
    window.width,
    window.height,
    layout,
    remeasure,
  ]);
  const register = useCallback((measure: () => void) => {
    measures.current.add(measure);
    return () => {
      measures.current.delete(measure);
    };
  }, []);
  const context = useMemo(() => ({ controls, frame, remeasure, register }), [controls, register, remeasure]);
  const zone = <LensZone layout={layout} scene={scene} onLayout={remeasure} />;
  const heading = (
    <View onLayout={remeasure}>
      <OverSky>{scene.heading}</OverSky>
    </View>
  );

  return (
    <View ref={frame} className="flex-1 bg-background" onLayout={remeasure} onTouchStart={scene.onTouchStart}>
      <LivingHorizon controls={controls} keepLightRight={layout !== "stacked"} />
      <LensFrameContext value={context}>
        <View
          className="flex-1"
          style={{
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          }}
        >
          {layout === "stacked" ? (
            <View className="w-full max-w-[560px] flex-1 self-center px-6 pt-2.5 pb-4">
              <View className="min-h-[214px]">{heading}</View>
              {zone}
              <View className="min-h-[150px] justify-end" onLayout={remeasure}>
                {scene.footer}
              </View>
            </View>
          ) : layout === "tabletop" ? (
            <View className="flex-1">
              <View className="flex-1 flex-row items-center gap-[18px] px-[26px]">
                <View className="flex-1">{heading}</View>
                {zone}
                <View className="flex-1" />
              </View>
              <View className="h-6" />
              <View className="flex-1 justify-center border-t border-edge bg-deck px-14 pt-[26px] pb-5">
                {scene.footer}
              </View>
            </View>
          ) : (
            <View className="flex-1 flex-row lg:pl-4">
              <View
                onLayout={remeasure}
                className={cn(
                  "flex-1 gap-5 pt-[22px] pr-3 pb-7 pl-6 lg:pt-11 lg:pr-7 lg:pb-10 lg:pl-9",
                  scene.headingPlacement === "center" ? "justify-center" : "justify-between",
                )}
              >
                {heading}
                {scene.aside}
              </View>
              <View className="w-6" />
              <View
                onLayout={remeasure}
                className={cn("flex-1 pr-6 lg:px-14", short ? "py-2" : "pt-3 pb-[30px] lg:pt-5 lg:pb-11")}
              >
                {zone}
                <View className={cn("justify-end", !short && "min-h-[150px]")} onLayout={remeasure}>
                  {scene.footer}
                </View>
              </View>
            </View>
          )}
        </View>
      </LensFrameContext>
    </View>
  );
}
