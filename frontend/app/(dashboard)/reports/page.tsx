
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  getFinancialReport,
  type FinancialReport,
  type CategoryReport,
} from "@/lib/api/reports";

import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/components/auth/auth-context";
import DashboardHeader from "@/components/layout/dashboard-header";

const inputClass =
  "min-h-12 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-primary";

function formatMoney(value: string | null): string {
  if (value === null) return "Unavailable";

  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);

  if (!match) return "Unavailable";

  const [, sign, whole, fraction = ""] = match;

  return `${sign}৳${BigInt(whole).toLocaleString(
    "en-BD"
  )}.${fraction.padEnd(2, "0")}`;
}

function pdfMoney(value: string | null): string {
  return formatMoney(value).replace("৳", "BDT ");
}

function formatMonth(value: string): string {
  return new Date(
    `${value}-01T00:00:00Z`
  ).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Unable to load the financial report.";
}

export default function ReportsPage() {
  const user = useAuth();

  if (user.role !== "admin") {
    return (
      <div className="p-8">
        <h1 className="text-xl font-bold">
          Access Denied
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Only administrators can view financial reports.
        </p>
      </div>
    );
  }

  return <ReportsManagement />;
}

function ReportsManagement() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [query, setQuery] = useState({
    startDate: "",
    endDate: "",
    revision: 0,
  });

  const [response, setResponse] = useState<{
    key: string;
    report: FinancialReport | null;
    error: string;
  } | null>(null);

  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState("");

  const queryKey = JSON.stringify(query);

  const loading =
    response === null || response.key !== queryKey;

  const report = loading
    ? null
    : response?.report ?? null;

  const error = loading
    ? ""
    : response?.error ?? "";

  // =========================================
  // LOAD FINANCIAL REPORT
  // =========================================

  useEffect(() => {
    let cancelled = false;

    getFinancialReport({
      start_date: query.startDate || undefined,
      end_date: query.endDate || undefined,
    })
      .then((data) => {
        if (!cancelled) {
          setResponse({
            key: queryKey,
            report: data,
            error: "",
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setResponse({
            key: queryKey,
            report: null,
            error: getErrorMessage(err),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query, queryKey]);

  // =========================================
  // DATE FILTER
  // =========================================

  function handleFilter(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setActionError("");

    if (
      startDate &&
      endDate &&
      startDate > endDate
    ) {
      setActionError(
        "Start date cannot be after end date."
      );
      return;
    }

    setQuery((previous) => ({
      startDate,
      endDate,
      revision: previous.revision + 1,
    }));
  }

  function resetFilter() {
    setStartDate("");
    setEndDate("");
    setActionError("");

    setQuery((previous) => ({
      startDate: "",
      endDate: "",
      revision: previous.revision + 1,
    }));
  }

  function refreshReport() {
    setActionError("");

    setQuery((previous) => ({
      ...previous,
      revision: previous.revision + 1,
    }));
  }

  // =========================================
  // GENERATE PDF
  // =========================================

  async function downloadPdf() {
    if (!report || exporting || loading) return;

    setExporting(true);
    setActionError("");

    try {
      const { jsPDF } = await import("jspdf");

      const { default: autoTable } =
        await import("jspdf-autotable");

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth =
        doc.internal.pageSize.getWidth();

      const pageHeight =
        doc.internal.pageSize.getHeight();

      const margin = 14;

      doc.setFillColor(7, 88, 61);

      doc.rect(
        0,
        0,
        pageWidth,
        35,
        "F"
      );

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(255, 255, 255);

      doc.text(
        "Khalashir Bari Development Organization",
        margin,
        14,
        {
          maxWidth: pageWidth - margin * 2,
        }
      );

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");

      doc.text(
        "Financial Report",
        margin,
        25
      );

      doc.setTextColor(50, 65, 57);
      doc.setFontSize(10);

      const period = report.start_date
        || report.end_date
        ? `${report.start_date || "Beginning"} to ${
            report.end_date || "Present"
          }`
        : "All-time records";

      doc.text(
        `Reporting Period: ${period}`,
        margin,
        44
      );

      const generatedAt = new Date()
        .toLocaleString("en-GB", {
          timeZone: "Asia/Dhaka",
        });

      doc.text(
        `Generated: ${generatedAt} (Dhaka time)`,
        margin,
        51
      );

      // Financial summary

      autoTable(doc, {
        startY: 58,

        head: [
          ["Financial Summary", "Amount"],
        ],

        body: [
          [
            "Total Donations",
            pdfMoney(report.total_donations),
          ],
          [
            "Total Expenses",
            pdfMoney(report.total_expenses),
          ],
          [
            "Net Income (Selected Period)",
            pdfMoney(report.net_income),
          ],
          [
            "Current Balance (All Time)",
            pdfMoney(report.available_balance),
          ],
        ],

        theme: "grid",

        margin: {
          left: margin,
          right: margin,
          top: 15,
          bottom: 18,
        },

        headStyles: {
          fillColor: [7, 88, 61],
        },

        styles: {
          font: "helvetica",
          fontSize: 10,
          cellPadding: 4,
        },

        columnStyles: {
          1: { halign: "right" },
        },
      });

      function nextSection(title: string) {
        const table = (
          doc as typeof doc & {
            lastAutoTable?: {
              finalY: number;
            };
          }
        ).lastAutoTable;

        let y = (table?.finalY ?? 58) + 12;

        if (y > pageHeight - 40) {
          doc.addPage();
          y = 18;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(7, 88, 61);

        doc.text(title, margin, y);

        return y + 5;
      }

      // Monthly summary

      autoTable(doc, {
        startY: nextSection(
          "Monthly Financial Summary"
        ),

        head: [
          ["Month", "Donation", "Expense", "Net"],
        ],

        body:
          report.monthly_report.length > 0
            ? report.monthly_report.map((item) => [
                formatMonth(item.month),
                pdfMoney(item.income),
                pdfMoney(item.expense),
                pdfMoney(item.net),
              ])
            : [
                ["No records", "-", "-", "-"],
              ],

        theme: "striped",

        margin: {
          left: margin,
          right: margin,
          top: 15,
          bottom: 18,
        },

        headStyles: {
          fillColor: [7, 88, 61],
        },

        styles: {
          fontSize: 9,
          cellPadding: 3,
        },

        columnStyles: {
          1: { halign: "right" },
          2: { halign: "right" },
          3: { halign: "right" },
        },
      });

      // Category tables

      function addCategoryTable(
        title: string,
        categories: CategoryReport[]
      ) {
        autoTable(doc, {
          startY: nextSection(title),

          head: [["Category", "Amount"]],

          body:
            categories.length > 0
              ? categories.map((item) => [
                  item.code,
                  pdfMoney(item.amount),
                ])
              : [["No records", "-"]],

          theme: "striped",

          margin: {
            left: margin,
            right: margin,
            top: 15,
            bottom: 18,
          },

          headStyles: {
            fillColor: [7, 88, 61],
          },

          styles: {
            fontSize: 10,
            cellPadding: 3,
          },

          columnStyles: {
            1: { halign: "right" },
          },
        });
      }

      addCategoryTable(
        "Donation by Category",
        report.donation_categories
      );

      addCategoryTable(
        "Expense by Category",
        report.expense_categories
      );

      if (!report.accounts_configured) {
        autoTable(doc, {
          startY: nextSection(
            "Account Configuration Warning"
          ),

          body: [
            [
              "Current balance unavailable. Missing accounts: " +
                report.missing_accounts.join(", "),
            ],
          ],

          margin: {
            left: margin,
            right: margin,
            top: 15,
            bottom: 18,
          },

          styles: {
            fontSize: 9,
            textColor: [150, 50, 20],
          },
        });
      }

      // Page numbers

      const pageCount = doc.getNumberOfPages();

      for (
        let page = 1;
        page <= pageCount;
        page++
      ) {
        doc.setPage(page);

        doc.setDrawColor(220, 230, 225);

        doc.line(
          margin,
          pageHeight - 13,
          pageWidth - margin,
          pageHeight - 13
        );

        doc.setFontSize(8);
        doc.setTextColor(100, 115, 105);

        doc.text(
          "Khalashir Bari | Financial Report",
          margin,
          pageHeight - 8
        );

        doc.text(
          `Page ${page} of ${pageCount}`,
          pageWidth - margin,
          pageHeight - 8,
          { align: "right" }
        );
      }

      const filename =
        `Khalashir-Bari-Report-${
          report.start_date || "all"
        }-to-${
          report.end_date || "present"
        }.pdf`;

      doc.save(filename);

    } catch {
      setActionError(
        "Unable to generate PDF. Please try again."
      );
    } finally {
      setExporting(false);
    }
  }

  // =========================================
  // CATEGORY COMPONENT
  // =========================================

  function renderCategories(
    title: string,
    categories: CategoryReport[]
  ) {
    return (
      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">

        <div className="border-b border-border p-5">
          <h2 className="text-lg font-bold">
            {title}
          </h2>
        </div>

        {categories.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No records for this period.
          </p>
        ) : (
          <div className="divide-y divide-border">

            {categories.map((item) => (
              <div
                key={item.code}
                className="flex items-center justify-between gap-3 p-5"
              >
                <div className="min-w-0">

                  <p className="break-words text-sm font-semibold">
                    {item.name}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.code}
                  </p>

                </div>

                <p className="shrink-0 text-sm font-bold tabular-nums">
                  {formatMoney(item.amount)}
                </p>

              </div>
            ))}

          </div>
        )}

      </section>
    );
  }

  // =========================================
  // PAGE UI
  // =========================================

  return (
    <div className="min-h-screen bg-background">

      <DashboardHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">

        {/* Page heading */}

        <header className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <p className="text-sm font-semibold text-primary">
              Financial Management
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Financial Reports
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Review donations, expenses and current funds.
            </p>

          </div>

          <button
            type="button"
            onClick={downloadPdf}
            disabled={
              loading ||
              exporting ||
              !report
            }
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
          >

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" />
            </svg>

            {exporting
              ? "Generating PDF..."
              : "Download PDF"}

          </button>

        </header>

        {/* Date filter */}

        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">

          <h2 className="mb-4 text-lg font-bold">
            Reporting Period
          </h2>

          <form
            onSubmit={handleFilter}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >

            <div>

              <label
                htmlFor="startDate"
                className="mb-2 block text-sm font-semibold"
              >
                Start Date
              </label>

              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(event) =>
                  setStartDate(event.target.value)
                }
                className={inputClass}
              />

            </div>

            <div>

              <label
                htmlFor="endDate"
                className="mb-2 block text-sm font-semibold"
              >
                End Date
              </label>

              <input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(event) =>
                  setEndDate(event.target.value)
                }
                className={inputClass}
              />

            </div>

            <div className="flex flex-wrap gap-3 sm:col-span-2">

              <button
                type="submit"
                disabled={loading || exporting}
                className="min-h-12 flex-1 rounded-xl bg-primary px-5 font-semibold text-white disabled:opacity-50 sm:flex-none"
              >
                Apply Filter
              </button>

              <button
                type="button"
                onClick={resetFilter}
                disabled={loading || exporting}
                className="min-h-12 flex-1 rounded-xl border border-border px-5 font-semibold disabled:opacity-50 sm:flex-none"
              >
                All Time
              </button>

            </div>

          </form>

        </section>

        {/* Error messages */}

        {(error || actionError) && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {actionError || error}

            {error && (
              <button
                type="button"
                onClick={refreshReport}
                className="mt-3 block font-semibold underline"
              >
                Try Again
              </button>
            )}

          </div>
        )}

        {/* Loading state */}

        {loading && (
          <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
            Loading financial report...
          </div>
        )}

        {/* Financial data */}

        {report && !loading && (

          <>

            <div className="flex flex-wrap items-center justify-between gap-3">

              <p className="text-sm text-muted-foreground">

                Reporting period:{" "}

                {report.start_date || report.end_date
                  ? `${report.start_date || "Beginning"} to ${
                      report.end_date || "Present"
                    }`
                  : "All-time records"}

              </p>

              <button
                type="button"
                onClick={refreshReport}
                disabled={exporting}
                className="min-h-11 rounded-lg border border-border bg-white px-4 text-sm font-semibold disabled:opacity-50"
              >
                Refresh
              </button>

            </div>

            {!report.accounts_configured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

                Current balance is unavailable.
                Missing accounts:{" "}
                {report.missing_accounts.join(", ")}

              </div>
            )}

            {/* Summary cards */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              {[
                {
                  title: "Total Donations",
                  amount: report.total_donations,
                  icon: "↓",
                  style: "bg-green-50 text-green-700",
                  note: "Selected period",
                },
                {
                  title: "Total Expenses",
                  amount: report.total_expenses,
                  icon: "↗",
                  style: "bg-amber-50 text-amber-700",
                  note: "Selected period",
                },
                {
                  title: "Net Income",
                  amount: report.net_income,
                  icon: "↔",
                  style: "bg-blue-50 text-blue-700",
                  note: "Donation minus expense",
                },
                {
                  title: "Current Balance",
                  amount: report.available_balance,
                  icon: "৳",
                  style: "bg-primary-soft text-primary",
                  note: "All-time organization balance",
                },
              ].map((item) => (

                <article
                  key={item.title}
                  className="rounded-2xl border border-border bg-white p-5 shadow-sm"
                >

                  <div className="flex items-center justify-between gap-3">

                    <p className="text-sm font-semibold text-muted-foreground">
                      {item.title}
                    </p>

                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${item.style}`}>
                      {item.icon}
                    </div>

                  </div>

                  <p className="mt-5 break-words text-2xl font-bold tabular-nums">
                    {formatMoney(item.amount)}
                  </p>

                  <p className="mt-2 text-xs text-muted-foreground">
                    {item.note}
                  </p>

                </article>

              ))}

            </section>

            {/* Monthly summary */}

            <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">

              <div className="border-b border-border p-5">

                <h2 className="text-lg font-bold">
                  Monthly Financial Summary
                </h2>

                <p className="mt-1 text-xs text-muted-foreground">
                  Month-wise donation and expense totals.
                </p>

              </div>

              {report.monthly_report.length === 0 ? (

                <p className="p-8 text-center text-sm text-muted-foreground">
                  No monthly records available.
                </p>

              ) : (

                <>

                  {/* Desktop table */}

                  <div className="hidden overflow-x-auto md:block">

                    <table className="w-full text-sm">

                      <thead className="bg-background text-left">

                        <tr>
                          <th className="p-4">Month</th>
                          <th className="p-4 text-right">Donation</th>
                          <th className="p-4 text-right">Expense</th>
                          <th className="p-4 text-right">Net Income</th>
                        </tr>

                      </thead>

                      <tbody className="divide-y divide-border">

                        {report.monthly_report.map((item) => (

                          <tr key={item.month}>

                            <td className="p-4 font-semibold">
                              {formatMonth(item.month)}
                            </td>

                            <td className="p-4 text-right text-green-700">
                              {formatMoney(item.income)}
                            </td>

                            <td className="p-4 text-right">
                              {formatMoney(item.expense)}
                            </td>

                            <td className="p-4 text-right font-bold">
                              {formatMoney(item.net)}
                            </td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                  {/* Mobile cards */}

                  <div className="divide-y divide-border md:hidden">

                    {report.monthly_report.map((item) => (

                      <article
                        key={item.month}
                        className="space-y-3 p-5"
                      >

                        <h3 className="font-bold">
                          {formatMonth(item.month)}
                        </h3>

                        <div className="flex justify-between gap-3 text-sm">

                          <span className="text-muted-foreground">
                            Donation
                          </span>

                          <span className="font-semibold text-green-700">
                            {formatMoney(item.income)}
                          </span>

                        </div>

                        <div className="flex justify-between gap-3 text-sm">

                          <span className="text-muted-foreground">
                            Expense
                          </span>

                          <span className="font-semibold">
                            {formatMoney(item.expense)}
                          </span>

                        </div>

                        <div className="flex justify-between gap-3 border-t border-border pt-3 text-sm">

                          <span className="font-semibold">
                            Net Income
                          </span>

                          <span className="font-bold">
                            {formatMoney(item.net)}
                          </span>

                        </div>

                      </article>

                    ))}

                  </div>

                </>

              )}

            </section>

            {/* Category reports */}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

              {renderCategories(
                "Donation by Category",
                report.donation_categories
              )}

              {renderCategories(
                "Expense by Category",
                report.expense_categories
              )}

            </div>

            {/* Bottom PDF button for mobile */}

            <button
              type="button"
              onClick={downloadPdf}
              disabled={exporting}
              className="min-h-12 w-full rounded-xl bg-primary px-5 py-3 font-semibold text-white disabled:opacity-50 md:hidden"
            >

              {exporting
                ? "Generating PDF..."
                : "Download Financial Report (PDF)"}

            </button>

            <p className="text-center text-xs leading-6 text-muted-foreground">
              Reports include posted ledger transactions only.
              Current balance represents all-time organization funds.
            </p>

          </>

        )}

      </main>

    </div>
  );
}
