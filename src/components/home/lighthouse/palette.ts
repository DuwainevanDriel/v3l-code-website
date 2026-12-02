import type { Theme } from "@/lib/theme";

export interface ScenePalette {
  skyTop: number;
  skyBottom: number;
  horizon: number;
  sunGlow: number;
  cloudLight: number;
  cloudShade: number;
  cloudAmount: number;
  fog: number;
  fogDensity: number;
  sun: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  waterDeep: number;
  waterShallow: number;
  foam: number;
  sparkle: number;
  hillsNear: number;
  hillsFar: number;
  lamp: number;
  beam: number;
  beamOnWater: number;
  windows: number;
  stars: number;
  birds: number;
  glow: number;
  exposure: number;
}

/** Day is a hazy late-afternoon coast; night is moonlit navy lit by the lamp. */
export const PALETTES: Record<Theme, ScenePalette> = {
  day: {
    skyTop: 0x7f9bb2,
    skyBottom: 0xe9d3bd,
    horizon: 0xf1dcc4,
    sunGlow: 0xffd9a8,
    cloudLight: 0xf7e8d8,
    cloudShade: 0xb7aeb0,
    cloudAmount: 1,
    fog: 0xdcd0c2,
    fogDensity: 0.0042,
    sun: 0xffeed6,
    sunIntensity: 2.6,
    hemiSky: 0xd6e4f2,
    hemiGround: 0x6f6858,
    hemiIntensity: 1.25,
    waterDeep: 0x2f6177,
    waterShallow: 0x4f8d93,
    foam: 0xf3efe6,
    sparkle: 1,
    hillsNear: 0xa39aa4,
    hillsFar: 0xbcb0b2,
    lamp: 0.6,
    beam: 0.07,
    beamOnWater: 0.04,
    windows: 0,
    stars: 0,
    birds: 1,
    glow: 1,
    exposure: 1,
  },
  night: {
    skyTop: 0x0a1424,
    skyBottom: 0x1d2c42,
    horizon: 0x22324a,
    sunGlow: 0x5d7194,
    cloudLight: 0x2c3a52,
    cloudShade: 0x151f30,
    cloudAmount: 0.8,
    fog: 0x172436,
    fogDensity: 0.0058,
    sun: 0xa9bfe6,
    sunIntensity: 1.3,
    hemiSky: 0x5a73a0,
    hemiGround: 0x1a2333,
    hemiIntensity: 1.2,
    waterDeep: 0x0f2033,
    waterShallow: 0x1b3346,
    foam: 0x8b9bb0,
    sparkle: 0.35,
    hillsNear: 0x18222f,
    hillsFar: 0x1e2a3b,
    lamp: 3,
    beam: 0.26,
    beamOnWater: 0.2,
    windows: 1.8,
    stars: 1,
    birds: 0,
    glow: 0,
    exposure: 1.1,
  },
};

export function mix(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}
