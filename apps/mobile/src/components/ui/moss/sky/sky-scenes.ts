export type Vec3 = readonly [number, number, number];

/** The sky and water at one hour: colours, the sun or moon, mist, and stars. */
export type SkyScene = {
  skyTop: Vec3;
  skyHorizon: Vec3;
  glow: Vec3;
  glowStrength: number;
  disc: number;
  /** Horizontal offset of the light from centre, in widths: negative is east (left). */
  lightX: number;
  /** Height of the light above the horizon, in heights. */
  lightY: number;
  water: Vec3;
  mist: Vec3;
  mistAmount: number;
  stars: number;
};

/** The room a sit happens in: the deep field around the breathing light, and the page behind veiled screens. */
export type SkyRoom = {
  sanctuaryTop: Vec3;
  sanctuaryBottom: Vec3;
  base: Vec3;
};

type Keyframe = { hour: number; scene: SkyScene };
type Keyframes = readonly [Keyframe, ...Keyframe[]];

function hex(value: string): Vec3 {
  const channel = (offset: number) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
  return [channel(1), channel(3), channel(5)];
}

function keyframe(
  hour: number,
  [skyTop, skyHorizon, glow, water, mist]: readonly [string, string, string, string, string],
  [glowStrength, disc, lightX, lightY, mistAmount, stars]: readonly [number, number, number, number, number, number],
): Keyframe {
  return {
    hour,
    scene: {
      skyTop: hex(skyTop),
      skyHorizon: hex(skyHorizon),
      glow: hex(glow),
      glowStrength,
      disc,
      lightX,
      lightY,
      water: hex(water),
      mist: hex(mist),
      mistAmount,
      stars,
    },
  };
}

// Light stays luminous through the night and dark stays deep through the day,
// so text colour depends on the theme alone. Colours: sky top, sky at the
// horizon, glow, water, mist. Numbers: glow strength, disc, light x, light y,
// mist amount, stars.
const LIGHT_KEYFRAMES: Keyframes = [
  keyframe(0, ["#d9dce8", "#e6e3ec", "#ffffff", "#c9cede", "#f0eff5"], [0.42, 0.55, 0.1, 0.24, 0.3, 0]),
  keyframe(5.2, ["#d8dcea", "#efd9d2", "#ffd9b8", "#cfd1e0", "#f3e9e6"], [0.55, 0.2, -0.3, 0.012, 0.5, 0]),
  keyframe(7, ["#dbe3ee", "#f8dcbd", "#ffe0ac", "#d6d9e2", "#f7ecdc"], [0.8, 0.6, -0.27, 0.05, 0.48, 0]),
  keyframe(10, ["#d9e6f0", "#eef1ee", "#fffdf2", "#cfdde6", "#f4f6f6"], [0.6, 0.25, -0.15, 0.17, 0.34, 0]),
  keyframe(13.5, ["#d6e5f1", "#ecf2f4", "#ffffff", "#cbdde8", "#f5f8f9"], [0.5, 0.15, 0, 0.3, 0.24, 0]),
  keyframe(16.5, ["#dbe3ee", "#f5e8d4", "#ffedc8", "#d2dae3", "#f6efe2"], [0.62, 0.3, 0.17, 0.15, 0.32, 0]),
  keyframe(19.2, ["#d6d5ea", "#f7cbb0", "#ffc493", "#d2cade", "#f6dccf"], [0.88, 0.75, 0.3, 0.04, 0.46, 0]),
  keyframe(20.6, ["#cdd1e6", "#e4cfdb", "#f2cfc6", "#c5c9df", "#e9e0ea"], [0.5, 0.2, 0.34, 0.008, 0.4, 0]),
  keyframe(22.5, ["#d6d9e7", "#e3e1ec", "#ffffff", "#c8cdde", "#eeeef5"], [0.4, 0.5, 0.16, 0.16, 0.32, 0]),
];

const DARK_KEYFRAMES: Keyframes = [
  keyframe(0, ["#05070e", "#121a2e", "#cfd8f2", "#060911", "#1c2540"], [0.42, 0.85, 0.1, 0.24, 0.42, 1]),
  keyframe(5.2, ["#080b16", "#3b2a3c", "#f2a878", "#0a0c17", "#3a2f44"], [0.55, 0.25, -0.3, 0.012, 0.55, 0.4]),
  keyframe(7, ["#0d1322", "#553c3c", "#f5ae78", "#0e111c", "#54404a"], [0.64, 0.65, -0.27, 0.05, 0.5, 0.1]),
  keyframe(10, ["#0d1624", "#27384d", "#dbe6f2", "#0b131e", "#2b3b50"], [0.42, 0.25, -0.15, 0.17, 0.38, 0.03]),
  keyframe(13.5, ["#0d1826", "#253a50", "#e4eef7", "#0b141f", "#2a3e54"], [0.38, 0.15, 0, 0.3, 0.3, 0.02]),
  keyframe(16.5, ["#0d1422", "#3d3a4c", "#f5cfa6", "#0c111d", "#40404f"], [0.5, 0.3, 0.17, 0.15, 0.36, 0.05]),
  keyframe(19.2, ["#0a0d1c", "#52323f", "#f5a06c", "#0b0c19", "#55394a"], [0.7, 0.8, 0.3, 0.04, 0.5, 0.3]),
  keyframe(20.6, ["#080b18", "#2c2a4c", "#d7b4c2", "#090b17", "#2e2c4c"], [0.48, 0.2, 0.34, 0.008, 0.44, 0.7]),
  keyframe(22.5, ["#06080f", "#141c31", "#cfd8f2", "#070a12", "#1d2640"], [0.4, 0.8, 0.16, 0.16, 0.42, 1]),
];

export const LIGHT_ROOM: SkyRoom = {
  sanctuaryTop: hex("#d3d4e2"),
  sanctuaryBottom: hex("#e7dbd7"),
  base: hex("#f1f0f2"),
};

export const DARK_ROOM: SkyRoom = {
  sanctuaryTop: hex("#05070e"),
  sanctuaryBottom: hex("#111421"),
  base: hex("#0c0f17"),
};

function mixNumber(from: number, to: number, amount: number) {
  "worklet";
  return from + (to - from) * amount;
}

export function mixVec3(from: Vec3, to: Vec3, amount: number): Vec3 {
  "worklet";
  return [mixNumber(from[0], to[0], amount), mixNumber(from[1], to[1], amount), mixNumber(from[2], to[2], amount)];
}

export function mixScenes(from: SkyScene, to: SkyScene, amount: number): SkyScene {
  "worklet";
  return {
    skyTop: mixVec3(from.skyTop, to.skyTop, amount),
    skyHorizon: mixVec3(from.skyHorizon, to.skyHorizon, amount),
    glow: mixVec3(from.glow, to.glow, amount),
    glowStrength: mixNumber(from.glowStrength, to.glowStrength, amount),
    disc: mixNumber(from.disc, to.disc, amount),
    lightX: mixNumber(from.lightX, to.lightX, amount),
    lightY: mixNumber(from.lightY, to.lightY, amount),
    water: mixVec3(from.water, to.water, amount),
    mist: mixVec3(from.mist, to.mist, amount),
    mistAmount: mixNumber(from.mistAmount, to.mistAmount, amount),
    stars: mixNumber(from.stars, to.stars, amount),
  };
}

function sceneAtHour(keyframes: Keyframes, hour: number): SkyScene {
  const wrapped = ((hour % 24) + 24) % 24;
  const [first] = keyframes;
  for (const [index, current] of keyframes.entries()) {
    const following = keyframes[index + 1];
    const next = following ?? first;
    const nextHour = following ? following.hour : first.hour + 24;
    if (wrapped >= current.hour && wrapped < nextHour) {
      const progress = (wrapped - current.hour) / (nextHour - current.hour);
      return mixScenes(current.scene, next.scene, progress * progress * (3 - 2 * progress));
    }
  }
  return first.scene;
}

/** The light and dark scenes at an hour; the shader blends them by the theme. */
export function scenesAtHour(hour: number) {
  return { light: sceneAtHour(LIGHT_KEYFRAMES, hour), dark: sceneAtHour(DARK_KEYFRAMES, hour) };
}
