import { Skia } from "@shopify/react-native-skia";

/**
 * One shader draws the sky and water at the current hour, a glass lens that
 * holds the stillness inside it, and the sanctuary the lens opens into.
 * Opening the lens is the only transition between Today and a sit.
 */
const SKY_SKSL = `
uniform float2 uRes;
uniform float uTime;
uniform float uHorizon;
uniform float uGlowStr;
uniform float uDisc;
uniform float uStars;
uniform float uMistAmt;
uniform float3 uSkyTop;
uniform float3 uSkyHor;
uniform float3 uGlow;
uniform float3 uWater;
uniform float3 uMist;
uniform float3 uSanctA;
uniform float3 uSanctB;
uniform float3 uBase;
uniform float2 uLight;
uniform float3 uLens;
uniform float uOpen;
uniform float uHold;
uniform float uBreath;
uniform float uEnd;
uniform float uVeil;
uniform float uPulse;
uniform float uOrb;
uniform float uDark;
uniform float uRing;

float hash(float2 p) {
  float3 p3 = fract(float3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), f.x),
             mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), f.x), f.y);
}

float fbm(float2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + 11.7;
    a *= 0.5;
  }
  return v;
}

// Sky above the horizon: gradient, the sun or moon, slow high cloud, stars.
float3 sky(float2 uv, float asp) {
  float g = clamp(uv.y / max(uHorizon, 0.001), 0.0, 1.0);
  float3 col = mix(uSkyTop, uSkyHor, pow(g, 1.7));
  float2 lp = float2(0.5 + uLight.x, uHorizon - uLight.y);
  float2 dv = (uv - lp) * float2(asp, 1.0);
  float d = length(dv * float2(1.0, 1.3));
  // Night keeps the light close to its source, so the rest of the sky stays dark.
  float glow = exp(-d * d * mix(9.0, 13.0, uDark)) + mix(0.5, 0.24, uDark) * exp(-d * mix(3.2, 4.4, uDark));
  glow += mix(0.16, 0.1, uDark) * exp(-abs(uv.y - uHorizon) * 9.0);
  col = mix(col, uGlow, clamp(glow * uGlowStr, 0.0, 1.0));
  float disc = 1.0 - smoothstep(0.021, 0.026, length(dv));
  col = mix(col, mix(uGlow, float3(1.0), mix(0.7, 0.45, uDark)), disc * uDisc);

  float2 q = float2(uv.x * asp * 1.15 - uTime * 0.010, uv.y * 6.5 + uTime * 0.003);
  float c = fbm(q + fbm(q * 0.5 + 3.0) * 0.7);
  float band = smoothstep(0.44, 0.8, c) * (0.25 + 0.75 * g);
  float3 lit = mix(uMist, uGlow, clamp(exp(-d * 2.2) * uGlowStr, 0.0, 1.0) * 0.8);
  col = mix(col, lit, band * uMistAmt);

  if (uStars > 0.01) {
    float2 sg = float2(uv.x * asp, uv.y) * 86.0;
    float2 cell = floor(sg);
    float h = hash(cell);
    float2 jitter = float2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5;
    float shape = 1.0 - smoothstep(0.04, 0.17, length(fract(sg) - 0.5 - jitter * 0.6));
    float tw = 0.6 + 0.4 * sin(uTime * 0.7 + h * 240.0);
    col += step(0.982, h) * shape * tw * uStars * (1.0 - g * g) * (1.0 - clamp(glow * 1.4, 0.0, 1.0)) * 0.7;
  }
  return col;
}

float3 scene(float2 uv) {
  float asp = uRes.x / uRes.y;
  if (uv.y <= uHorizon) {
    float3 col = sky(uv, asp);
    // A far shore, low and still, so the water has an edge.
    float edge = smoothstep(0.0, 0.5, abs(uv.x - 0.5 - uLight.x * 0.3));
    float shore = uHorizon - (0.004 + 0.02 * fbm(float2(uv.x * asp * 2.6 + 7.3, 2.0)) * (0.35 + 0.65 * edge));
    float m = smoothstep(shore - 0.0025, shore + 0.0025, uv.y);
    float3 land = mix(uWater * 0.74, mix(uWater, uMist, 0.5), uDark);
    return mix(col, land, m * mix(0.62, 0.5, uDark));
  }
  float wy = (uv.y - uHorizon) / max(1.0 - uHorizon, 0.001);
  float persp = 1.0 / (wy + 0.07);
  float w1 = vnoise(float2(uv.x * asp * 5.0 + uTime * 0.04, persp * 1.5 - uTime * 0.2));
  float w2 = vnoise(float2(uv.x * asp * 13.0 - uTime * 0.03, persp * 3.8 - uTime * 0.33));
  float wob = (w1 - 0.5) * 0.034 + (w2 - 0.5) * 0.012;

  // Rings spread from under the lens while it is held.
  float2 lc = uLens.xy / uRes;
  float rd = length(float2((uv.x - lc.x) * asp, (uv.y - lc.y) * 2.8));
  wob += sin(rd * 70.0 - uTime * 2.4) * 0.007 * uHold * exp(-rd * 3.5);

  float2 ruv = float2(uv.x + wob * (0.4 + wy), uHorizon - (uv.y - uHorizon) * 0.86 + wob * 0.4);
  ruv.y = clamp(ruv.y, 0.0, uHorizon);
  float3 col = mix(sky(ruv, asp), uWater, 0.2 + 0.56 * smoothstep(0.0, 0.9, wy));

  float sx = (uv.x - 0.5 - uLight.x) * asp;
  float width = 0.018 + 0.1 * wy;
  float streak = exp(-sx * sx / (width * width)) * exp(-wy * 1.8);
  // At night the streak can run straight under the lens, behind Today's caption, so it fades there.
  // In lens radii: the caption's centre sits about 1.4 radii below the lens centre.
  float rx = (uv.x - lc.x) * uRes.x / max(uLens.z, 1.0);
  float ry = ((uv.y - lc.y) * uRes.y / max(uLens.z, 1.0) - 1.4) / 0.3;
  streak *= 1.0 - 0.6 * uDark * (1.0 - uOpen) * step(1.0, uLens.z) * exp(-rx * rx * 0.8 - ry * ry);
  float shim = 0.5 + 0.5 * vnoise(float2(uv.x * asp * 30.0, persp * 7.0 - uTime * 0.9));
  col = mix(col, uGlow, clamp(streak * shim * uGlowStr * 0.9, 0.0, 1.0));
  // Long, thin bands of light lying on the surface.
  float bands = vnoise(float2(uv.x * asp * 2.4 + uTime * 0.03, persp * 9.0 - uTime * 0.42)) - 0.5;
  col += uGlow * bands * 0.07 * exp(-wy * 2.2) * uGlowStr * mix(0.5, 1.0, uDark);
  col = mix(col, uWater * mix(0.86, 1.0, uDark), smoothstep(0.0, 0.25, wy) * 0.12 * (1.0 - uDark));
  return mix(col, uMist, exp(-wy * 30.0) * 0.3);
}

// The space a sit happens in: a deep field and one light that breathes.
float3 sanctuary(float2 fc) {
  float2 uv = fc / uRes;
  float m = min(uRes.x, uRes.y);
  float2 c = (fc - uLens.xy) / m;
  float r = length(c);
  float drift = fbm(c * 0.9 + float2(uTime * 0.015, -uTime * 0.01)) - 0.5;
  float3 col = mix(uSanctA, uSanctB, smoothstep(-0.1, 1.1, uv.y + drift * 0.28));

  float rn = max(uRing, 1.0) / m;
  float rad = rn * mix(0.8, 1.08, uBreath) * mix(1.0, 0.86, uEnd);
  float2 dir = c / max(r, 0.0001);
  float wob = (fbm(dir * 1.4 + float2(uTime * 0.04, -uTime * 0.03)) - 0.5) * 0.1;
  float e = r / (rad * (1.0 + wob));
  col = mix(col, uGlow, exp(-e * e * 1.25) * uOrb * (0.3 + 0.1 * uBreath) * mix(1.7, 1.0, uDark));
  col = mix(col, mix(uGlow, float3(1.0), 0.4), exp(-e * e * 4.0) * uOrb * 0.12 * (0.6 + 0.4 * uBreath));
  col = mix(col, uGlow, exp(-r * r * 2.2) * 0.1 * uOrb);

  // Returning: light rises from below, like the first of the day.
  col = mix(col, uSkyHor, uEnd * smoothstep(0.25, 1.05, uv.y) * 0.45);

  if (uPulse >= 0.0) {
    float k = (r - rn * (0.6 + uPulse * 1.5)) * 20.0;
    float ring = exp(-k * k) * max(0.0, 1.0 - uPulse / 2.6);
    col = mix(col, uGlow, ring * 0.32);
  }
  return col;
}

half4 main(float2 fc) {
  float2 uv = fc / uRes;
  float3 col = mix(scene(uv), uBase, uVeil);

  float R = uLens.z;
  if (R > 0.5) {
    float2 dl = fc - uLens.xy;
    float r = length(dl);
    float rim = 1.0 - uOpen;
    float inside = 1.0 - smoothstep(R - 1.0, R + 1.0, r);

    // Contact shadow under the glass.
    float under = exp(-max(r - R, 0.0) / (R * 0.2)) * smoothstep(-0.4, 1.0, dl.y / max(r, 0.001));
    col *= 1.0 - under * 0.09 * rim * (1.0 - inside);

    if (inside > 0.0) {
      float k = clamp(r / R, 0.0, 1.0);
      float bend = mix(mix(0.6, 1.0, pow(k, 2.6)), 1.0, uOpen);
      float3 refr = scene((uLens.xy + dl * bend) / uRes);
      float calm = mix(mix(0.56, 0.86, uHold), 1.0, uOpen);
      float3 inner = mix(refr, sanctuary(fc), calm);

      float2 n = dl / max(r, 0.001);
      inner = mix(inner, uGlow, pow(k, 5.0) * 0.2 * rim);
      float spec = pow(max(dot(n, normalize(float2(-0.55, -0.83))), 0.0), 5.0)
                 * smoothstep(0.78, 0.95, k) * (1.0 - smoothstep(0.95, 1.0, k));
      inner += spec * mix(0.4, 0.2, uDark) * rim;
      float low = pow(max(dot(n, normalize(float2(0.5, 0.86))), 0.0), 3.0) * smoothstep(0.7, 1.0, k);
      inner *= 1.0 - low * 0.1 * rim;
      col = mix(col, inner, inside);
    }
  }

  col += (hash(fc + fract(uTime) * 61.0) - 0.5) * 0.014;
  return half4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compile(source: string) {
  const effect = Skia.RuntimeEffect.Make(source);
  if (!effect) {
    throw new Error("The living horizon shader failed to compile.");
  }
  return effect;
}

export const SKY_EFFECT = compile(SKY_SKSL);
