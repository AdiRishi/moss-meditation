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
import { View, useWindowDimensions, type LayoutChangeEvent, type ViewProps } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import type { SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LivingHorizon, type SkyControls } from "@/components/ui/moss/sky/living-horizon";
import { OverSky } from "@/components/ui/sky-text";
import { cn } from "@/lib/cn";
import { LARGE_BREAKPOINT, MEDIUM_BREAKPOINT, useAdaptiveLayout, type AdaptiveLayout } from "@/lib/hinge";

import { OpticalLens } from "./optical-lens";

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

/** A touch on the lens, in points from the lens's top-left corner. */
export type LensTouch = {
  begin: (x: number, y: number, radius: number) => void;
  move: (x: number, y: number, radius: number) => void;
  end: () => void;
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

function lensDesignSize(layout: AdaptiveLayout, width: number) {
  if (layout === "tabletop") {
    return 226;
  }
  if (layout === "side-by-side") {
    return width >= LARGE_BREAKPOINT ? 292 : 244;
  }
  return width >= MEDIUM_BREAKPOINT ? 320 : 250;
}

function LensZone({ layout, scene, onLayout }: { layout: AdaptiveLayout; scene: PracticeScene; onLayout: () => void }) {
  const { width } = useWindowDimensions();
  const [space, setSpace] = useState<{ width: number; height: number } | null>(null);
  const designSize = lensDesignSize(layout, width);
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
    onFinalize: () => touch?.end(),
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

type Edges = { top: number; right: number; bottom: number; left: number };

function edgesBy(value: (edge: keyof Edges) => number): Edges {
  return { top: value("top"), right: value("right"), bottom: value("bottom"), left: value("left") };
}

/** The stage's frame in window points, with the window size it was measured in. */
type FrameRect = { x: number; y: number; width: number; height: number; windowWidth: number; windowHeight: number };

/**
 * Holds each edge of the stage at the widest the tab bar or sidebar has made
 * it in this window size, so hiding them for a sit, and their return after
 * it, leaves the lens in place. A changed window drops the held edges.
 */
function useSteadyInsets(inPractice: boolean, frame: FrameRect | null): Edges {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [resting, setResting] = useState<{ width: number; height: number; edges: Edges } | null>(null);

  if (frame === null || frame.windowWidth !== window.width || frame.windowHeight !== window.height) {
    return insets;
  }
  const offsets: Edges = {
    top: frame.y,
    right: frame.windowWidth - frame.x - frame.width,
    bottom: frame.windowHeight - frame.y - frame.height,
    left: frame.x,
  };
  const held = resting?.width === window.width && resting.height === window.height ? resting.edges : null;

  if (!inPractice) {
    const edges = edgesBy((edge) => Math.max(offsets[edge] + insets[edge], held?.[edge] ?? 0));
    if (
      !held ||
      edges.top !== held.top ||
      edges.right !== held.right ||
      edges.bottom !== held.bottom ||
      edges.left !== held.left
    ) {
      setResting({ width: window.width, height: window.height, edges });
    }
  }

  return held ? edgesBy((edge) => Math.max(insets[edge], held[edge] - offsets[edge])) : insets;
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
  const steadyInsets = useSteadyInsets(inPractice, frameRect);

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
  useEffect(remeasure, [
    steadyInsets.top,
    steadyInsets.right,
    steadyInsets.bottom,
    steadyInsets.left,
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

  const onFrameLayout = () => {
    const { width: windowWidth, height: windowHeight } = window;
    frame.current?.measureInWindow((x, y, width, height) => {
      setFrameRect({ x, y, width, height, windowWidth, windowHeight });
    });
    remeasure();
  };

  return (
    <View ref={frame} className="flex-1 bg-background" onLayout={onFrameLayout} onTouchStart={scene.onTouchStart}>
      <LivingHorizon controls={controls} keepLightRight={layout !== "stacked"} />
      <LensFrameContext value={context}>
        <View
          className="flex-1"
          style={{
            paddingTop: steadyInsets.top,
            paddingBottom: steadyInsets.bottom,
            paddingLeft: steadyInsets.left,
            paddingRight: steadyInsets.right,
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
              <View onLayout={remeasure} className="flex-1 pt-3 pr-6 pb-[30px] lg:px-14 lg:pt-5 lg:pb-11">
                {zone}
                <View className="min-h-[150px] justify-end" onLayout={remeasure}>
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
