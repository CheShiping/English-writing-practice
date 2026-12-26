/**
 * Background art for the home hero (direction A: dawn light, "摊开的笔记本 + 光带").
 * An open, softly ruled notebook with a few word-like strokes, crossed by warm light bands.
 * Pure SVG; colours come from CSS custom properties on `.dawn-hero`, so dark mode needs no
 * second component. Decorative only — hidden from assistive tech and pointer events.
 */
export function DawnArt() {
  const leftLines = [176, 213, 250, 287, 324, 361];
  const rightLines = [176, 213, 250, 287, 324, 361];

  return (
    <svg
      className="dawn-art"
      viewBox="0 0 1180 470"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="dawn-beam-1" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--dawn-beam-1a)" stopOpacity="0" />
          <stop offset="0.28" stopColor="var(--dawn-beam-1a)" stopOpacity="0.62" />
          <stop offset="0.62" stopColor="var(--dawn-beam-1b)" stopOpacity="0.48" />
          <stop offset="0.86" stopColor="var(--dawn-beam-1c)" stopOpacity="0.3" />
          <stop offset="1" stopColor="var(--dawn-beam-1c)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="dawn-beam-2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--dawn-beam-2a)" stopOpacity="0" />
          <stop offset="0.45" stopColor="var(--dawn-beam-2a)" stopOpacity="0.5" />
          <stop offset="0.7" stopColor="var(--dawn-beam-2b)" stopOpacity="0.38" />
          <stop offset="1" stopColor="var(--dawn-beam-2b)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="dawn-page-l" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="var(--dawn-page-l)" stopOpacity="0.96" />
          <stop offset="1" stopColor="var(--dawn-page-l)" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id="dawn-page-r" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="var(--dawn-page-r)" stopOpacity="0.68" />
          <stop offset="1" stopColor="var(--dawn-page-r)" stopOpacity="0.94" />
        </linearGradient>
        <linearGradient id="dawn-spine-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--dawn-spine)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--dawn-spine)" stopOpacity="0.36" />
          <stop offset="1" stopColor="var(--dawn-spine)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="dawn-sweep" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--dawn-glow)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--dawn-glow)" stopOpacity="0.65" />
          <stop offset="1" stopColor="var(--dawn-glow)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* warm light bands sweeping across the dawn field */}
      <g className="dawn-beam" style={{ animationDelay: "-1s" }}>
        <path d="M280 -90 L 610 -90 L 1230 530 L 900 530 Z" fill="url(#dawn-beam-1)" />
      </g>
      <g className="dawn-beam" style={{ animationDelay: "-4s" }}>
        <path d="M690 -90 L 860 -90 L 1300 470 L 1130 470 Z" fill="url(#dawn-beam-2)" />
      </g>

      <ellipse cx="875" cy="445" rx="330" ry="46" fill="var(--dawn-shadow)" opacity="0.14" />

      {/* open notebook, slightly tilted, with a few handwritten-looking strokes */}
      <g transform="rotate(-5 860 265)">
        {/* cover / soft shadow under the pages */}
        <path
          d="M544 114 Q 700 102 860 128 Q 1020 102 1176 114 L 1184 428 Q 1020 416 860 434 Q 700 416 536 428 Z"
          fill="var(--dawn-shadow)"
          opacity="0.12"
          transform="translate(8 12)"
        />
        <path
          d="M544 114 Q 700 102 860 128 Q 1020 102 1176 114 L 1184 428 Q 1020 416 860 434 Q 700 416 536 428 Z"
          fill="var(--dawn-cover)"
          opacity="0.42"
        />

        {/* left & right pages */}
        <path d="M558 118 Q 705 106 860 132 L 860 414 Q 705 396 550 410 Z" fill="url(#dawn-page-l)" />
        <path d="M860 132 Q 1015 106 1162 118 L 1170 410 Q 1015 396 860 414 Z" fill="url(#dawn-page-r)" />
        <path d="M558 118 Q 705 106 860 132 L 860 414 Q 705 396 550 410 Z" fill="none" stroke="var(--dawn-rule)" strokeOpacity="0.45" strokeWidth="1.2" />
        <path d="M860 132 Q 1015 106 1162 118 L 1170 410 Q 1015 396 860 414 Z" fill="none" stroke="var(--dawn-rule)" strokeOpacity="0.45" strokeWidth="1.2" />

        {/* spine crease */}
        <path d="M844 130 L 876 130 L 876 416 L 844 416 Z" fill="url(#dawn-spine-shade)" />
        <path d="M860 132 Q 856 272 860 414" fill="none" stroke="var(--dawn-spine)" strokeOpacity="0.42" strokeWidth="1.6" />

        {/* bookmark ribbon */}
        <path d="M847 122 L 873 122 L 873 184 L 860 170 L 847 184 Z" fill="var(--dawn-ink-1)" opacity="0.75" />

        {/* ruled lines */}
        {leftLines.map((y, i) => (
          <path
            key={`l${i}`}
            d={`M588 ${y} Q 720 ${y - 11} 838 ${y + 8}`}
            fill="none"
            stroke="var(--dawn-rule)"
            strokeOpacity="0.72"
            strokeWidth="1.4"
          />
        ))}
        {rightLines.map((y, i) => (
          <path
            key={`r${i}`}
            d={`M882 ${y + 8} Q 1000 ${y - 11} 1132 ${y}`}
            fill="none"
            stroke="var(--dawn-rule)"
            strokeOpacity="0.72"
            strokeWidth="1.4"
          />
        ))}

        {/* short pen-like strokes: "已经动笔写了几行"，非真实英文文本 */}
        <g fill="none" strokeLinecap="round" strokeWidth="4.5" opacity="0.62">
          <path d="M594 172 q 20 -5 42 -1 M646 171 q 14 -4 30 -1 M686 170 q 26 -5 56 1 M752 173 q 18 -3 38 1 M800 174 q 11 -2 24 0" stroke="var(--dawn-ink-1)" />
          <path d="M594 209 q 26 -5 52 -1 M656 208 q 18 -4 38 -1 M704 207 q 22 -4 48 1 M762 210 q 15 -3 34 0" stroke="var(--dawn-ink-2)" />
          <path d="M594 246 q 18 -4 38 -1 M642 245 q 30 -5 62 0 M714 244 q 16 -3 34 -1 M758 246 q 20 -3 44 1" stroke="var(--dawn-ink-3)" />
          <path d="M594 283 q 28 -5 56 -1 M660 282 q 16 -3 34 0" stroke="var(--dawn-ink-1)" />
          <path d="M888 184 q 24 -5 50 -1 M948 182 q 18 -4 40 -1" stroke="var(--dawn-ink-2)" />
          <path d="M888 220 q 30 -5 62 -1 M960 218 q 16 -3 36 0" stroke="var(--dawn-ink-1)" />
        </g>
      </g>

      {/* a narrow beam gliding over the paper */}
      <g className="dawn-beam" style={{ animationDelay: "-2.6s" }}>
        <path d="M510 -40 L 640 -40 L 1160 490 L 1030 490 Z" fill="url(#dawn-sweep)" opacity="0.34" />
      </g>

      {/* a few quiet glints along the light band */}
      <g fill="var(--dawn-glow)" opacity="0.85">
        <path d="M518 96 l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z" />
        <path d="M1116 66 l 3 7 l 7 3 l -7 3 l -3 7 l -3 -7 l -7 -3 l 7 -3 Z" />
        <path d="M1068 338 l 2.5 6 l 6 2.5 l -6 2.5 l -2.5 6 l -2.5 -6 l -6 -2.5 l 6 -2.5 Z" />
      </g>
    </svg>
  );
}
