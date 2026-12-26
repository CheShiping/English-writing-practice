"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  Home,
  PenLine,
  Repeat,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "开始", icon: Home, exact: true },
  { href: "/memorize", label: "背模板", icon: BookOpenCheck },
  { href: "/draft", label: "套写", icon: PenLine },
  { href: "/mock", label: "模拟实战", icon: ClipboardList },
  { href: "/ai", label: "AI 实战", icon: Sparkles },
  { href: "/patterns", label: "考情", icon: BarChart3 },
  { href: "/cycle", label: "循环进度", icon: Repeat },
];

/**
 * Floating header: a single white rounded bar that sits a few px away from every edge.
 * Three blocks share it — brand on the left, nav in the middle, and GitHub + theme on the
 * right — with a short connector line tying the right block back to the bar.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (item: (typeof NAV)[number]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <header className="sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      <div className="site-header-bar">
        <button
          type="button"
          onClick={() => router.push("/")}
          aria-label="回到首页"
          className="flex shrink-0 items-center gap-2.5 rounded-[var(--radius-md)] text-left transition-opacity hover:opacity-80"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary text-white shadow-soft">
            <span className="text-base leading-none">✍️</span>
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-[15px] font-extrabold leading-tight text-foreground">
              写作搭子
            </span>
            <span className="hidden text-[11px] font-semibold text-muted-foreground lg:block">
              四川专升本 · 英语作文 · 25 分
            </span>
          </span>
        </button>

        <nav className="site-header-nav" aria-label="主导航">
          {NAV.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => router.push(item.href)}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                title={item.label}
                className={cn(
                  // phones: icon-only square tap targets; sm and up: icon + label
                  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-md)] text-[13px] font-bold transition-colors duration-150",
                  "w-[34px] sm:w-auto sm:px-3.5",
                  active
                    ? "bg-primary text-white shadow-soft"
                    : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground",
                )}
              >
                <Icon className="size-[18px]" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center">
          {/* connector line between the nav block and the right-hand block */}
          <span className="site-header-link" aria-hidden="true" />
          <div className="site-header-actions">
            <a
              href="https://github.com/CheShiping/English-writing-practice"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="在 GitHub 上查看项目"
              title="在 GitHub 上查看项目"
              className="inline-flex size-9 items-center justify-center rounded-[var(--radius-md)] text-foreground transition-colors duration-150 hover:bg-secondary"
            >
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
