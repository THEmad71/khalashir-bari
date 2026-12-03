"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";

import {
  createDonation,
  getDonations,
  getDonationSummary,
  verifyDonation,
  rejectDonation,
} from "@/lib/api/donations";

import { getCurrentUser } from "@/lib/api/auth";

import type {
  Donation,
  DonationCreate,
  DonationCategory,
  DonationSummary,
  PaymentMethod,
  VerificationStatus,
} from "@/types/donation";


// =========================================
// Configuration
// =========================================

const PAGE_SIZE = 10;

const categories: {
  value: DonationCategory;
  label: string;
}[] = [
  { value: "general", label: "সাধারণ তহবিল" },
  { value: "education", label: "শিক্ষা" },
  { value: "health", label: "চিকিৎসা" },
  { value: "relief", label: "ত্রাণ সহায়তা" },
  {
    value: "community_development",
    label: "এলাকার উন্নয়ন",
  },
  { value: "other", label: "অন্যান্য" },
];

const paymentMethods: {
  value: PaymentMethod;
  label: string;
}[] = [
  { value: "cash", label: "Cash" },
  {
    value: "mobile_banking",
    label: "Mobile Banking",
  },
  {
    value: "bank_transfer",
    label: "Bank Transfer",
  },
  { value: "other", label: "Other" },
];

const initialForm = {
  donorName: "",
  donorPhone: "",
  amount: "",
  category: "general" as DonationCategory,
  paymentMethod: "cash" as PaymentMethod,
  transactionId: "",
  notes: "",
  isAnonymous: false,
  publishDonorName: false,
};

type DonationForm = typeof initialForm;

type StatusFilter = VerificationStatus | "all";

interface DonationQuery {
  page: number;
  search: string;
  status: StatusFilter;
  revision: number;
}

interface DonationData {
  queryKey: string;
  donations: Donation[];
  summary: DonationSummary | null;
  total: number;
  error: string;
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-border bg-background px-4 py-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

const labelClass =
  "mb-2 block text-sm font-semibold text-foreground";


// =========================================
// Formatting Helpers
// =========================================

function formatMoney(value: string): string {
  const [whole, decimal = "00"] = value.split(".");

  const formattedWhole = whole.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ",",
  );

  return `৳ ${formattedWhole}.${decimal.padEnd(2, "0")}`;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

function getCategoryLabel(
  value: DonationCategory,
): string {
  return (
    categories.find(
      (item) => item.value === value,
    )?.label || value
  );
}

function getPaymentLabel(
  value: PaymentMethod,
): string {
  return (
    paymentMethods.find(
      (item) => item.value === value,
    )?.label || value
  );
}


// =========================================
// Error Handling
// =========================================

function getErrorMessage(
  error: unknown,
): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 0:
        return (
          "Unable to connect to the server. " +
          "Please check your connection."
        );

      case 401:
        return (
          "Your session has expired. " +
          "Please sign in again."
        );

      case 403:
        return (
          "Security verification failed. " +
          "Please try again."
        );

      case 409:
        return error.message;

      case 422:
        return "Please check the donation information.";

      case 503:
        return (
          "The financial service is currently unavailable."
        );

      default:
        return error.message;
    }
  }

  return "Something went wrong. Please try again.";
}


// =========================================
// Donation Status Badge
// =========================================

function StatusBadge({
  donation,
}: {
  donation: Donation;
}) {
  if (donation.is_voided) {
    return (
      <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
        Voided
      </span>
    );
  }

  const styles: Record<
    VerificationStatus,
    string
  > = {
    pending: "bg-amber-50 text-amber-800",
    verified: "bg-green-50 text-green-800",
    rejected: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[donation.verification_status]
      }`}
    >
      {donation.verification_status}
    </span>
  );
}


// =========================================
// Main Donation Page
// =========================================

export default function DonationsPage() {
  const [isAdmin, setIsAdmin] = useState(false);
const [processingDonationId, setProcessingDonationId] =
  useState<string | null>(null);

  // Donation form states

  const [form, setForm] =
    useState<DonationForm>(initialForm);

  const [preview, setPreview] =
    useState<DonationCreate | null>(null);

  // Submission states

  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [
    submissionUncertain,
    setSubmissionUncertain,
  ] = useState(false);

  // Search and pagination states

  const [search, setSearch] = useState("");

  const [query, setQuery] =
    useState<DonationQuery>({
      page: 1,
      search: "",
      status: "all",
      revision: 0,
    });

  // Server response state

  const [data, setData] =
    useState<DonationData | null>(null);

  const {
    page,
    search: activeSearch,
    status: statusFilter,
    revision,
  } = query;

  const queryKey = JSON.stringify([
    page,
    activeSearch,
    statusFilter,
    revision,
  ]);

  // Loading is derived from the current request.
  // No synchronous setState inside useEffect.

  const loading =
    data === null ||
    data.queryKey !== queryKey;

  const currentData = loading ? null : data;

  const donations =
    currentData?.donations ?? [];

  const summary =
    currentData?.summary ?? null;

  const total =
    currentData?.total ?? 0;

  const listError =
    currentData?.error ?? "";

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE),
  );


  // =========================================
  // Load Current User Role
  // =========================================

  useEffect(() => {
    let cancelled = false;

    getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          setIsAdmin(user.role === "admin");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsAdmin(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);


  // =========================================
  // Fetch Donation Records
  // =========================================

  useEffect(() => {
    let cancelled = false;

    const request = Promise.all([
      getDonations({
        page,
        page_size: PAGE_SIZE,
        search: activeSearch || undefined,
        verification_status:
          statusFilter === "all"
            ? undefined
            : statusFilter,
      }),

      getDonationSummary(),
    ]);

    request
      .then(([records, statistics]) => {
        if (cancelled) return;

        setData({
          queryKey,
          donations: records.items,
          summary: statistics,
          total: records.total,
          error: "",
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        setData({
          queryKey,
          donations: [],
          summary: null,
          total: 0,
          error: getErrorMessage(err),
        });
      });

    return () => {
      cancelled = true;
    };

  }, [
    page,
    activeSearch,
    statusFilter,
    queryKey,
  ]);


  // =========================================
  // Refresh Records
  // =========================================

  function refreshData() {
    setQuery((previous) => ({
      ...previous,
      revision: previous.revision + 1,
    }));
  }


  // =========================================
  // Admin Donation Verification
  // =========================================

  async function handleVerifyDonation(donation: Donation) {
    if (
      !isAdmin ||
      processingDonationId !== null ||
      donation.verification_status !== "pending" ||
      donation.is_voided
    ) {
      return;
    }

    if (donation.payment_method !== "cash") {
      setError("Only cash donations can currently be verified.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm that ৳${donation.amount} has actually been received? ` +
      "This will post the donation directly to Organization Cash."
    );

    if (!confirmed) return;

    setProcessingDonationId(donation.id);
    setError("");
    setSuccess("");

    try {
      const verified = await verifyDonation(donation.id);

      setSuccess(
        `Donation ${verified.receipt_number} verified successfully. ` +
        `${formatMoney(verified.amount)} posted to Organization Cash.`
      );

      refreshData();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setProcessingDonationId(null);
    }
  }

  async function handleRejectDonation(donation: Donation) {
    if (
      !isAdmin ||
      processingDonationId !== null ||
      donation.verification_status !== "pending" ||
      donation.is_voided
    ) {
      return;
    }

    const reason = window.prompt(
      "Enter the reason for rejecting this donation (at least 5 characters):"
    );

    if (reason === null) return;

    if (reason.trim().length < 5) {
      setError("Please provide a rejection reason of at least 5 characters.");
      return;
    }

    setProcessingDonationId(donation.id);
    setError("");
    setSuccess("");

    try {
      const rejected = await rejectDonation(
        donation.id,
        reason.trim()
      );

      setSuccess(
        `Donation ${rejected.receipt_number} rejected successfully.`
      );

      refreshData();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setProcessingDonationId(null);
    }
  }


  // =========================================
  // Form Field Updates
  // =========================================

  function updateField<
    K extends keyof DonationForm,
  >(
    field: K,
    value: DonationForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setPreview(null);
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setForm(initialForm);
    setPreview(null);
    setError("");
    setSuccess("");
  }

  function handleAnonymousChange(
    checked: boolean,
  ) {
    setForm((previous) => ({
      ...previous,
      isAnonymous: checked,
      publishDonorName: false,
      donorName: checked
        ? ""
        : previous.donorName,
      donorPhone: checked
        ? ""
        : previous.donorPhone,
    }));

    setPreview(null);
    setError("");
    setSuccess("");
  }

  function handlePaymentChange(
    method: PaymentMethod,
  ) {
    setForm((previous) => ({
      ...previous,
      paymentMethod: method,
      transactionId: "",
    }));

    setPreview(null);
    setError("");
    setSuccess("");
  }


  // =========================================
  // Preview Donation
  // =========================================

  function handlePreview(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      savingRef.current ||
      submissionUncertain
    ) {
      return;
    }

    setError("");
    setSuccess("");
    setPreview(null);

    const donorName = form.isAnonymous
      ? "Anonymous"
      : form.donorName.trim();

    const amount = form.amount.trim();

    if (donorName.length < 2) {
      setError(
        "Please enter a valid donor name.",
      );
      return;
    }

    if (
      !/^\d{1,12}(\.\d{1,2})?$/.test(amount) ||
      !/[1-9]/.test(amount)
    ) {
      setError(
        "Please enter a valid donation amount.",
      );
      return;
    }

    if (
      form.paymentMethod !== "cash" &&
      !form.transactionId.trim()
    ) {
      setError(
        "Transaction reference is required.",
      );
      return;
    }

    const normalizedAmount =
      amount.includes(".")
        ? amount
        : `${amount}.00`;

    const payload: DonationCreate = {
      donor_name: donorName,

      donor_phone: form.isAnonymous
        ? null
        : form.donorPhone.trim() || null,

      is_anonymous: form.isAnonymous,

      publish_donor_name:
        !form.isAnonymous &&
        form.publishDonorName,

      amount: normalizedAmount,

      category: form.category,

      payment_method: form.paymentMethod,

      transaction_id:
        form.paymentMethod === "cash"
          ? null
          : form.transactionId
              .trim()
              .toUpperCase(),

      donation_date:
        new Date().toISOString(),

      notes: form.notes.trim() || null,
    };

    setPreview(payload);
  }


  // =========================================
  // Save Donation
  // =========================================

  async function handleSave() {
    if (
      !preview ||
      savingRef.current ||
      submissionUncertain
    ) {
      return;
    }

    savingRef.current = true;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const saved =
        await createDonation(preview);

      setForm(initialForm);
      setPreview(null);

      setSuccess(
        `Donation recorded successfully. ` +
          `Reference: ${saved.receipt_number}. ` +
          `Status: ${saved.verification_status}.`,
      );

      setSearch("");

      // Reset filters and refresh data.

      setQuery((previous) => ({
        page: 1,
        search: "",
        status: "all",
        revision: previous.revision + 1,
      }));

    } catch (err: unknown) {
      const uncertain =
        !(err instanceof ApiError) ||
        err.status === 0 ||
        err.status >= 500;

      if (uncertain) {
        setSubmissionUncertain(true);

        setError(
          "Submission could not be confirmed. " +
            "Refresh the records and check whether " +
            "the donation was already saved.",
        );
      } else {
        setError(getErrorMessage(err));
      }

    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }


  // =========================================
  // Search
  // =========================================

  function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setQuery((previous) => ({
      ...previous,
      page: 1,
      search: search.trim(),
      revision: previous.revision + 1,
    }));
  }

  function clearSearch() {
    setSearch("");

    setQuery((previous) => ({
      ...previous,
      page: 1,
      search: "",
      status: "all",
      revision: previous.revision + 1,
    }));
  }


  // =========================================
  // Status Filter
  // =========================================

  function handleStatusChange(
    status: StatusFilter,
  ) {
    setQuery((previous) => ({
      ...previous,
      page: 1,
      status,
      revision: previous.revision + 1,
    }));
  }


  // =========================================
  // Pagination
  // =========================================

  function changePage(nextPage: number) {
    if (
      nextPage < 1 ||
      nextPage > totalPages ||
      loading
    ) {
      return;
    }

    setQuery((previous) => ({
      ...previous,
      page: nextPage,
      revision: previous.revision + 1,
    }));
  }


  // =========================================
  // Summary Cards
  // =========================================

  const statistics = [
    {
      label: "Recorded Donations",

      value: summary
        ? String(
            summary.pending_count +
              summary.verified_count +
              summary.rejected_count,
          )
        : "—",

      description: "Active donation records",

      icon: "records",
    },

    {
      label: "Verified Collection",

      value: summary
        ? formatMoney(
            summary.verified_amount,
          )
        : "—",

      description: "Confirmed income",

      icon: "verified",
    },

    {
      label: "Pending Verification",

      value: summary
        ? formatMoney(
            summary.pending_amount,
          )
        : "—",

      description: summary
        ? `${summary.pending_count} pending records`
        : "Awaiting confirmation",

      icon: "pending",
    },
  ];


  // =========================================
  // Page UI
  // =========================================

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

      {/* Page Header */}

      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="mb-2 text-sm font-semibold text-primary">
            Financial Management
          </p>

          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            Donation Management
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Record, monitor and manage organization donations.
          </p>

        </div>

        <button
          type="button"
          onClick={refreshData}
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-semibold transition hover:bg-background disabled:opacity-60"
        >

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
            className={`h-4 w-4 ${
              loading ? "animate-spin" : ""
            }`}
          >
            <path d="M20 7v5h-5" />
            <path d="M4 17v-5h5" />
            <path d="M6 7a8 8 0 0 1 13-1l1 6" />
            <path d="M18 17a8 8 0 0 1-13 1l-1-6" />
          </svg>

          {loading ? "Loading..." : "Refresh"}

        </button>

      </header>


      {/* Financial Summary */}

      <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {statistics.map((item) => (
          <article
            key={item.label}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:shadow-md"
          >

            <div className="flex items-start justify-between gap-3">

              <p className="text-sm font-medium text-muted-foreground">
                {item.label}
              </p>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

                {item.icon === "records" ? (

                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <rect
                      x="5"
                      y="3"
                      width="14"
                      height="18"
                      rx="2"
                    />
                    <path d="M9 8h6M9 12h6M9 16h4" />
                  </svg>

                ) : item.icon === "verified" ? (

                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="m8 12 3 3 5-6" />
                  </svg>

                ) : (

                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>

                )}

              </div>

            </div>

            <p className="mt-3 break-words text-3xl font-bold text-primary-deep">
              {item.value}
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              {item.description}
            </p>

          </article>
        ))}

      </section>


      {/* Development Notice */}

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-800">

        <strong>Financial control:</strong>{" "}

        New donations remain pending until an administrator verifies them.
        Cash verification posts the amount directly to Organization Cash.
        Use fictional donor information during development testing.

      </div>


      {/* Donation Entry and Preview */}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">

        {/* Donation Entry Form */}

        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

          <div className="border-b border-border p-5 sm:p-6">

            <h2 className="text-lg font-bold text-foreground">
              Record a Donation
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Enter donation information and review before saving.
            </p>

          </div>

          <form
            onSubmit={handlePreview}
            className="space-y-5 p-5 sm:p-6"
            aria-busy={saving}
          >

            <fieldset
              disabled={
                saving || submissionUncertain
              }
              className="min-w-0 space-y-5"
            >

              {/* Anonymous Donation */}

              <div className="flex items-center gap-3 rounded-xl bg-background p-4">

                <input
                  id="anonymous"
                  type="checkbox"
                  checked={form.isAnonymous}
                  onChange={(event) =>
                    handleAnonymousChange(
                      event.target.checked,
                    )
                  }
                  className="h-5 w-5 shrink-0 accent-primary"
                />

                <label
                  htmlFor="anonymous"
                  className="text-sm font-semibold"
                >
                  Anonymous donation
                </label>

              </div>


              {/* Donor Information */}

              {!form.isAnonymous && (

                <div className="grid gap-5 sm:grid-cols-2">

                  <div>

                    <label
                      htmlFor="donorName"
                      className={labelClass}
                    >
                      Donor Name *
                    </label>

                    <input
                      id="donorName"
                      type="text"
                      value={form.donorName}
                      onChange={(event) =>
                        updateField(
                          "donorName",
                          event.target.value,
                        )
                      }
                      placeholder="Enter donor name"
                      minLength={2}
                      maxLength={150}
                      required
                      className={inputClass}
                    />

                  </div>

                  <div>

                    <label
                      htmlFor="donorPhone"
                      className={labelClass}
                    >
                      Phone Number (Optional)
                    </label>

                    <input
                      id="donorPhone"
                      type="tel"
                      value={form.donorPhone}
                      onChange={(event) =>
                        updateField(
                          "donorPhone",
                          event.target.value,
                        )
                      }
                      maxLength={20}
                      placeholder="01XXXXXXXXX"
                      className={inputClass}
                    />

                  </div>

                </div>

              )}


              {/* Donation Amount */}

              <div>

                <label
                  htmlFor="amount"
                  className={labelClass}
                >
                  Donation Amount (BDT) *
                </label>

                <div className="relative">

                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-primary">
                    ৳
                  </span>

                  <input
                    id="amount"
                    type="text"
                    inputMode="decimal"
                    value={form.amount}
                    onChange={(event) =>
                      updateField(
                        "amount",
                        event.target.value,
                      )
                    }
                    maxLength={15}
                    placeholder="0.00"
                    required
                    className={`${inputClass} pl-11 text-xl font-semibold`}
                  />

                </div>

              </div>


              {/* Category and Payment Method */}

              <div className="grid gap-5 sm:grid-cols-2">

                <div>

                  <label
                    htmlFor="category"
                    className={labelClass}
                  >
                    Donation Category
                  </label>

                  <select
                    id="category"
                    value={form.category}
                    onChange={(event) =>
                      updateField(
                        "category",
                        event.target
                          .value as DonationCategory,
                      )
                    }
                    className={`${inputClass} font-bengali`}
                  >

                    {categories.map((category) => (
                      <option
                        key={category.value}
                        value={category.value}
                      >
                        {category.label}
                      </option>
                    ))}

                  </select>

                </div>

                <div>

                  <label
                    htmlFor="paymentMethod"
                    className={labelClass}
                  >
                    Payment Method
                  </label>

                  <select
                    id="paymentMethod"
                    value={form.paymentMethod}
                    onChange={(event) =>
                      handlePaymentChange(
                        event.target
                          .value as PaymentMethod,
                      )
                    }
                    className={inputClass}
                  >

                    {paymentMethods.map((method) => (
                      <option
                        key={method.value}
                        value={method.value}
                      >
                        {method.label}
                      </option>
                    ))}

                  </select>

                </div>

              </div>


              {/* Transaction Reference */}

              {form.paymentMethod !== "cash" && (

                <div>

                  <label
                    htmlFor="transactionId"
                    className={labelClass}
                  >
                    Transaction Reference *
                  </label>

                  <input
                    id="transactionId"
                    type="text"
                    value={form.transactionId}
                    onChange={(event) =>
                      updateField(
                        "transactionId",
                        event.target.value,
                      )
                    }
                    maxLength={100}
                    placeholder="Enter transaction reference"
                    required
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-muted-foreground">
                    Online payments require verification.
                  </p>

                </div>

              )}


              {/* Additional Notes */}

              <div>

                <label
                  htmlFor="notes"
                  className={labelClass}
                >
                  Additional Notes (Optional)
                </label>

                <textarea
                  id="notes"
                  value={form.notes}
                  onChange={(event) =>
                    updateField(
                      "notes",
                      event.target.value,
                    )
                  }
                  maxLength={2000}
                  rows={3}
                  placeholder="Additional information..."
                  className={`${inputClass} resize-y`}
                />

              </div>


              {/* Donor Privacy */}

              {!form.isAnonymous && (

                <div className="flex items-start gap-3 rounded-xl bg-background p-4">

                  <input
                    id="publishName"
                    type="checkbox"
                    checked={form.publishDonorName}
                    onChange={(event) =>
                      updateField(
                        "publishDonorName",
                        event.target.checked,
                      )
                    }
                    className="mt-1 h-5 w-5 shrink-0 accent-primary"
                  />

                  <label
                    htmlFor="publishName"
                    className="text-sm leading-relaxed"
                  >
                    Donor has given permission to
                    publish their name in public
                    financial reports.
                  </label>

                </div>

              )}

            </fieldset>


            {/* Error Message */}

            {error && (

              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </div>

            )}


            {/* Uncertain Submission */}

            {submissionUncertain && (

              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                <p className="text-sm text-amber-800">
                  Check the donation records before
                  creating another entry.
                </p>

                <button
                  type="button"
                  onClick={refreshData}
                  disabled={loading}
                  className="min-h-12 w-full rounded-xl border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-800 disabled:opacity-60"
                >
                  Refresh Donation Records
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSubmissionUncertain(false);
                    resetForm();
                  }}
                  className="min-h-12 w-full rounded-xl border border-border bg-white px-4 text-sm font-semibold"
                >
                  I checked the records — reset form
                </button>

              </div>

            )}


            {/* Success Message */}

            {success && (

              <div
                role="status"
                className="break-words rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
              >
                {success}
              </div>

            )}


            {/* Form Actions */}

            <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={resetForm}
                disabled={
                  saving || submissionUncertain
                }
                className="min-h-12 rounded-xl border border-border px-6 text-sm font-semibold transition hover:bg-background disabled:opacity-60"
              >
                Reset Form
              </button>

              <button
                type="submit"
                disabled={
                  saving || submissionUncertain
                }
                className="min-h-12 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:opacity-60"
              >
                Preview Donation
              </button>

            </div>

          </form>

        </section>


        {/* Donation Preview Sidebar */}

        <aside className="space-y-5">

          <section
            aria-live="polite"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
          >

            <h2 className="text-lg font-bold">
              Donation Preview
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Review and confirm your entry.
            </p>

            {preview ? (

              <div className="mt-5 space-y-5">

                <div className="rounded-xl bg-primary-soft p-5 text-center">

                  <p className="text-xs font-semibold text-primary">
                    Donation Amount
                  </p>

                  <p className="mt-2 break-words text-3xl font-bold text-primary-deep">
                    {formatMoney(preview.amount)}
                  </p>

                </div>

                <dl className="space-y-4 text-sm">

                  <div>

                    <dt className="text-muted-foreground">
                      Donor
                    </dt>

                    <dd className="mt-1 break-words font-semibold">
                      {preview.donor_name}
                    </dd>

                  </div>

                  <div>

                    <dt className="text-muted-foreground">
                      Phone Number
                    </dt>

                    <dd className="mt-1 break-words font-semibold">
                      {preview.donor_phone || "—"}
                    </dd>

                  </div>

                  <div>

                    <dt className="text-muted-foreground">
                      Category
                    </dt>

                    <dd className="mt-1 font-bengali font-semibold">
                      {getCategoryLabel(
                        preview.category,
                      )}
                    </dd>

                  </div>

                  <div>

                    <dt className="text-muted-foreground">
                      Payment Method
                    </dt>

                    <dd className="mt-1 font-semibold">
                      {getPaymentLabel(
                        preview.payment_method,
                      )}
                    </dd>

                  </div>

                  <div>

                    <dt className="text-muted-foreground">
                      Transaction Reference
                    </dt>

                    <dd className="mt-1 break-all font-semibold">
                      {preview.transaction_id || "—"}
                    </dd>

                  </div>

                  <div>

                    <dt className="text-muted-foreground">
                      Date
                    </dt>

                    <dd className="mt-1 font-semibold">
                      {formatDate(
                        preview.donation_date,
                      )}
                    </dd>

                  </div>

                  <div>

                    <dt className="text-muted-foreground">
                      Public Name Permission
                    </dt>

                    <dd className="mt-1 font-semibold">
                      {preview.publish_donor_name
                        ? "Allowed"
                        : "Private"}
                    </dd>

                  </div>

                  {preview.notes && (

                    <div>

                      <dt className="text-muted-foreground">
                        Notes
                      </dt>

                      <dd className="mt-1 break-words font-medium">
                        {preview.notes}
                      </dd>

                    </div>

                  )}

                </dl>

                <div className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                  This donation will be saved as pending.
                  It will not count as confirmed income.
                </div>

                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={
                    saving || submissionUncertain
                  }
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >

                  {saving && (
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    />
                  )}

                  {saving
                    ? "Saving Donation..."
                    : "Confirm & Save"}

                </button>

              </div>

            ) : (

              <div className="mt-5 rounded-xl border border-dashed border-border bg-background px-4 py-10 text-center">

                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-2xl text-primary">
                  ৳
                </div>

                <p className="text-sm font-semibold">
                  No preview available
                </p>

                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Complete the donation form to continue.
                </p>

              </div>

            )}

          </section>


          {/* Transparency Card */}

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>

            </div>

            <h3 className="font-bold text-foreground">
              Financial Transparency
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Verified donations will be linked to
              financial records. Private donor
              information must remain protected
              in public reports.
            </p>

          </section>

        </aside>

      </div>


      {/* Donation Records Section */}

      <section className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

        <div className="border-b border-border p-5 sm:p-6">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <h2 className="text-xl font-bold">
                Donation Records
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {loading
                  ? "Loading records..."
                  : listError
                    ? "Records unavailable"
                    : `${total} matching records`}
              </p>

            </div>

            <button
              type="button"
              onClick={refreshData}
              disabled={loading}
              className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold transition hover:bg-background disabled:opacity-60"
            >
              Refresh List
            </button>

          </div>


          {/* Search and Filters */}

          <div className="mt-5 flex flex-col gap-3 lg:flex-row">

            <form
              onSubmit={handleSearch}
              className="flex min-w-0 flex-1 gap-2"
            >

              <input
                aria-label="Search donations"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                maxLength={150}
                placeholder="Search donor or reference..."
                className={`${inputClass} min-w-0`}
              />

              <button
                type="submit"
                className="min-h-12 shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                Search
              </button>

            </form>

            <select
              aria-label="Filter donation status"
              value={statusFilter}
              onChange={(event) =>
                handleStatusChange(
                  event.target.value as StatusFilter,
                )
              }
              className={`${inputClass} lg:w-48`}
            >

              <option value="all">
                All Statuses
              </option>

              <option value="pending">
                Pending
              </option>

              <option value="verified">
                Verified
              </option>

              <option value="rejected">
                Rejected
              </option>

            </select>

            <button
              type="button"
              onClick={clearSearch}
              className="min-h-12 rounded-xl border border-border px-4 text-sm font-semibold transition hover:bg-background"
            >
              Clear
            </button>

          </div>

        </div>


        {/* Loading State */}

        {loading ? (

          <div
            role="status"
            className="flex flex-col items-center justify-center gap-3 p-12"
          >

            <span
              aria-hidden="true"
              className="h-7 w-7 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
            />

            <p className="text-sm text-muted-foreground">
              Loading donation records...
            </p>

          </div>

        ) : listError ? (

          /* Error State */

          <div
            role="alert"
            className="space-y-4 p-8 text-center"
          >

            <p className="text-sm text-red-700">
              {listError}
            </p>

            <button
              type="button"
              onClick={refreshData}
              className="min-h-12 rounded-xl bg-primary px-5 text-sm font-semibold text-white"
            >
              Try Again
            </button>

          </div>

        ) : donations.length === 0 ? (

          /* Empty State */

          <div className="p-12 text-center">

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <rect
                  x="5"
                  y="3"
                  width="14"
                  height="18"
                  rx="2"
                />
                <path d="M9 8h6M9 12h6M9 16h4" />
              </svg>

            </div>

            <p className="font-semibold">
              No donation records found
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              Recorded donations will appear here.
            </p>

            {(
              activeSearch ||
              statusFilter !== "all" ||
              page > 1
            ) && (

              <button
                type="button"
                onClick={clearSearch}
                className="mt-4 min-h-12 rounded-xl border border-border px-5 text-sm font-semibold text-primary"
              >
                Clear Filters
              </button>

            )}

          </div>

        ) : (

          <>

            {/* Desktop Table */}

            <div className="hidden overflow-x-auto md:block">

              <table className="w-full text-left text-sm">

                <thead className="bg-background text-xs uppercase text-muted-foreground">

                  <tr>

                    <th className="px-5 py-4">
                      Donor
                    </th>

                    <th className="px-5 py-4">
                      Amount
                    </th>

                    <th className="px-5 py-4">
                      Category
                    </th>

                    <th className="px-5 py-4">
                      Method
                    </th>

                    <th className="px-5 py-4">
                      Date
                    </th>

                    <th className="px-5 py-4">
                      Status
                    </th>

                    {isAdmin && (
                      <th className="px-5 py-4">
                        Actions
                      </th>
                    )}

                  </tr>

                </thead>

                <tbody className="divide-y divide-border">

                  {donations.map((donation) => (

                    <tr
                      key={donation.id}
                      className="transition hover:bg-background"
                    >

                      <td className="max-w-56 px-5 py-4">

                        <Link
                          href={`/donations/${donation.id}`}
                          className="break-words font-semibold text-primary hover:underline focus-visible:underline"
                        >
                          {donation.is_anonymous
                            ? "Anonymous"
                            : donation.donor_name}
                        </Link>

                        <p
                          title={donation.receipt_number}
                          className="mt-1 truncate text-xs text-muted-foreground"
                        >
                          {donation.receipt_number}
                        </p>

                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-primary-deep">
                        {formatMoney(
                          donation.amount,
                        )}
                      </td>

                      <td className="px-5 py-4 font-bengali">
                        {getCategoryLabel(
                          donation.category,
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {getPaymentLabel(
                          donation.payment_method,
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {formatDate(
                          donation.donation_date,
                        )}
                      </td>

                      <td className="px-5 py-4">

                        <StatusBadge
                          donation={donation}
                        />

                      </td>

                      {isAdmin && (
                        <td className="min-w-56 px-5 py-4">
                          {donation.verification_status === "pending" &&
                            !donation.is_voided ? (
                              <div className="flex flex-wrap gap-2">
                                {donation.payment_method === "cash" && (
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyDonation(donation)}
                                    disabled={processingDonationId !== null}
                                    className="min-h-10 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {processingDonationId === donation.id
                                      ? "Processing..."
                                      : "Confirm Cash Received"}
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleRejectDonation(donation)}
                                  disabled={processingDonationId !== null}
                                  className="min-h-10 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {processingDonationId === donation.id
                                    ? "Processing..."
                                    : "Reject"}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                No action required
                              </span>
                            )}
                        </td>
                      )}

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>


            {/* Mobile Donation Cards */}

            <div className="divide-y divide-border md:hidden">

              {donations.map((donation) => (

                <article
                  key={donation.id}
                  className="space-y-3 p-5"
                >

                  <div className="flex items-start justify-between gap-3">

                    <div className="min-w-0">

                      <Link
                        href={`/donations/${donation.id}`}
                        className="break-words font-semibold text-primary hover:underline focus-visible:underline"
                      >
                        {donation.is_anonymous
                          ? "Anonymous"
                          : donation.donor_name}
                      </Link>

                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        {donation.receipt_number}
                      </p>

                    </div>

                    <div className="shrink-0">

                      <StatusBadge
                        donation={donation}
                      />

                    </div>

                  </div>

                  <p className="break-words text-xl font-bold text-primary-deep">
                    {formatMoney(
                      donation.amount,
                    )}
                  </p>

                  <p className="font-bengali text-sm text-muted-foreground">
                    {getCategoryLabel(
                      donation.category,
                    )}
                  </p>

                  <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">

                    <span>
                      {getPaymentLabel(
                        donation.payment_method,
                      )}
                    </span>

                    <span>
                      {formatDate(
                        donation.donation_date,
                      )}
                    </span>

                  </div>

                  {isAdmin &&
                    donation.verification_status === "pending" &&
                    !donation.is_voided && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {donation.payment_method === "cash" && (
                          <button
                            type="button"
                            onClick={() => handleVerifyDonation(donation)}
                            disabled={processingDonationId !== null}
                            className="min-h-11 rounded-lg bg-green-600 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {processingDonationId === donation.id
                              ? "Processing..."
                              : "Confirm Cash Received"}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleRejectDonation(donation)}
                          disabled={processingDonationId !== null}
                          className="min-h-11 rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {processingDonationId === donation.id
                            ? "Processing..."
                            : "Reject"}
                        </button>
                      </div>
                    )}

                </article>

              ))}

            </div>


            {/* Pagination */}

            <div className="flex items-center justify-between gap-3 border-t border-border p-4">

              <button
                type="button"
                disabled={
                  page <= 1 || loading
                }
                onClick={() =>
                  changePage(page - 1)
                }
                className="min-h-12 rounded-lg border border-border px-4 text-sm font-semibold transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-muted-foreground">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={
                  page >= totalPages || loading
                }
                onClick={() =>
                  changePage(page + 1)
                }
                className="min-h-12 rounded-lg border border-border px-4 text-sm font-semibold transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>

            </div>

          </>

        )}

      </section>


      {/* Footer */}

      <footer className="mt-8 border-t border-border pt-5 text-center text-xs text-muted-foreground">

        Khalashir Bari Development Organization

        <span className="mx-2">·</span>

        Financial Management

      </footer>

    </div>
  );
}
