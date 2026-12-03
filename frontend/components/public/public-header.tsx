
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import OrganizationLogo from "@/components/public/organization-logo";

import type {
  PublicOrganization,
} from "@/lib/api/public";

const navigation = [
  { label: "হোম", href: "/" },
  { label: "আয়-ব্যয়ের হিসাব", href: "/accounts" },
  { label: "কার্যক্রম", href: "/activities" },
  { label: "গ্যালারি", href: "/gallery" },
  { label: "আমাদের সম্পর্কে", href: "/about" },
];

function isActive(
  pathname: string,
  href: string,
) {
  return href === "/"
    ? pathname === "/"
    : pathname === href ||
        pathname.startsWith(`${href}/`);
}

export default function PublicHeader({
  organization,
}: {
  organization: PublicOrganization | null;
}) {
  const pathname = usePathname();

  const [openMenuPath, setOpenMenuPath] =
    useState<string | null>(null);

  const menuOpen = openMenuPath === pathname;

  const organizationName =
    organization?.name_bn ||
    "খালাছির বাড়ি উন্নয়নমূলক সংগঠন";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white">

      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

        {/* Organization identity */}

        <Link
          href="/"
          onClick={() => setOpenMenuPath(null)}
          className="flex min-w-0 items-center gap-3"
        >

          {/* Organization logo */}

          <OrganizationLogo className="h-12 w-12 sm:h-14 sm:w-14" />

          <div className="min-w-0">

            <p className="max-w-64 text-base font-bold leading-snug text-primary-deep sm:text-lg">
              {organizationName}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              মানবতার সেবায়, স্বচ্ছতার অঙ্গীকারে
            </p>

          </div>

        </Link>

        {/* Desktop navigation */}

        <nav
          aria-label="প্রধান মেনু"
          className="hidden items-center gap-5 xl:flex"
        >

          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={
                isActive(pathname, item.href)
                  ? "page"
                  : undefined
              }
              className={`whitespace-nowrap text-base font-medium transition ${
                isActive(pathname, item.href)
                  ? "text-primary"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              {item.label}
            </Link>
          ))}

        </nav>

        {/* Desktop donation button */}

        <div className="hidden items-center gap-3 xl:flex">

          <Link
            href="/donate"
            aria-current={
              isActive(pathname, "/donate")
                ? "page"
                : undefined
            }
            className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-white transition hover:bg-primary-hover"
          >
            দান করুন
          </Link>

        </div>

        {/* Mobile menu button */}

        <button
          type="button"
          aria-label={
            menuOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন"
          }
          aria-expanded={menuOpen}
          aria-controls="public-mobile-menu"
          onClick={() =>
            setOpenMenuPath(
              menuOpen ? null : pathname,
            )
          }
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border text-primary xl:hidden"
        >

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-6 w-6"
            aria-hidden="true"
          >
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>

        </button>

      </div>

      {/* Mobile navigation panel */}

      <nav
        id="public-mobile-menu"
        aria-label="মোবাইল মেনু"
        hidden={!menuOpen}
        className="max-h-[70dvh] overflow-y-auto border-t border-border bg-white px-4 py-4 shadow-sm xl:hidden"
      >

        <div className="mx-auto grid max-w-7xl gap-1">

          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpenMenuPath(null)}
              aria-current={
                isActive(pathname, item.href)
                  ? "page"
                  : undefined
              }
              className={`flex min-h-12 items-center rounded-xl px-4 font-medium ${
                isActive(pathname, item.href)
                  ? "bg-primary-soft text-primary"
                  : "text-foreground hover:bg-background"
              }`}
            >
              {item.label}
            </Link>
          ))}

          <Link
            href="/donate"
            onClick={() => setOpenMenuPath(null)}
            aria-current={
              isActive(pathname, "/donate")
                ? "page"
                : undefined
            }
            className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-primary font-semibold text-white"
          >
            দান করুন
          </Link>

          <Link
            href="/login"
            onClick={() => setOpenMenuPath(null)}
            className="mt-2 flex min-h-12 items-center justify-center rounded-xl border border-border text-sm font-medium text-muted-foreground"
          >
            অ্যাডমিন / স্বেচ্ছাসেবক লগইন
          </Link>

        </div>

      </nav>

    </header>
  );
}
