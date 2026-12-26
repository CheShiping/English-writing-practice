import { BASE_PATH } from "@/lib/writing";
import { cn } from "@/lib/utils";

/**
 * Genre icons are candy-coloured Phosphor Duotone SVGs (MIT), recoloured per genre and
 * self-hosted in `public/genres/<id>.svg` — no external requests, ~0.5 KB each.
 * `tint` is the soft tile colour the icon sits on (also used in dark mode: light stickers).
 */
const GENRE_ICONS: Record<string, { tint: string }> = {
  invitation: { tint: "bg-[#ffe9e3]" },
  speech: { tint: "bg-[#efe6ff]" },
  suggestion: { tint: "bg-[#fff1d6]" },
  recommendation: { tint: "bg-[#ffe9e3]" },
  thanks: { tint: "bg-[#ffe5ea]" },
  complaint: { tint: "bg-[#fff0e0]" },
  help: { tint: "bg-[#e3f0ff]" },
  application: { tint: "bg-[#e6f2ff]" },
  apology: { tint: "bg-[#ffe9e3]" },
  notice: { tint: "bg-[#fff1d6]" },
  "pros-cons": { tint: "bg-[#efe6ff]" },
  "problem-solution": { tint: "bg-[#e0f5ec]" },
  opinion: { tint: "bg-[#e3f0ff]" },
  "picture-chart": { tint: "bg-[#fff1d6]" },
  cause: { tint: "bg-[#efe6ff]" },
  proverb: { tint: "bg-[#e0f5ec]" },
  introduction: { tint: "bg-[#e3f0ff]" },
};

const FALLBACK = { tint: "bg-[#ffe9e3]" };

function iconSrc(id: string) {
  return `${BASE_PATH}/genres/${id in GENRE_ICONS ? id : "application"}.svg`;
}

/** Bare icon (no tile) that can sit inline next to text. */
export function GenreIcon({ id, className }: { id: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={iconSrc(id)}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-genre-icon={id}
      className={cn("select-none object-contain", className)}
    />
  );
}

const BADGE_SIZES = {
  /** Pills and compact rows */
  sm: { box: "size-6 rounded-[7px]", icon: "size-4" },
  /** Home rail cards and page headings */
  md: { box: "size-10 rounded-[var(--radius-lg)]", icon: "size-[26px]" },
} as const;

/** Soft tinted tile holding the candy icon — the "sticker" look used on cards and headings. */
export function GenreIconBadge({
  id,
  size = "md",
  className,
}: {
  id: string;
  size?: keyof typeof BADGE_SIZES;
  className?: string;
}) {
  const preset = BADGE_SIZES[size];
  const meta = GENRE_ICONS[id] ?? FALLBACK;
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", meta.tint, preset.box, className)}
    >
      <GenreIcon id={id} className={preset.icon} />
    </span>
  );
}
