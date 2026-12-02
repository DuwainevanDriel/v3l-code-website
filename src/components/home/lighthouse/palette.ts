import type { Theme } from "@/lib/theme";

export interface ScenePalette {
  skyTop: number;
  skyBottom: number;
  fog: number;
  fogDensity: number;
  sun: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  water: number;
  hills: number;
  lamp: number;
  beam: number;
  windows: number;
  stars: number;
  glow: number;
  exposure: number;
}

export const PALETTES: Record<Theme, ScenePalette> = {
  day: {
    skyTop: 0x7fa4c4,
    skyBottom: 0xf3d9bd,
    fog: 0xe2cfba,
    fogDensity: 0.0075,
    sun: 0xfff1d6,
    sunIntensity: 2.4,
    hemiSky: 0xcfe3ff,
    hemiGround: 0x6a6455,
    hemiIntensity: 1.1,
    water: 0x3d7f98,
    hills: 0x8e8a9e,
    lamp: 0.5,
    beam: 0.1,
    windows: 0,
    stars: 0,
    glow: 1,
    exposure: 1,
  },
  night: {
    skyTop: 0x050b17,
    skyBottom: 0x1b2b45,
    fog: 0x0f1c2e,
    fogDensity: 0.011,
    sun: 0x8da7d6,
    sunIntensity: 0.55,
    hemiSky: 0x38507a,
    hemiGround: 0x101826,
    hemiIntensity: 0.5,
    water: 0x14283f,
    hills: 0x14202f,
    lamp: 2.8,
    beam: 0.5,
    windows: 1.6,
    stars: 1,
    glow: 0,
    exposure: 1.15,
  },
};

export function mix(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}
