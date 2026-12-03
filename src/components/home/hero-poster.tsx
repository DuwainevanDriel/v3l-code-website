export const HERO_ART_LABEL =
  "a striped lighthouse on a small rocky island at sea, its lamp sweeping a beam of light across the water, in daylight or at night.";

/** Static, procedural poster. Shown first and whenever the 3D scene is unavailable. Follows the day / night theme. */
export function HeroPoster() {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label={`Illustration: ${HERO_ART_LABEL}`}
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="poster-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--sky-top)" }} />
          <stop offset="1" style={{ stopColor: "var(--sky-bottom)" }} />
        </linearGradient>
        <linearGradient id="poster-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--sea-top)" }} />
          <stop offset="1" style={{ stopColor: "var(--sea-bottom)" }} />
        </linearGradient>
        <linearGradient id="poster-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--beam)" }} />
          <stop
            offset="1"
            style={{ stopColor: "var(--beam)", stopOpacity: 0 }}
          />
        </linearGradient>
      </defs>
      <rect width="800" height="300" fill="url(#poster-sky)" />
      <rect y="300" width="800" height="200" fill="url(#poster-sea)" />
      <path
        d="M0 300 L120 262 L230 296 L330 270 L430 300 Z M520 300 L640 268 L760 296 L800 285 L800 300 Z"
        fill="var(--text-muted)"
        opacity="0.35"
      />
      <polygon points="420,92 800,40 800,170" fill="url(#poster-beam)" />
      <g>
        <path
          d="M250 440 L290 380 L560 380 L610 440 Q430 470 250 440 Z"
          fill="#6f6b62"
        />
        <path d="M300 385 L330 360 L530 360 L560 385 Z" fill="#8c8a4a" />
        <path d="M388 362 L402 120 L458 120 L472 362 Z" fill="var(--tower-a)" />
        <path d="M394 270 L399 200 L461 200 L466 270 Z" fill="var(--tower-b)" />
        <rect x="380" y="106" width="100" height="14" fill="#2a2f3a" />
        <rect x="402" y="62" width="56" height="44" fill="var(--accent)" />
        <path d="M394 62 L430 30 L466 62 Z" fill="var(--tower-b)" />
        <rect x="418" y="326" width="24" height="36" fill="#5a3a22" />
        <rect x="318" y="326" width="68" height="36" fill="#e3d6b8" />
        <path d="M308 326 L352 296 L396 326 Z" fill="var(--tower-b)" />
      </g>
    </svg>
  );
}
