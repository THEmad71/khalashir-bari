
"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  createExpense,
  getExpenses,
  type ExpenseList,
  type ExpenseCreate,
} from "@/lib/api/expenses";

import { useAuth } from "@/components/auth/auth-context";
import { ApiError } from "@/lib/api/client";
import type { User } from "@/types/auth";

const categories = [
  ["general", "সাধারণ তহবিল"],
  ["education", "শিক্ষা"],
  ["health", "চিকিৎসা"],
  ["relief", "ত্রাণ সহায়তা"],
  ["community_development", "এলাকার উন্নয়ন"],
  ["other", "অন্যান্য"],
];

const accounts = [
  ["ORG-CASH", "Organization Cash"],
  ["ORG-MOBILE", "Mobile Banking"],
  ["ORG-BANK", "Bank Account"],
];

const inputClass =
  "min-h-12 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

function todayInDhaka() {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Dhaka",
  }).format(new Date());
}

function initialForm() {
  return {
    amount: "",
    category: "general",
    payment_account: "ORG-CASH",
    description: "",
    expense_date: todayInDhaka(),
  };
}

function formatMoney(value: string) {
  const [whole, fraction = "00"] = value.split(".");

  return `৳ ${whole.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ",",
  )}.${fraction.padEnd(2, "0")}`;
}

function getError(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function ExpensesPage() {
  const auth = useAuth();

  const user = (
    "user" in auth ? auth.user : auth
  ) as User;

  if (user.role !== "admin") {
    return (
      <div className="p-8">
        <h1 className="text-xl font-bold">
          Access Denied
        </h1>

        <p className="mt-2 text-muted-foreground">
          Only administrators can manage expenses.
        </p>
      </div>
    );
  }

  return <ExpenseManagement />;
}

function ExpenseManagement() {
  const [form, setForm] = useState(initialForm);

  const [data, setData] =
    useState<ExpenseList | null>(null);

  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [success, setSuccess] = useState("");

  const pendingRequest =
    useRef<ExpenseCreate | null>(null);

  const savingRef = useRef(false);

  const [retryRequired, setRetryRequired] =
    useState(false);

  useEffect(() => {
    let cancelled = false;

    getExpenses()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setListError("");
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setListError(getError(error));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [revision]);

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (savingRef.current) return;

    setError("");
    setSuccess("");

    if (!pendingRequest.current) {
      const amount = form.amount.trim();

      if (
        !/^\d{1,12}(\.\d{1,2})?$/.test(amount) ||
        !/[1-9]/.test(amount)
      ) {
        setError("Enter a valid expense amount.");
        return;
      }

      if (form.description.trim().length < 3) {
        setError("Enter an expense description.");
        return;
      }

      pendingRequest.current = {
        ...form,
        amount,
        description: form.description.trim(),
        expense_date:
          `${form.expense_date}T00:00:00+06:00`,
        request_id: crypto.randomUUID(),
      };
    }

    savingRef.current = true;
    setSaving(true);

    try {
      const result = await createExpense(
        pendingRequest.current,
      );

      pendingRequest.current = null;
      setRetryRequired(false);
      setForm(initialForm());

      setSuccess(
        `Expense draft saved: ${result.reference_number}`,
      );

      setRevision((value) => value + 1);

    } catch (error) {
      const uncertain =
        !(error instanceof ApiError) ||
        error.status === 0 ||
        error.status >= 500;

      if (uncertain) {
        setRetryRequired(true);

        setError(
          "Submission could not be confirmed. Retry the same request without changing its details.",
        );
      } else {
        pendingRequest.current = null;
        setRetryRequired(false);
        setError(getError(error));
      }

    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">

      <header>
        <p className="mb-2 text-sm font-semibold text-primary">
          Financial Management
        </p>

        <h1 className="text-3xl font-bold">
          Expense Management
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Record and monitor organization expenses.
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <p className="text-sm text-muted-foreground">
          Total Posted Expenses
        </p>

        <p className="mt-3 text-3xl font-bold text-primary">
          {data
            ? formatMoney(data.total_expenses)
            : "—"}
        </p>
      </section>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Development testing only. Expense records
        are saved as drafts and do not deduct money
        from the actual balance.
      </div>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h2 className="mb-5 text-xl font-bold">
          Record an Expense
        </h2>

        <form
          onSubmit={handleSave}
          className="space-y-5"
        >

          <fieldset
            disabled={saving || retryRequired}
            className="space-y-5 disabled:opacity-60"
          >

            <div>
              <label
                htmlFor="amount"
                className="mb-2 block text-sm font-semibold"
              >
                Expense Amount (BDT)
              </label>

              <input
                id="amount"
                value={form.amount}
                onChange={(e) =>
                  setForm({
                    ...form,
                    amount: e.target.value,
                  })
                }
                inputMode="decimal"
                placeholder="0.00"
                maxLength={15}
                required
                className={inputClass}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label
                  htmlFor="category"
                  className="mb-2 block text-sm font-semibold"
                >
                  Expense Category
                </label>

                <select
                  id="category"
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  {categories.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="account"
                  className="mb-2 block text-sm font-semibold"
                >
                  Payment Account
                </label>

                <select
                  id="account"
                  value={form.payment_account}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      payment_account: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  {accounts.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <div>
              <label
                htmlFor="expenseDate"
                className="mb-2 block text-sm font-semibold"
              >
                Expense Date
              </label>

              <input
                id="expenseDate"
                type="date"
                value={form.expense_date}
                onChange={(e) =>
                  setForm({
                    ...form,
                    expense_date: e.target.value,
                  })
                }
                required
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-semibold"
              >
                Description
              </label>

              <textarea
                id="description"
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
                rows={3}
                maxLength={1000}
                required
                placeholder="Expense details..."
                className={inputClass}
              />
            </div>

          </fieldset>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="break-words rounded-xl bg-green-50 p-4 text-sm text-green-800"
            >
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="min-h-12 w-full rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
          >
            {saving
              ? "Saving..."
              : retryRequired
                ? "Retry Same Request"
                : "Save Expense Draft"}
          </button>

        </form>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">

        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            Expense Records
          </h2>

          <button
            type="button"
            onClick={() =>
              setRevision((value) => value + 1)
            }
            className="min-h-12 rounded-xl border border-border px-4 text-sm font-semibold"
          >
            Refresh
          </button>
        </div>

        {listError ? (
          <p className="py-6 text-sm text-red-700">
            {listError}
          </p>
        ) : !data ? (
          <p className="py-8 text-center text-muted-foreground">
            Loading expenses...
          </p>
        ) : data.items.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">
            No expense records yet.
          </p>
        ) : (
          <div className="divide-y divide-border">

            {data.items.map((expense) => (
              <article
                key={expense.id}
                className="py-5"
              >

                <div className="flex flex-wrap items-start justify-between gap-3">

                  <div className="min-w-0">
                    <h3 className="break-words font-semibold">
                      {expense.description}
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {expense.category}
                    </p>
                  </div>

                  <p className="font-bold text-primary">
                    {formatMoney(expense.amount)}
                  </p>

                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">

                  <span>
                    {expense.payment_account}
                  </span>

                  <span>
                    {new Date(
                      expense.expense_date,
                    ).toLocaleDateString("en-GB", {
                      timeZone: "Asia/Dhaka",
                    })}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 font-semibold ${
                      expense.status === "posted"
                        ? "bg-green-50 text-green-800"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {expense.status === "posted"
                      ? "Posted"
                      : "Draft"}
                  </span>

                </div>

              </article>
            ))}

          </div>
        )}

      </section>

    </div>
  );
}
