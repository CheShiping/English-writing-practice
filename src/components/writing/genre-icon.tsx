import type { LucideIcon } from "lucide-react";
import {
  FileText,
  Handshake,
  Heart,
  IdCard,
  Image as ImageIcon,
  LifeBuoy,
  Lightbulb,
  MailPlus,
  Megaphone,
  MessagesSquare,
  Mic,
  Microscope,
  Quote,
  Scale,
  ThumbsUp,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One lucide line icon per genre, keyed by `meta.id` (see GENRE_ORDER).
 * Icons ship with lucide-react — no external image assets to download.
 */
const GENRE_ICONS: Record<string, LucideIcon> = {
  invitation: MailPlus,
  speech: Mic,
  suggestion: Lightbulb,
  recommendation: ThumbsUp,
  thanks: Heart,
  complaint: TriangleAlert,
  help: LifeBuoy,
  application: FileText,
  introduction: IdCard,
  apology: Handshake,
  notice: Megaphone,
  "pros-cons": Scale,
  "problem-solution": Wrench,
  opinion: MessagesSquare,
  "picture-chart": ImageIcon,
  cause: Microscope,
  proverb: Quote,
};

/** Bare icon that inherits the surrounding text colour. */
export function GenreIcon({ id, className }: { id: string; className?: string }) {
  const Icon = GENRE_ICONS[id] ?? FileText;
  return <Icon aria-hidden="true" data-genre-icon={id} className={className} />;
}

const BADGE_SIZES = {
  /** Compact rows and inline headings */
  sm: { box: "size-6 rounded-[var(--radius-sm)]", icon: "size-3.5" },
  /** Home rail cards and page headings */
  md: { box: "size-10 rounded-[var(--radius-lg)]", icon: "size-5" },
} as const;

/** Tinted rounded tile holding the genre icon — the soft "app icon" look used on cards and headings. */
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
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-secondary text-secondary-foreground",
        preset.box,
        className
      )}
    >
      <GenreIcon id={id} className={preset.icon} />
    </span>
  );
}
