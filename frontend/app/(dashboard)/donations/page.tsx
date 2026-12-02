
"use client";

import { useState, type FormEvent } from "react";

const categories = [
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

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "mobile_banking", label: "Mobile Banking" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
];

const initialForm = {
  donorName: "",
  donorPhone: "",
  amount: "",
  category: "general",
  paymentMethod: "cash",
  transactionId: "",
  notes: "",
};

type DonationForm = typeof initialForm;

const inputClass =
  "min-h-12 w-full rounded-xl border border-border bg-background px-4 py-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

const labelClass =
  "mb-2 block text-sm font-semibold text-foreground";

export default function DonationsPage() {
  const [form, setForm] =
    useState<DonationForm>(initialForm);

  const [preview, setPreview] =
    useState<DonationForm | null>(null);

  const [error, setError] = useState("");

  function updateField(
    field: keyof DonationForm,
    value: string,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setPreview(null);
  }

  function handlePreview(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const amount = form.amount.trim();

    if (form.donorName.trim().length < 2) {
      setError("Please enter a valid donor name.");
      return;
    }

    if (
      !/^\d{1,10}(\.\d{1,2})?$/.test(amount) ||
      !/[1-9]/.test(amount)
    ) {
      setError("Please enter a valid donation amount.");
      return;
    }

    if (
      form.paymentMethod !== "cash" &&
      !form.transactionId.trim()
    ) {
      setError("Please enter the transaction reference.");
      return;
    }

    setError("");

    setPreview({
      ...form,
      donorName: form.donorName.trim(),
      amount,
    });
  }

  function resetForm() {
    setForm(initialForm);
    setPreview(null);
    setError("");
  }

  const statistics = [
    {
      label: "Recorded Donations",
      value: "—",
      description: "Total donation records",
    },
    {
      label: "Verified Collection",
      value: "—",
      description: "Confirmed financial transactions",
    },
    {
      label: "Pending Verification",
      value: "—",
      description: "Awaiting confirmation",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

      {/* Page Header */}

      <header className="mb-7">
        <p className="mb-2 text-sm font-semibold text-primary">
          Financial Management
        </p>

        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          Donation Management
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Record, monitor and manage organization donations.
        </p>
      </header>

      {/* Statistics */}

      <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {statistics.map((item) => (
          <article
            key={item.label}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-muted-foreground">
              {item.label}
            </p>

            <p className="mt-3 text-3xl font-bold text-primary-deep">
              {item.value}
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              {item.description}
            </p>
          </article>
        ))}

      </section>

      {/* Development Notice */}

      <div className="mb-7 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-800">
        <span className="font-semibold">
          Preview mode:
        </span>{" "}
        You can test the donation form. No financial
        records will be saved until database integration
        is completed.
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">

        {/* Donation Form */}

        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

          <div className="border-b border-border p-5 sm:p-6">

            <h2 className="text-lg font-bold text-foreground">
              Record a Donation
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Enter the donor and payment information.
            </p>

          </div>

          <form
            onSubmit={handlePreview}
            className="space-y-6 p-5 sm:p-6"
          >

            {/* Donor Information */}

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
                  value={form.donorName}
                  onChange={(event) =>
                    updateField(
                      "donorName",
                      event.target.value,
                    )
                  }
                  placeholder="Enter donor name"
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
                  placeholder="01XXXXXXXXX"
                  maxLength={20}
                  className={inputClass}
                />
              </div>

            </div>

            {/* Donation Amount */}

            <div>

              <label
                htmlFor="amount"
                className={labelClass}
              >
                Donation Amount (BDT) *
              </label>

              <div className="relative">

                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-semibold text-primary">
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
                  placeholder="0.00"
                  maxLength={13}
                  required
                  className={`${inputClass} pl-11 text-xl font-semibold`}
                />

              </div>

            </div>

            {/* Category and Payment */}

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
                      event.target.value,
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
                  onChange={(event) => {
                    const method = event.target.value;

                    setForm((previous) => ({
                      ...previous,
                      paymentMethod: method,
                      transactionId:
                        method === "cash"
                          ? ""
                          : previous.transactionId,
                    }));

                    setPreview(null);
                    setError("");
                  }}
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

            {/* Conditional Transaction ID */}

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
                  value={form.transactionId}
                  onChange={(event) =>
                    updateField(
                      "transactionId",
                      event.target.value,
                    )
                  }
                  placeholder="Enter transaction reference"
                  maxLength={100}
                  required
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-muted-foreground">
                  Payment must be verified before it is
                  counted as confirmed income.
                </p>
              </div>
            )}

            {/* Notes */}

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
                rows={3}
                maxLength={2000}
                placeholder="Add relevant information..."
                className={`${inputClass} resize-y`}
              />
            </div>

            {/* Validation Error */}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Actions */}

            <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={resetForm}
                className="min-h-12 rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition hover:bg-background"
              >
                Reset Form
              </button>

              <button
                type="submit"
                className="min-h-12 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover"
              >
                Preview Donation
              </button>

            </div>

          </form>

        </section>

        {/* Right Sidebar */}

        <aside className="space-y-5">

          <section
            aria-live="polite"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
          >

            <h2 className="text-lg font-bold text-foreground">
              Donation Preview
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Review information before submission.
            </p>

            {preview ? (
              <div className="mt-5 space-y-5">

                <div className="rounded-xl bg-primary-soft p-5 text-center">

                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Donation Amount
                  </p>

                  <p className="mt-2 break-all text-3xl font-bold text-primary-deep">
                    ৳ {preview.amount}
                  </p>

                </div>

                <dl className="space-y-4 text-sm">

                  <div>
                    <dt className="text-muted-foreground">
                      Donor
                    </dt>
                    <dd className="mt-1 break-words font-semibold">
                      {preview.donorName}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-muted-foreground">
                      Category
                    </dt>
                    <dd className="mt-1 font-bengali font-semibold">
                      {
                        categories.find(
                          (item) =>
                            item.value === preview.category,
                        )?.label
                      }
                    </dd>
                  </div>

                  <div>
                    <dt className="text-muted-foreground">
                      Payment Method
                    </dt>
                    <dd className="mt-1 font-semibold">
                      {
                        paymentMethods.find(
                          (item) =>
                            item.value ===
                            preview.paymentMethod,
                        )?.label
                      }
                    </dd>
                  </div>

                </dl>

                <div className="rounded-lg bg-amber-50 p-3 text-center text-xs font-semibold text-amber-800">
                  Preview only — Not saved
                </div>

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
                  Complete the donation form to review
                  its information here.
                </p>

              </div>
            )}

          </section>

          {/* Transparency Information */}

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
              Every confirmed donation will be linked
              to a financial record. Private donor
              information will not appear in public
              financial reports.
            </p>

          </section>

        </aside>

      </div>

      {/* Footer */}

      <footer className="mt-8 border-t border-border pt-5 text-center text-xs text-muted-foreground">
        Khalashir Bari Development Organization
        <span className="mx-2">·</span>
        Financial Management
      </footer>

    </div>
  );
}

