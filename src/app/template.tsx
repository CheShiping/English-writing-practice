"use client";

import { SiteHeader } from "@/components/site-header";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-enter">
      <div className="bg-blobs" aria-hidden="true" />
      <SiteHeader />
      {children}
    </div>
  );
}
