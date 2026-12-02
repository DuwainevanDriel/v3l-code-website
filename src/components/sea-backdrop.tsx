/** Decorative sky and sea behind every page. Colours come from the day / night theme variables. */
export function SeaBackdrop() {
  return (
    <div aria-hidden="true" className="sea-backdrop">
      <div className="sea-stars" />
      <div className="sea-waves" />
      <div className="sea-lighthouse">
        <div className="sea-beam" />
        <svg viewBox="0 0 120 300" className="relative block w-full">
          <path d="M0 300 L14 262 L106 262 L120 300 Z" fill="#6b6a62" />
          <path d="M38 262 L46 80 L74 80 L82 262 Z" fill="var(--tower-a)" />
          <path d="M42 190 L44 140 L76 140 L78 190 Z" fill="var(--tower-b)" />
          <rect x="34" y="72" width="52" height="8" fill="#2a2f3a" />
          <rect x="46" y="48" width="28" height="24" fill="var(--accent)" />
          <path d="M42 48 L60 28 L78 48 Z" fill="var(--tower-b)" />
          <rect x="52" y="226" width="16" height="36" fill="#5a3a22" />
        </svg>
      </div>
    </div>
  );
}
