
"use client";

import { useAuth } from "@/components/auth/auth-context";

export default function DashboardHeader() {
  const user = useAuth();

  const initials = user.full_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <header className="flex min-h-[76px] items-center justify-between gap-3 border-b border-border bg-white px-4 sm:px-6 lg:px-8">

      <div className="min-w-0">
        <h1 className="truncate text-lg font-bold tracking-tight text-[#15382B] sm:text-xl">
          Dashboard Overview
        </h1>

        <p className="mt-1 text-xs text-muted-foreground">
          Organization Administration
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-3">

        <div className="hidden text-right sm:block">
          <p className="max-w-40 truncate text-sm font-semibold text-[#15382B]">
            {user.full_name}
          </p>

          <p className="mt-0.5 text-xs capitalize text-muted-foreground">
            {user.role}
          </p>
        </div>

        <div
          title={user.full_name}
          aria-label={`Logged in as ${user.full_name}`}
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#d5eadf] bg-[#eaf5ee] text-sm font-bold text-[#07583D] sm:h-11 sm:w-11"
        >
          {initials || "U"}
        </div>

      </div>

    </header>
  );
}
