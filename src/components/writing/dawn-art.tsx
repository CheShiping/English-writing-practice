/**
 * Translucent "glass blades" that drift behind the home hero (direction A: dawn light).
 * Pure SVG; colours come from CSS custom properties on `.dawn-hero`, so dark mode needs no
 * second component. Hidden from assistive tech and pointer events.
 */
export function DawnArt() {
  return (
    <svg
      className="dawn-art"
      viewBox="0 0 1180 470"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="dawn-g1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--dawn-blade-1a)" }} />
          <stop offset="1" style={{ stopColor: "var(--dawn-blade-1b)" }} />
        </linearGradient>
        <linearGradient id="dawn-g2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--dawn-blade-2a)" }} />
          <stop offset="1" style={{ stopColor: "var(--dawn-blade-2b)" }} />
        </linearGradient>
        <linearGradient id="dawn-g3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--dawn-blade-3a)" }} />
          <stop offset="1" style={{ stopColor: "var(--dawn-blade-3b)" }} />
        </linearGradient>
        <linearGradient id="dawn-g4" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--dawn-blade-4a)" }} />
          <stop offset="1" style={{ stopColor: "var(--dawn-blade-4b)" }} />
        </linearGradient>
      </defs>

      <g className="dawn-blade" style={{ animationDelay: "-1.2s" }}>
        <path d="M470 470 C 470 300, 610 170, 800 152 L 856 470 Z" fill="url(#dawn-g1)" opacity="0.92" />
      </g>
      <g className="dawn-blade" style={{ animationDelay: "-3.6s" }}>
        <path d="M560 470 C 590 280, 720 130, 910 92 L 962 470 Z" fill="url(#dawn-g2)" opacity="0.85" />
      </g>
      <g className="dawn-blade" style={{ animationDelay: "-2.4s" }}>
        <path d="M880 470 C 910 250, 990 120, 1090 66 L 1180 470 Z" fill="url(#dawn-g3)" opacity="0.78" />
      </g>
      <g className="dawn-blade" style={{ animationDelay: "-4.8s" }}>
        <path d="M1040 470 C 1070 360, 1150 300, 1250 280 L 1250 470 Z" fill="url(#dawn-g4)" opacity="0.7" />
      </g>
      <ellipse cx="930" cy="470" rx="270" ry="40" fill="var(--dawn-glow)" opacity="0.35" />
    </svg>
  );
}
