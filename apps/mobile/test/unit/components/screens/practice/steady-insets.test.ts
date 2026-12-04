import {
  frameRectIn,
  steadyInsets,
  type Edges,
  type FrameRect,
  type RestingEdges,
} from "@/components/screens/practice/steady-insets";

const LANDSCAPE = { width: 1180, height: 820 };
const PORTRAIT = { width: 820, height: 1180 };
const INSETS: Edges = { top: 24, right: 0, bottom: 20, left: 0 };

function frame(window: { width: number; height: number }, rect: Omit<FrameRect, "windowWidth" | "windowHeight">) {
  return { ...rect, windowWidth: window.width, windowHeight: window.height };
}

const UNDER_TOP_BAR = frame(LANDSCAPE, { x: 0, y: 74, width: 1180, height: 746 });
const BESIDE_SIDEBAR = frame(LANDSCAPE, { x: 320, y: 0, width: 860, height: 820 });
const FULL_WINDOW = frame(LANDSCAPE, { x: 0, y: 0, width: 1180, height: 820 });

/** Renders the stage frame by frame, carrying the resting edges between renders. */
function stage() {
  let resting: RestingEdges | null = null;
  return (inPractice: boolean, measured: FrameRect | null, window = LANDSCAPE) => {
    const next = steadyInsets(resting, { inPractice, frame: measured, insets: INSETS, window });
    resting = next.resting;
    return next.insets;
  };
}

describe("steady insets", () => {
  it("lets Today's left edge shrink back when the iPad sidebar collapses at rest", () => {
    const render = stage();

    render(false, UNDER_TOP_BAR);
    expect(render(false, BESIDE_SIDEBAR)).toEqual(INSETS);
    expect(render(false, UNDER_TOP_BAR)).toEqual(INSETS);
  });

  it("keeps the lens under the resting top bar while a sit hides it", () => {
    const render = stage();

    render(false, UNDER_TOP_BAR);
    render(true, UNDER_TOP_BAR);

    expect(render(true, FULL_WINDOW)).toEqual({ top: 98, right: 0, bottom: 20, left: 0 });
  });

  it("holds the resting edges after a sit until the top bar returns, then follows the bars again", () => {
    const render = stage();
    render(false, UNDER_TOP_BAR);
    render(true, UNDER_TOP_BAR);
    render(true, FULL_WINDOW);

    expect(render(false, FULL_WINDOW)).toEqual({ top: 98, right: 0, bottom: 20, left: 0 });
    expect(render(false, UNDER_TOP_BAR)).toEqual(INSETS);
    expect(render(false, BESIDE_SIDEBAR)).toEqual(INSETS);
  });

  it("drops the held edges when the window turns during the return from a sit", () => {
    const render = stage();
    render(false, UNDER_TOP_BAR);
    render(true, UNDER_TOP_BAR);
    render(true, FULL_WINDOW);
    render(false, FULL_WINDOW);

    expect(render(false, frame(PORTRAIT, { x: 0, y: 0, width: 820, height: 1180 }), PORTRAIT)).toEqual(INSETS);
  });

  it("ignores a frame measured in an earlier window size and keeps the held edges for the next", () => {
    const render = stage();
    render(false, UNDER_TOP_BAR);
    render(true, UNDER_TOP_BAR);

    expect(render(true, frame(PORTRAIT, { x: 0, y: 0, width: 820, height: 1180 }))).toEqual(INSETS);
    expect(render(true, FULL_WINDOW)).toEqual({ top: 98, right: 0, bottom: 20, left: 0 });
  });
});

describe("frameRectIn", () => {
  it("stamps a measured frame with the window it fits in", () => {
    expect(frameRectIn(LANDSCAPE, { x: 320, y: 0, width: 860, height: 820 })).toEqual(BESIDE_SIDEBAR);
  });

  it("ignores the empty rect of a detached or hidden view", () => {
    expect(frameRectIn(LANDSCAPE, { x: 0, y: 0, width: 0, height: 0 })).toBeNull();
  });

  it("ignores a frame that still has the window's old shape mid-rotation or mid-fold", () => {
    expect(frameRectIn(LANDSCAPE, { x: 0, y: 0, width: 820, height: 1180 })).toBeNull();
    expect(frameRectIn(LANDSCAPE, { x: -40, y: 74, width: 1180, height: 746 })).toBeNull();
  });
});
