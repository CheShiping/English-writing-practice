"use client";

import { cn } from "@/lib/utils";

export type { ParagraphRole } from "@/lib/writing";

const ROLE_LABEL: Record<string, string> = {
  salutation: "称呼",
  purpose: "开头",
  body: "主体",
  detail: "展开",
  closing: "结尾",
  "sign-off": "落款",
};

const ROLE_STYLE: Record<string, string> = {
  salutation: "bg-[#efe6ff] text-[#6a3fb5] dark:bg-[#332a4a] dark:text-[#d2bfff]",
  purpose: "bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]",
  body: "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]",
  detail: "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]",
  closing: "bg-[#e3f0ff] text-[#1f5ea8] dark:bg-[#1f3350] dark:text-[#a8d0ff]",
  "sign-off": "bg-[#efe6ff] text-[#6a3fb5] dark:bg-[#332a4a] dark:text-[#d2bfff]",
};

export function RoleChip({ role }: { role: string }) {
  return (
    <span className={cn("chip", ROLE_STYLE[role] ?? "bg-muted text-muted-foreground")}>
      {ROLE_LABEL[role] ?? role}
    </span>
  );
}
