import type { NextConfig } from "next";

// Local `npm run dev` / `npm run build && npm start` stay unchanged.
// On GitHub Pages, GITHUB_PAGES=true produces a static export in `out/`.
// A static export cannot contain Route Handlers, so the Pages workflow removes
// `src/app/api` before building (see .github/workflows/deploy.yml); the AI
// endpoints live on the Vercel deployment instead.
const isPages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // 关闭 Next.js 开发模式左下角的 "N" 指示器
  devIndicators: false,
  ...(isPages
    ? {
        output: "export" as const,
        basePath,
        // GitHub Pages serves /memorize/index.html when visiting /memorize/
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
