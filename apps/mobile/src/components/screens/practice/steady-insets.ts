export type Edges = { top: number; right: number; bottom: number; left: number };

type WindowSize = { width: number; height: number };

/** The stage's frame in window points, with the window size it was measured in. */
export type FrameRect = {
  x: number;
  y: number;
  width: number;
  height: number;
  windowWidth: number;
  windowHeight: number;
};

/**
 * The stage's edges at rest, kept for one window size. While `holding`, a sit
 * or the return from it has hidden the tab bar or sidebar, and the stage keeps
 * its content at these edges.
 */
export type RestingEdges = { width: number; height: number; edges: Edges; holding: boolean };

type StageMeasure = { inPractice: boolean; frame: FrameRect | null; insets: Edges; window: WindowSize };

function edgesBy(value: (edge: keyof Edges) => number): Edges {
  return { top: value("top"), right: value("right"), bottom: value("bottom"), left: value("left") };
}

function sameEdges(a: Edges, b: Edges) {
  return (["top", "right", "bottom", "left"] as const).every((edge) => Math.abs(a[edge] - b[edge]) < 1);
}

/**
 * Reads a `measureInWindow` result, or returns null when the view is not
 * attached or the window has not finished resizing around it.
 */
export function frameRectIn(
  window: WindowSize,
  { x, y, width, height }: { x: number; y: number; width: number; height: number },
): FrameRect | null {
  if (width <= 0 || height <= 0 || x < -1 || y < -1 || x + width > window.width + 1 || y + height > window.height + 1) {
    return null;
  }
  return { x, y, width, height, windowWidth: window.width, windowHeight: window.height };
}

/**
 * Pads the stage by its safe-area insets at rest. Entering practice freezes
 * the resting edges, so hiding the tab bar or sidebar for a sit, and their
 * return after it, leaves the lens in place. The hold ends once the bars have
 * restored those edges or the window changes size.
 *
 * Returns the same `resting` object when nothing changed.
 */
export function steadyInsets(
  resting: RestingEdges | null,
  { inPractice, frame, insets, window }: StageMeasure,
): { resting: RestingEdges | null; insets: Edges } {
  if (frame === null || frame.windowWidth !== window.width || frame.windowHeight !== window.height) {
    return { resting, insets };
  }
  const offsets: Edges = {
    top: Math.max(0, frame.y),
    right: Math.max(0, frame.windowWidth - frame.x - frame.width),
    bottom: Math.max(0, frame.windowHeight - frame.y - frame.height),
    left: Math.max(0, frame.x),
  };
  const live = edgesBy((edge) => offsets[edge] + insets[edge]);
  const kept = resting?.width === window.width && resting.height === window.height ? resting : null;

  const restored = kept !== null && sameEdges(kept.edges, live);

  let next = kept;
  if (inPractice) {
    if (kept && !kept.holding) {
      next = { ...kept, holding: true };
    }
  } else if (kept?.holding ? restored : !restored) {
    next = { width: window.width, height: window.height, edges: live, holding: false };
  }

  const held = next?.holding ? next.edges : null;
  return {
    resting: next,
    insets: held ? edgesBy((edge) => Math.max(insets[edge], held[edge] - offsets[edge])) : insets,
  };
}
