import { resolveAdaptiveLayout } from "@/lib/hinge";

describe("resolveAdaptiveLayout", () => {
  test("stacks the panes on a phone with no hinge", () => {
    expect(resolveAdaptiveLayout(null, { width: 390, height: 844 })).toBe("stacked");
  });

  test("puts the panes side by side from 600 points wide when the window is not much taller than wide", () => {
    expect(resolveAdaptiveLayout(null, { width: 599, height: 700 })).toBe("stacked");
    expect(resolveAdaptiveLayout(null, { width: 600, height: 750 })).toBe("side-by-side");
  });

  test("puts the panes side by side on a landscape tablet", () => {
    expect(resolveAdaptiveLayout(null, { width: 1180, height: 820 })).toBe("side-by-side");
  });

  test("stacks the panes on a tablet held tall", () => {
    expect(resolveAdaptiveLayout(null, { width: 820, height: 1180 })).toBe("stacked");
  });

  test("stacks the panes on a closed iPhone Duo's outer screen", () => {
    expect(resolveAdaptiveLayout("closed", { width: 466, height: 678 })).toBe("stacked");
  });

  test("splits a half-open foldable into halves when its hinge runs across the window", () => {
    expect(resolveAdaptiveLayout("partiallyOpen", { width: 669, height: 951 })).toBe("tabletop");
  });

  test("keeps a narrow half-open window stacked", () => {
    expect(resolveAdaptiveLayout("partiallyOpen", { width: 420, height: 700 })).toBe("stacked");
  });

  test("keeps the panes side by side in book posture, where the hinge runs between them", () => {
    expect(resolveAdaptiveLayout("partiallyOpen", { width: 951, height: 669 })).toBe("side-by-side");
  });

  test("lays out a fully open foldable by its window shape", () => {
    expect(resolveAdaptiveLayout("fullyOpen", { width: 841, height: 701 })).toBe("side-by-side");
    expect(resolveAdaptiveLayout("fullyOpen", { width: 669, height: 951 })).toBe("stacked");
  });
});
