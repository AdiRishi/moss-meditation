import { dialMinutes } from "@/components/screens/practice/lens-dial";

const RADIUS = 100;

function pointAt(minutes: number) {
  const angle = (minutes / 60) * Math.PI * 2;
  return { x: RADIUS + Math.sin(angle) * 90, y: RADIUS - Math.cos(angle) * 90 };
}

describe("lens dial", () => {
  it("reads the rim like a clock face of sixty minutes", () => {
    const quarter = pointAt(15);
    const half = pointAt(30);

    expect(dialMinutes(quarter.x, quarter.y, RADIUS, 10)).toBe(15);
    expect(dialMinutes(half.x, half.y, RADIUS, 20)).toBe(30);
  });

  it("stops at sixty instead of wrapping when dragged past the top", () => {
    const justPastTop = pointAt(3);

    expect(dialMinutes(justPastTop.x, justPastTop.y, RADIUS, 58)).toBe(60);
  });

  it("stops at one minute when dragged back past the top", () => {
    const justBeforeTop = pointAt(57);

    expect(dialMinutes(justBeforeTop.x, justBeforeTop.y, RADIUS, 2)).toBe(1);
  });

  it("never reads twelve o'clock as zero minutes", () => {
    const top = pointAt(0);

    expect(dialMinutes(top.x, top.y, RADIUS, 5)).toBe(1);
    expect(dialMinutes(top.x, top.y, RADIUS, 45)).toBe(60);
  });
});
