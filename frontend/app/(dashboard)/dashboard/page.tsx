
"use client";

import DashboardHeader from "@/components/layout/dashboard-header";
import { useAuth } from "@/components/auth/auth-context";

const statistics = [
  {
    title: "Total Donations",
    description: "Total recorded contributions",
    icon: "↓",
    accent: "bg-emerald-50 text-emerald-700",
    status: "Awaiting records",
  },
  {
    title: "Total Expenses",
    description: "Total organizational expenditure",
    icon: "↗",
    accent: "bg-amber-50 text-amber-700",
    status: "Awaiting records",
  },
  {
    title: "Available Balance",
    description: "Current organizational funds",
    icon: "৳",
    accent: "bg-blue-50 text-blue-700",
    status: "Awaiting records",
  },
  {
    title: "Active Projects",
    description: "Ongoing development initiatives",
    icon: "⌂",
    accent: "bg-violet-50 text-violet-700",
    status: "Awaiting records",
  },
];

export default function DashboardPage() {
  const user = useAuth();

  const firstName =
    user.full_name.trim().split(/\s+/)[0] || "Admin";

  return (
    <div className="min-h-screen bg-[#f7f9f8]">

      <DashboardHeader />

      <div className="mx-auto w-full max-w-[1600px] space-y-7 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {/* Welcome Banner */}

        <section className="relative overflow-hidden rounded-2xl bg-[#07583d] px-5 py-7 text-white shadow-sm sm:px-8 sm:py-9">

          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/[0.06]" />

          <div className="pointer-events-none absolute -bottom-24 right-28 h-52 w-52 rounded-full border-[25px] border-white/[0.05]" />

          <div className="relative z-10 max-w-2xl">

            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-emerald-100/75">
              Organization Administration
            </p>

            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              Welcome back, {firstName}!
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
              Manage your organization&apos;s activities,
              financial records and community development
              initiatives from one place.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-emerald-50">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              Administrator Workspace
            </div>

          </div>
        </section>

        {/* Statistics */}

        <section>

          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">

            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#18392c] sm:text-xl">
                Organization Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                A snapshot of your organization&apos;s records.
              </p>
            </div>

            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
              Data integration pending
            </span>

          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {statistics.map((item) => (
              <article
                key={item.title}
                className="group rounded-2xl border border-[#e8eeea] bg-white p-5 shadow-[0_2px_10px_rgba(20,50,35,0.025)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cbded2] hover:shadow-md"
              >

                <div className="flex items-start justify-between gap-3">

                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#294638]">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {item.description}
                    </p>
                  </div>

                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${item.accent}`}>
                    {item.icon}
                  </div>

                </div>

                <div className="mt-7 border-t border-[#f0f3f1] pt-4">

                  <p className="text-sm font-semibold text-slate-400">
                    Not available yet
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    {item.status}
                  </p>

                </div>

              </article>
            ))}

          </div>
        </section>

        {/* Main Dashboard Grid */}

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">

          {/* Financial Overview */}

          <div className="rounded-2xl border border-[#e8eeea] bg-white xl:col-span-3">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1ee] px-5 py-5 sm:px-6">

              <div>
                <h2 className="text-base font-bold text-[#18392c]">
                  Financial Overview
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Donation and expenditure summary
                </p>
              </div>

              <span className="rounded-lg bg-[#f1f6f3] px-3 py-1.5 text-[11px] font-semibold text-[#52715f]">
                All records
              </span>

            </div>

            <div className="flex min-h-[245px] flex-col items-center justify-center px-5 py-8 text-center">

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf6f0] text-2xl text-[#16834d]">
                ৳
              </div>

              <h3 className="mt-4 text-sm font-bold text-[#294638]">
                Financial data will appear here
              </h3>

              <p className="mt-2 max-w-sm text-xs leading-6 text-slate-500">
                Donation and expense records will be
                displayed in this section once the
                financial management module is connected.
              </p>

              <span className="mt-4 rounded-full border border-[#e5ece7] px-3 py-1 text-[10px] font-medium text-slate-400">
                Waiting for financial records
              </span>

            </div>

          </div>

          {/* Organization Information */}

          <div className="rounded-2xl border border-[#e8eeea] bg-white xl:col-span-2">

            <div className="border-b border-[#edf1ee] px-5 py-5 sm:px-6">

              <h2 className="text-base font-bold text-[#18392c]">
                Organization Information
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Your organization&apos;s workspace
              </p>

            </div>

            <div className="space-y-5 p-5 sm:p-6">

              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ee] text-sm font-bold text-[#07583d]">
                  KB
                </div>

                <div className="min-w-0">
                  <h3 className="font-bengali text-sm font-bold text-[#18392c]">
                    খালাছির বাড়ি
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Development Organization
                  </p>
                </div>

              </div>

              <div className="border-t border-[#edf1ee]" />

              <div className="space-y-4">

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Current account
                  </span>

                  <span className="text-xs font-semibold text-[#294638]">
                    {user.username}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Account role
                  </span>

                  <span className="rounded-full bg-[#edf6f0] px-3 py-1 text-[11px] font-semibold capitalize text-[#167348]">
                    {user.role}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Account status
                  </span>

                  <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {user.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

              </div>

            </div>

          </div>

        </section>

        {/* Recent Activities */}

        <section className="overflow-hidden rounded-2xl border border-[#e8eeea] bg-white">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1ee] px-5 py-5 sm:px-6">

            <div>
              <h2 className="text-base font-bold text-[#18392c]">
                Recent Activities
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Latest organizational updates
              </p>
            </div>

            <span className="text-[11px] font-medium text-slate-400">
              Activity Log
            </span>

          </div>

          <div className="flex min-h-[190px] flex-col items-center justify-center px-5 py-8 text-center">

            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f6f3] text-xl text-[#16834d]">
              ↗
            </div>

            <h3 className="mt-4 text-sm font-bold text-[#294638]">
              No activities recorded yet
            </h3>

            <p className="mt-2 max-w-sm text-xs leading-6 text-slate-500">
              Organizational activities will appear here
              when records become available.
            </p>

          </div>

        </section>

        {/* Financial Transparency */}

        <section className="rounded-2xl border border-[#dcebe1] bg-[#eff7f1] p-5 sm:p-6">

          <div className="flex items-start gap-4">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-lg text-[#16834d] shadow-sm">
              ✓
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#17583c]">
                Commitment to Financial Transparency
              </h2>

              <p className="mt-2 text-xs leading-6 text-[#557363] sm:text-sm">
                Khalashir Bari is committed to maintaining
                transparent organizational and financial
                records. Financial information will be
                presented using verified records to support
                accountability and public trust.
              </p>
            </div>

          </div>

        </section>

        {/* Footer */}

        <footer className="border-t border-[#e6ece8] py-5 text-center">

          <p className="text-[11px] text-slate-400">
            © 2026 Khalashir Bari Development Organization.
            All rights reserved.
          </p>

        </footer>

      </div>
    </div>
  );
}
