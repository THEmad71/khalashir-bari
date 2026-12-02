"use client";
import { previewDonationPosting } from "@/lib/api/donations";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import { useAuth } from "@/components/auth/auth-context";

import {
  getDonation,
  voidDonation,
  rejectDonation,
} from "@/lib/api/donations";

import { ApiError } from "@/lib/api/client";
import type { Donation } from "@/types/donation";
import type { User } from "@/types/auth";

function resolveUser(auth: User | { user: User }): User {
  return "user" in auth ? auth.user : auth;
}

interface DetailResult {
  id: string;
  donation: Donation | null;
  error: string;
}

function formatMoney(value: string) {
  const [whole, decimal = "00"] = value.split(".");

  return `৳ ${whole.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ",",
  )}.${decimal.padEnd(2, "0")}`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">
        {label}
      </dt>

      <dd className="mt-1 break-words font-semibold text-foreground">
        {value || "—"}
      </dd>
    </div>
  );
}

export default function DonationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  return <DonationDetails key={id} id={id} />;
}

function DonationDetails({ id }: { id: string }) {
  const user = resolveUser(useAuth());

  const [result, setResult] =
    useState<DetailResult | null>(null);

  const [reason, setReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [action, setAction] = useState<"void" | "reject">("void");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [uncertain, setUncertain] = useState(false);

  const savingRef = useRef(false);

  const currentResult =
    result?.id === id ? result : null;

  const donation =
    currentResult?.donation ?? null;

  const loading = currentResult === null;

  const canCancel =
    user.role === "admin" &&
    donation !== null &&
    !donation.is_voided &&
    donation.verification_status === "pending";

  useEffect(() => {
    let cancelled = false;

    getDonation(id)
      .then((record) => {
        if (cancelled) return;

        setResult({
          id,
          donation: record,
          error: "",
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        setResult({
          id,
          donation: null,
          error:
            error instanceof ApiError
              ? error.message
              : "Unable to load donation.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handlePostingPreview() {
  if (
    !canCancel ||
    donation?.payment_method !== "cash" ||
    savingRef.current ||
    uncertain
  ) {
    return;
  }

  savingRef.current = true;
  setSaving(true);
  setSuccess("");
  setActionError("");

  try {
    const result = await previewDonationPosting(id);

    setSuccess(
      `${result.message} Amount: ৳${result.amount}. ` +
      `Account: ${result.receiving_account}. ` +
      `Fund: ${result.income_account}.`,
    );
  } catch (error) {
    setSuccess(
      error instanceof ApiError
        ? `Preview failed: ${error.message}`
        : "Posting preview failed.",
    );
  } finally {
    savingRef.current = false;
    setSaving(false);
  }
  }
  async function handleCancel() {
    if (
      !canCancel ||
      savingRef.current ||
      uncertain
    ) {
      return;
    }

    setActionError("");
    setSuccess("");

    if (reason.trim().length < 5 || reason.trim().length > 1000) {
      setActionError(
        "Please enter a reason between 5 and 1000 characters.",
      );
      return;
    }

    savingRef.current = true;
    setSaving(true);

    try {
      const updated =
        action === "reject"
          ? await rejectDonation(id, reason.trim())
          : await voidDonation(id, reason.trim());

      setResult({
        id,
        donation: updated,
        error: "",
      });

      setShowCancel(false);
      setReason("");

      setSuccess(
        action === "reject"
          ? "Donation rejected successfully."
          : "Donation record cancelled successfully. Its audit history has been preserved.",
      );
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.status === 0 ||
        error.status >= 500 ||
        error.status === 409
      ) {
        setUncertain(true);

        setActionError(
          "The result could not be confirmed. Reload this page and check the record before trying again.",
        );
      } else {
        setActionError(error.message);
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">

      {/* Navigation */}

      <Link
        href="/donations"
        className="mb-6 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        ← Back to Donations
      </Link>

      <header className="mb-6">
        <p className="mb-2 text-sm font-semibold text-primary">
          Financial Management
        </p>

        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          Donation Details
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          View donation information and record status.
        </p>
      </header>

      {/* Loading */}

      {loading && (
        <div
          role="status"
          className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-muted-foreground"
        >
          Loading donation details...
        </div>
      )}

      {/* Error */}

      {currentResult?.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          <p>{currentResult.error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 min-h-12 rounded-xl border border-red-200 bg-white px-5 font-semibold"
          >
            Try Again
          </button>
        </div>
      )}

      {donation && (
        <div className="space-y-6">

          {/* Amount Card */}

          <section className="rounded-2xl bg-primary p-6 text-white sm:p-8">
            <p className="text-sm text-white/80">
              Donation Amount
            </p>

            <h2 className="mt-3 break-words text-3xl font-bold sm:text-4xl">
              {formatMoney(donation.amount)}
            </h2>

            <p className="mt-4 break-all text-xs text-white/80">
              {donation.receipt_number}
            </p>

            <span className="mt-4 inline-flex rounded-full bg-white/15 px-4 py-2 text-xs font-semibold capitalize">
              {donation.is_voided
                ? "Cancelled"
                : donation.verification_status}
            </span>
          </section>

          {/* Donor Details */}

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
            <h2 className="mb-5 border-b border-border pb-4 text-lg font-bold">
              Donor Information
            </h2>

            <dl className="grid gap-6 sm:grid-cols-2">
              <DetailItem
                label="Donor Name"
                value={
                  donation.is_anonymous
                    ? "Anonymous"
                    : donation.donor_name
                }
              />

              <DetailItem
                label="Phone Number"
                value={
                  donation.is_anonymous
                    ? "Private"
                    : donation.donor_phone || "—"
                }
              />

              <DetailItem
                label="Anonymous Donation"
                value={
                  donation.is_anonymous
                    ? "Yes"
                    : "No"
                }
              />

              <DetailItem
                label="Public Name Permission"
                value={
                  donation.publish_donor_name &&
                  !donation.is_anonymous
                    ? "Allowed"
                    : "Private"
                }
              />
            </dl>
          </section>

          {/* Payment Details */}

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
            <h2 className="mb-5 border-b border-border pb-4 text-lg font-bold">
              Payment Information
            </h2>

            <dl className="grid gap-6 sm:grid-cols-2">
              <DetailItem
                label="Donation Category"
                value={donation.category.replaceAll(
                  "_",
                  " ",
                )}
              />

              <DetailItem
                label="Payment Method"
                value={donation.payment_method.replaceAll(
                  "_",
                  " ",
                )}
              />

              <DetailItem
                label="Transaction Reference"
                value={donation.transaction_id || "—"}
              />

              <DetailItem
                label="Donation Date"
                value={formatDate(donation.donation_date)}
              />

              <DetailItem
                label="Receipt Reference"
                value={donation.receipt_number}
              />

              <DetailItem
                label="Verification Status"
                value={donation.verification_status}
              />

              <DetailItem
                label="Reviewed At"
                value={
                  donation.verified_at
                    ? formatDate(donation.verified_at)
                    : "Not reviewed"
                }
              />

              <DetailItem
                label="Recorded At"
                value={formatDate(donation.created_at)}
              />
            </dl>

            {donation.notes && (
              <div className="mt-6 rounded-xl bg-background p-4">
                <p className="mb-2 text-sm font-semibold">
                  Additional Notes
                </p>

                <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                  {donation.notes}
                </p>
              </div>
            )}
          </section>

          {/* Cancelled Record Information */}

          {donation.is_voided && (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-4 text-lg font-bold">
                Cancellation Information
              </h2>

              <dl className="grid gap-5 sm:grid-cols-2">
                <DetailItem
                  label="Cancelled At"
                  value={
                    donation.voided_at
                      ? formatDate(donation.voided_at)
                      : "—"
                  }
                />

                <DetailItem
                  label="Cancellation Reason"
                  value={donation.void_reason || "—"}
                />
              </dl>
            </section>
          )}

          {/* Success Message */}

          {success && (
            <div
              role="status"
              className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
            >
              {success}
            </div>
          )}

          {/* Administrator Actions */}

          {donation.payment_method === "cash" && (
            <button
              type="button"
              onClick={() => void handlePostingPreview()}
              disabled={saving || uncertain}
              className="mt-5 min-h-12 w-full rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {saving ? "Processing..." : "Preview Cash Posting"}
            </button>
          )}

          {canCancel && (
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold">
                Administrator Actions
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Pending donations may be rejected or
                cancelled. The original record and audit
                history will remain in the database.
              </p>

              {!showCancel ? (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setAction("reject");
                      setShowCancel(true);
                    }}
                    className="min-h-12 rounded-xl border border-amber-300 px-5 text-sm font-semibold text-amber-800 hover:bg-amber-50"
                  >
                    Reject Donation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAction("void");
                      setShowCancel(true);
                    }}
                    className="min-h-12 rounded-xl border border-red-200 px-5 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    Cancel Record
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-4 rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="text-sm font-semibold text-red-800">
                    {action === "reject" ? "Confirm rejection" : "Confirm cancellation"}
                  </p>

                  <label
                    htmlFor="cancelReason"
                    className="block text-sm font-medium text-red-800"
                  >
                    {action === "reject" ? "Reason for rejection" : "Reason for cancellation"}
                  </label>

                  <textarea
                    id="cancelReason"
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      setActionError("");
                    }}
                    disabled={saving || uncertain}
                    maxLength={1000}
                    rows={3}
                    placeholder="Enter the reason..."
                    className="w-full rounded-xl border border-red-200 bg-white p-3 text-base outline-none focus:ring-2 focus:ring-red-200"
                  />

                  {actionError && (
                    <p
                      role="alert"
                      className="text-sm text-red-700"
                    >
                      {actionError}
                    </p>
                  )}

                  {uncertain && (
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="min-h-12 rounded-xl border border-border bg-white px-5 text-sm font-semibold"
                    >
                      Reload and Check Record
                    </button>
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => void handleCancel()}
                      disabled={saving || uncertain}
                      className="min-h-12 rounded-xl bg-red-700 px-5 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {saving
                        ? "Processing..."
                        : action === "reject"
                          ? "Confirm Rejection"
                          : "Confirm Cancellation"}
                    </button>

                    <button
                      type="button"
                      disabled={saving || uncertain}
                      onClick={() => {
                        setShowCancel(false);
                        setReason("");
                        setActionError("");
                      }}
                      className="min-h-12 rounded-xl border border-border bg-white px-5 text-sm font-semibold"
                    >
                      Go Back
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
