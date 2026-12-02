
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logout } from "@/lib/api/auth";

const navigation = [
  { label: "Overview", icon: "grid", href: "/dashboard" },
  { label: "Donations", icon: "heart", href: "/donations", },
  { label: "Expenses", icon: "wallet", href: null },
  { label: "Projects", icon: "folder", href: null },
  { label: "Volunteers", icon: "users", href: null },
  { label: "Members", icon: "user", href: null },
  { label: "Reports", icon: "chart", href: null },
  { label: "Settings", icon: "settings", href: null },
];

function MenuIcon({ name }: { name: string }) {
  const icons: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 15h2"/></>,
    folder: <path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    chart: <><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 1.8Z"/></>,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

export default function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setLoggingOut(true);
    setError("");

    try {
      await logout();
      router.replace("/login");
    } catch {
      setError("Logout failed. Please try again.");
      setLoggingOut(false);
    }
  }

  return (
    <>
      {/* Mobile Brand Header */}

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white px-4 lg:hidden">

        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-bold text-white">
            KB
          </div>

          <div>
            <p className="font-bengali text-sm font-bold text-primary-deep">
              খালাছির বাড়ি
            </p>
            <p className="text-[11px] text-muted-foreground">
              Admin Portal
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-primary hover:bg-primary-soft"
        >
          {mobileOpen ? (
            <span className="text-2xl">×</span>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
              <path d="M4 7h16M4 12h16M4 17h16"/>
            </svg>
          )}
        </button>
      </header>

      {/* Mobile Overlay */}

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/35 lg:hidden"
        />
      )}

      {/* Light Sidebar */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-[280px]
          flex-col border-r border-border bg-white
          transition-transform duration-300
          lg:sticky lg:top-0 lg:z-20 lg:h-screen
          lg:w-[260px] lg:shrink-0 lg:translate-x-0
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >

        {/* Organization Branding */}

        <div className="flex min-h-[90px] items-center gap-3 border-b border-border px-5">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white">
            KB
          </div>

          <div className="min-w-0">
            <h2 className="font-bengali text-base font-bold text-primary-deep">
              খালাছির বাড়ি
            </h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Development Organization
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-xl text-muted-foreground hover:bg-primary-soft lg:hidden"
          >
            ×
          </button>
        </div>

        {/* Navigation */}

        <nav
          aria-label="Dashboard navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-6"
        >
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Main Menu
          </p>

          {navigation.map((item) => {
            const isActive =
              item.href !== null && pathname === item.href;

            const classes = `
              flex min-h-[48px] w-full items-center gap-3
              rounded-xl px-3 text-sm font-medium transition-colors
              ${
                isActive
                  ? "bg-primary-soft text-primary-deep"
                  : "text-foreground hover:bg-background hover:text-primary"
              }
            `;

            const content = (
              <>
                <MenuIcon name={item.icon}/>
                <span>{item.label}</span>

                {isActive && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-primary"/>
                )}

                {!item.href && (
                  <span className="ml-auto text-[10px] text-muted-foreground">
                    Soon
                  </span>
                )}
              </>
            );

            if (!item.href) {
              return (
                <button
                  key={item.label}
                  type="button"
                  disabled
                  title="Coming soon"
                  className={`${classes} cursor-not-allowed opacity-60`}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={classes}
              >
                {content}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}

        <div className="border-t border-border p-4">

          {error && (
            <p role="alert" className="mb-3 text-xs text-error">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-error transition hover:bg-red-50 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
              <path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>
            </svg>

            {loggingOut ? "Logging out..." : "Logout"}
          </button>

          <p className="mt-4 text-center text-[10px] text-muted-foreground">
            © 2026 Khalashir Bari
          </p>
        </div>
      </aside>
    </>
  );
}
