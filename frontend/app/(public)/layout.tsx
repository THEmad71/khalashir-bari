
"use client";

import type { ReactNode } from "react";

import PublicHeader from "@/components/public/public-header";
import PublicFooter from "@/components/public/public-footer";
import MobileBottomNav from "@/components/public/mobile-bottom-nav";

import {
  OrganizationProvider,
  useOrganization,
} from "@/components/public/organization-context";

function PublicLayoutContent({
  children,
}: {
  children: ReactNode;
}) {
  const { organization } = useOrganization();

  return (
    <div className="flex min-h-screen flex-col bg-background font-bengali">

      <a
        href="#public-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:p-3 focus:text-primary"
      >
        মূল বিষয়বস্তুতে যান
      </a>

      <PublicHeader organization={organization} />

      <div
        id="public-main-content"
        className="min-w-0 flex-1"
        tabIndex={-1}
      >
        {children}
      </div>

      <PublicFooter organization={organization} />

      <div
        aria-hidden="true"
        className="xl:hidden"
        style={{
          height:
            "calc(88px + env(safe-area-inset-bottom, 0px))",
        }}
      />

      <MobileBottomNav />

    </div>
  );
}

export default function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <OrganizationProvider>
      <PublicLayoutContent>
        {children}
      </PublicLayoutContent>
    </OrganizationProvider>
  );
}
