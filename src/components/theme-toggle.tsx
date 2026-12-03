"use client";

import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY, readTheme, type Theme } from "@/lib/theme";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function setTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Private mode: the choice lasts for this page view only.
  }
}

const SEGMENTS: ReadonlyArray<{ value: Theme; label: string; icon: string }> = [
  { value: "day", label: "Day", icon: "☀" },
  { value: "night", label: "Night", icon: "☾" },
];

/**
 * One button that flips between day and night. The server renders it neutral;
 * the client then reads the theme the head script chose from the visitor's clock.
 */
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(
    subscribe,
    () => readTheme(),
    () => null,
  );
  const next: Theme = theme === "day" ? "night" : "day";

  return (
    <button
      type="button"
      data-testid="time-toggle"
      aria-label={`Switch to ${next}time`}
      onClick={() => setTheme(next)}
      className="border-border bg-surface/70 inline-flex min-h-11 items-center rounded-full border p-0.5 backdrop-blur-md"
    >
      {SEGMENTS.map((segment) => (
        <span
          key={segment.value}
          data-active={theme === segment.value}
          className="text-muted data-[active=true]:bg-accent data-[active=true]:text-on-accent inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm transition-colors"
        >
          <span aria-hidden="true">{segment.icon}</span>
          <span className="hidden sm:inline">{segment.label}</span>
        </span>
      ))}
    </button>
  );
}
