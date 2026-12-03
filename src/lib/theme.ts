export type Theme = "day" | "night";

export const THEME_STORAGE_KEY = "v3l-theme";

/** Local hours 06:00 to 18:59 are day. */
export function themeForHour(hour: number): Theme {
  return hour >= 6 && hour < 19 ? "day" : "night";
}

export function isTheme(value: unknown): value is Theme {
  return value === "day" || value === "night";
}

export function readTheme(doc: Document = document): Theme {
  const value = doc.documentElement.dataset.theme;
  return isTheme(value) ? value : "night";
}

/**
 * Runs before first paint. A saved choice wins; otherwise the visitor's local clock decides.
 * It lives in a string because it runs inline in the document head.
 */
export const themeInitScript = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="day"&&t!=="night"){var h=new Date().getHours();t=h>=6&&h<19?"day":"night"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="night"}`;
