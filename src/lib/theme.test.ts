import { describe, expect, it } from "vitest";
import { isTheme, themeForHour, themeInitScript } from "./theme";

describe("themeForHour", () => {
  it.each([
    [0, "night"],
    [5, "night"],
    [6, "day"],
    [12, "day"],
    [18, "day"],
    [19, "night"],
    [23, "night"],
  ] as const)("hour %i is %s", (hour, expected) => {
    expect(themeForHour(hour)).toBe(expected);
  });
});

describe("isTheme", () => {
  it("accepts only day and night", () => {
    expect(isTheme("day")).toBe(true);
    expect(isTheme("night")).toBe(true);
    expect(isTheme("dusk")).toBe(false);
    expect(isTheme(null)).toBe(false);
  });
});

describe("themeInitScript", () => {
  it("uses the same day window as themeForHour", () => {
    expect(themeInitScript).toContain("h>=6&&h<19");
  });
});
