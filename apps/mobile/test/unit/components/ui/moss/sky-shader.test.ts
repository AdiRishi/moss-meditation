import { SKY_EFFECT } from "@/components/ui/moss/sky/sky-shader";

describe("living horizon shader", () => {
  it("compiles in Skia's runtime", () => {
    expect(SKY_EFFECT.getUniformCount()).toBeGreaterThan(0);
  });
});
