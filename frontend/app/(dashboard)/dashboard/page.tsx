
"use client";

import { useEffect, useState } from "react";

import DashboardHeader from "@/components/layout/dashboard-header";
import { useAuth } from "@/components/auth/auth-context";
import { apiRequest } from "@/lib/api/client";
import {
  getDashboardActivities,
  type DashboardActivity,
} from "@/lib/api/dashboard";

interface DashboardSummary {
  currency: string;

  donations: {
    total_count: number;
    total_amount: string;
    verified_count: number;
    verified_amount: string;
    pending_count: number;
    pending_amount: string;
    rejected_count: number;
    rejected_amount: string;
  };

  expenses: {
    total_amount: string;
    account_count: number;
  };

  organization_balance: {
    cash: string;
    mobile: string;
    bank: string;
    total_available: string;
  };

  accounts_configured: boolean;
  missing_accounts: string[];
}

const INITIAL_SUMMARY: DashboardSummary = {
  currency: "BDT",

  donations: {
    total_count: 0,
    total_amount: "0.00",
    verified_count: 0,
    verified_amount: "0.00",
    pending_count: 0,
    pending_amount: "0.00",
    rejected_count: 0,
    rejected_amount: "0.00",
  },

  expenses: {
    total_amount: "0.00",
    account_count: 0,
  },

  organization_balance: {
    cash: "0.00",
    mobile: "0.00",
    bank: "0.00",
    total_available: "0.00",
  },

  accounts_configured: false,
  missing_accounts: [],
};

function formatMoney(value: string | number): string {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "—";
  }

  return `৳${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DashboardPage() {
  const user = useAuth();

  const [summary, setSummary] =
    useState<DashboardSummary>(INITIAL_SUMMARY);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [activities, setActivities] = useState<DashboardActivity[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");
  const [activitiesRetryCount, setActivitiesRetryCount] = useState(0);

  const firstName =
    user.full_name.trim().split(/\s+/)[0] || "Admin";

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const data = await apiRequest<DashboardSummary>(
          "/api/v1/dashboard/summary",
          {
            method: "GET",
          },
        );

        if (active) {
          setSummary(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard information.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [retryCount]);

  useEffect(() => {
    let active = true;

    async function loadActivities() {
      setActivitiesLoading(true);
      setActivitiesError("");

      try {
        const response = await getDashboardActivities(10);

        if (active) {
          setActivities(response.items);
        }
      } catch (err) {
        if (active) {
          setActivitiesError(
            err instanceof Error
              ? err.message
              : "Unable to load recent activities.",
          );
        }
      } finally {
        if (active) {
          setActivitiesLoading(false);
        }
      }
    }

    loadActivities();

    return () => {
      active = false;
    };
  }, [activitiesRetryCount]);

  const statistics = [
    {
      title: "Total Donations",
      description: "Verified contributions",
      icon: "↓",
      accent: "bg-emerald-50 text-emerald-700",
      value: error
        ? "Unavailable"
        : formatMoney(summary.donations.verified_amount),
      status: error
        ? "Count unavailable"
        : `${summary.donations.verified_count} verified donations`,
    },
    {
      title: "Total Expenses",
      description: "Posted organizational expenditure",
      icon: "↗",
      accent: "bg-amber-50 text-amber-700",
      value: error
        ? "Unavailable"
        : formatMoney(summary.expenses.total_amount),
      status: "Posted ledger transactions",
    },
    {
      title: "Available Balance",
      description: "Current organizational funds",
      icon: "৳",
      accent: "bg-blue-50 text-blue-700",
      value: error
        ? "Unavailable"
        : summary.accounts_configured
          ? formatMoney(summary.organization_balance.total_available)
          : "Incomplete setup",
      status: summary.accounts_configured
        ? "Cash + Mobile + Bank"
        : "Requires account configuration",
    },
    {
      title: "Active Projects",
      description: "Ongoing development initiatives",
      icon: "⌂",
      accent: "bg-violet-50 text-violet-700",
      value: "—",
      status: "Project integration pending",
    },
  ];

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

            <div className="flex items-center gap-2">

              <span
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                  loading
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : error
                      ? "border-red-200 bg-red-50 text-red-700"
                      : summary.accounts_configured
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {loading
                  ? "Loading financial data"
                  : error
                    ? "Connection error"
                    : summary.accounts_configured
                      ? "Financial data connected"
                      : "Account configuration incomplete"}
              </span>

              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                disabled={loading}
                aria-label="Refresh dashboard"
                className="rounded-lg border border-[#e5ece7] bg-white px-3 py-1.5 text-xs font-semibold text-[#294638] transition hover:bg-[#f1f6f3] disabled:opacity-50"
              >
                Refresh
              </button>

            </div>

          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
            >
              <p className="text-sm text-red-700">
                {error}
              </p>

              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-200"
              >
                Try Again
              </button>
            </div>
          )}

          {!loading &&
            !error &&
            !summary.accounts_configured && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-800">
                  Financial accounts need attention.
                </p>

                <p className="mt-1 text-xs text-amber-700">
                  Missing accounts:{" "}
                  {summary.missing_accounts.join(", ") || "Unknown"}. The total available balance is hidden until all required accounts are configured.
                </p>
              </div>
            )}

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

                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${item.accent}`}
                  >
                    {item.icon}
                  </div>

                </div>

                <div className="mt-7 border-t border-[#f0f3f1] pt-4">

                  <p className="text-xl font-bold tracking-tight text-[#18392c]">
                    {loading ? "Loading..." : item.value}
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
                  Organization account balances
                </p>
              </div>

              <span className="rounded-lg bg-[#f1f6f3] px-3 py-1.5 text-[11px] font-semibold text-[#52715f]">
                BDT
              </span>

            </div>

            <div className="space-y-5 p-5 sm:p-6">

              {/* Account Balances */}

              {[
                {
                  name: "Cash Balance",
                  code: "ORG-CASH",
                  value: summary.organization_balance.cash,
                  icon: "৳",
                },
                {
                  name: "Mobile Banking",
                  code: "ORG-MOBILE",
                  value: summary.organization_balance.mobile,
                  icon: "▣",
                },
                {
                  name: "Bank Balance",
                  code: "ORG-BANK",
                  value: summary.organization_balance.bank,
                  icon: "▤",
                },
              ].map((account) => (
                <div
                  key={account.name}
                  className="flex items-center justify-between gap-4"
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf6f0] font-bold text-[#16834d]">
                      {account.icon}
                    </div>

                    <span className="text-sm font-medium text-[#294638]">
                      {account.name}
                    </span>

                  </div>

                  <span className="text-sm font-bold tabular-nums text-[#18392c]">
                    {loading
                      ? "Loading..."
                      : error
                        ? "Unavailable"
                        : summary.missing_accounts.includes(account.code)
                          ? "Not configured"
                          : formatMoney(account.value)}
                  </span>

                </div>
              ))}

              <div className="border-t border-[#edf1ee]" />

              {/* Total Balance */}

              <div className="rounded-xl bg-[#eff7f1] p-4">

                <div className="flex items-center justify-between gap-3">

                  <span className="text-sm font-semibold text-[#17583c]">
                    Total Available Balance
                  </span>

                  <span className="text-lg font-bold tabular-nums text-[#07583d]">
                    {loading
                      ? "Loading..."
                      : error
                        ? "Unavailable"
                        : summary.accounts_configured
                          ? formatMoney(summary.organization_balance.total_available)
                          : "Incomplete setup"}
                  </span>

                </div>

                <p className="mt-2 text-[11px] leading-5 text-[#557363]">
                  Calculated from posted transactions in
                  organization cash, mobile banking and bank
                  accounts.
                </p>

              </div>

              {/* Donation Status */}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">

                  <p className="text-xs font-medium text-amber-700">
                    Pending Donations
                  </p>

                  <p className="mt-2 text-lg font-bold text-amber-900">
                    {loading
                      ? "Loading..."
                      : error
                        ? "Unavailable"
                        : formatMoney(summary.donations.pending_amount)}
                  </p>

                  <p className="mt-1 text-[11px] text-amber-700">
                    {loading
                      ? "Loading donation count..."
                      : error
                        ? "Count unavailable"
                        : `${summary.donations.pending_count} awaiting verification`}
                  </p>

                </div>

                <div className="rounded-xl border border-red-100 bg-red-50 p-4">

                  <p className="text-xs font-medium text-red-700">
                    Rejected Donations
                  </p>

                  <p className="mt-2 text-lg font-bold text-red-900">
                    {loading
                      ? "Loading..."
                      : error
                        ? "Unavailable"
                        : formatMoney(summary.donations.rejected_amount)}
                  </p>

                  <p className="mt-1 text-[11px] text-red-700">
                    {loading
                      ? "Loading donation count..."
                      : error
                        ? "Count unavailable"
                        : `${summary.donations.rejected_count} rejected records`}
                  </p>

                </div>

              </div>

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

              <div className="border-t border-[#edf1ee]" />

              <div className="rounded-xl bg-[#f5f8f6] p-4">

                <p className="text-xs font-semibold text-[#294638]">
                  Financial Records
                </p>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  {loading
                    ? "Checking financial records..."
                    : error
                      ? "Financial information is currently unavailable."
                      : summary.accounts_configured
                        ? "Organization financial accounts are connected."
                        : "Some financial accounts require configuration."}
                </p>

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

            <button
              type="button"
              onClick={() =>
                setActivitiesRetryCount((count) => count + 1)
              }
              disabled={activitiesLoading}
              className="rounded-lg border border-[#e5ece7] bg-white px-3 py-1.5 text-xs font-semibold text-[#294638] transition hover:bg-[#f1f6f3] disabled:opacity-50"
            >
              {activitiesLoading ? "Loading..." : "Refresh activities"}
            </button>

          </div>

          <div className="divide-y divide-[#edf1ee]">

            {activitiesLoading && (
              <div className="p-8 text-center text-sm text-slate-500">
                Loading recent activities...
              </div>
            )}

            {!activitiesLoading && activitiesError && (
              <div className="p-8 text-center">
                <p role="alert" className="text-sm text-red-600">
                  {activitiesError}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setActivitiesRetryCount((count) => count + 1)
                  }
                  className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Try Again
                </button>
              </div>
            )}

            {!activitiesLoading &&
              !activitiesError &&
              activities.length === 0 && (
                <div className="p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f6f3] text-xl text-[#16834d]">
                    ↗
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#294638]">
                    No activities yet
                  </h3>
                  <p className="mt-2 text-xs text-slate-500">
                    New donation and expense activities will appear here.
                  </p>
                </div>
              )}

            {!activitiesLoading &&
              !activitiesError &&
              activities.map((activity) => {
                const isDonation = activity.type === "donation";
                const isRejected = activity.action === "rejected";
                const isVoided = activity.action === "voided";
                const isExpense = activity.type === "expense";

                const icon = isDonation
                  ? isRejected || isVoided ? "✕" : "♥"
                  : isExpense ? "↗" : "↔";

                const iconStyle = isDonation
                  ? isRejected || isVoided
                    ? "bg-red-50 text-red-700"
                    : "bg-emerald-50 text-emerald-700"
                  : isExpense
                    ? "bg-amber-50 text-amber-700"
                    : "bg-blue-50 text-blue-700";

                const statusStyle = isRejected || isVoided
                  ? "bg-red-50 text-red-700"
                  : activity.status === "posted" ||
                    activity.action === "verified"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600";

                const parsedDate = new Date(activity.date);
                const dateLabel = Number.isNaN(parsedDate.getTime())
                  ? activity.date
                  : parsedDate.toLocaleString("en-GB", {
                      timeZone: "Asia/Dhaka",
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                return (
                  <div
                    key={`${activity.type}-${activity.id}`}
                    className="flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-[#fafcfb] sm:px-6"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold ${iconStyle}`}
                    >
                      {icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#294638]">
                          {activity.title}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusStyle}`}
                        >
                          {activity.status}
                        </span>
                      </div>

                      <p className="mt-1 break-words text-xs text-slate-500">
                        {activity.description}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {dateLabel}
                      </p>

                      {activity.reason && (
                        <p className="mt-1 text-xs text-slate-500">
                          Reason: {activity.reason}
                        </p>
                      )}

                      {activity.reference_number && (
                        <p className="mt-1 text-[10px] text-slate-400">
                          Reference: {activity.reference_number}
                        </p>
                      )}
                    </div>

                    {activity.amount !== null && (
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          isRejected || isVoided
                            ? "text-red-600"
                            : isExpense
                              ? "text-amber-700"
                              : "text-emerald-700"
                        }`}
                      >
                        ৳{Number(activity.amount).toLocaleString("en-BD", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    )}
                  </div>
                );
              })}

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
                records. Financial information is presented
                using verified donations and posted expenses
                to support accountability and public trust.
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
