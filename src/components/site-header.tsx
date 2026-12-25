"use client";

import { usePathname, useRouter } from "next/navigation";
import { BookOpenCheck, ClipboardList, Home, PenLine, Repeat } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "开始", icon: Home, exact: true },
  { href: "/memorize", label: "背模板", icon: BookOpenCheck },
  { href: "/draft", label: "套写", icon: PenLine },
  { href: "/mock", label: "模拟实战", icon: ClipboardList },
  { href: "/cycle", label: "循环进度", icon: Repeat },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (item: (typeof NAV)[number]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <button
          type="button"
          onClick={() => router.push("/")}
          aria-label="回到首页"
          className="flex shrink-0 items-center gap-2.5 rounded-full text-left transition-opacity hover:opacity-80 sm:min-w-0"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary text-base text-white shadow-soft">
            ✍️
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-[15px] font-extrabold leading-tight text-foreground">
              写作搭子
            </span>
            <span className="hidden text-[11px] font-semibold text-muted-foreground sm:block">
              四川专升本 · 英语作文 · 25 分
            </span>
          </span>
        </button>

        <nav
          className="flex shrink-0 items-center gap-0.5 rounded-full bg-card p-1 shadow-soft sm:gap-1"
          aria-label="主导航"
        >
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
                  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold transition-colors duration-150",
                  "w-9 sm:w-auto sm:px-4",
                  active
                    ? "bg-primary text-white"
                    : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
                )}
              >
                <Icon className="size-[18px]" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}
