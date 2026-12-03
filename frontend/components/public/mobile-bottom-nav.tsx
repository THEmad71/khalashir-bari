
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type IconName =
  | "home"
  | "wallet"
  | "activities"
  | "donate";

const items: {
  label: string;
  href: string;
  icon: IconName;
}[] = [
  {
    label: "হোম",
    href: "/",
    icon: "home",
  },
  {
    label: "হিসাব",
    href: "/accounts",
    icon: "wallet",
  },
  {
    label: "কার্যক্রম",
    href: "/activities",
    icon: "activities",
  },
  {
    label: "দান করুন",
    href: "/donate",
    icon: "donate",
  },
];

function NavIcon({
  name,
}: {
  name: IconName;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      {name === "home" && (
        <>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v12h14V9M9 21v-7h6v7" />
        </>
      )}

      {name === "wallet" && (
        <>
          <rect x="3" y="5" width="18" height="15" rx="3" />
          <path d="M3 8h18M16 12h5v5h-5a2.5 2.5 0 0 1 0-5z" />
        </>
      )}

      {name === "activities" && (
        <>
          <path d="M12 21 4 13a5 5 0 0 1 8-6 5 5 0 0 1 8 6z" />
          <path d="m8 12 3 3 5-5" />
        </>
      )}

      {name === "donate" && (
        <>
          <circle cx="16" cy="6" r="3" />
          <path d="M2 14h4v7H2zM6 15l5-3h4a2 2 0 0 1 0 4h-4M6 20h9l6-5" />
        </>
      )}
    </svg>
  );
}

export default function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="মোবাইল দ্রুত নেভিগেশন"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.05)] xl:hidden"
      style={{
        paddingBottom:
          "env(safe-area-inset-bottom, 0px)",
      }}
    >

      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-2">

        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={
                active ? "page" : undefined
              }
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 transition ${
                active
                  ? "bg-primary-soft font-semibold text-primary"
                  : "text-muted-foreground hover:bg-background"
              }`}
            >

              <NavIcon name={item.icon} />

              <span className="text-sm leading-tight">
                {item.label}
              </span>

            </Link>
          );
        })}

      </div>

    </nav>
  );
}
