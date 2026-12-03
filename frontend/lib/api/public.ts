
import { apiRequest } from "./client";

export {
  getPublicOrganization,
  type PublicOrganization,
} from "./settings";

export {
  getPublicProjects,
  type PublicProject,
} from "./projects";

export interface PublicFinancialSummary {
  currency: string;
  total_donations: string;
  total_expenses: string;
  current_balance: string | null;
  balance_available: boolean;
}

export function getPublicFinancialSummary() {
  return apiRequest<PublicFinancialSummary>(
    "/api/v1/public/financial-summary",
    {
      method: "GET",
    },
  );
}

export function formatBanglaMoney(
  value: string | null,
): string {
  if (value === null) {
    return "তথ্য পাওয়া যাচ্ছে না";
  }

  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(
    value,
  );

  if (!match) {
    return "তথ্য পাওয়া যাচ্ছে না";
  }

  const [, sign, whole, fraction = ""] = match;

  const integer = BigInt(whole).toLocaleString("bn-BD");

  const decimals = fraction
    .padEnd(2, "0")
    .replace(
      /[0-9]/g,
      (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)],
    );

  return `${sign}৳${integer}.${decimals}`;
}

export function formatBanglaDate(
  value: string,
): string {
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T00:00:00Z`
      : value,
  );

  if (Number.isNaN(date.getTime())) {
    return "তারিখ পাওয়া যাচ্ছে না";
  }

  return new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export type PublicTransactionType =
  | "all"
  | "income"
  | "expense";

export type PublicTransactionCategory =
  | "all"
  | "general"
  | "education"
  | "health"
  | "relief"
  | "community_development"
  | "other";

export interface PublicTransaction {
  type: "income" | "expense";
  title: string;
  category: PublicTransactionCategory;
  category_label: string;
  amount: string;
  date: string;
  is_adjustment: boolean;
}

export interface PublicTransactionResponse {
  currency: string;
  items: PublicTransaction[];
  total: number;
  page: number;
  page_size: number;
}

export interface PublicTransactionFilters {
  transaction_type?: PublicTransactionType;
  category?: PublicTransactionCategory;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export function getPublicTransactions(
  filters: PublicTransactionFilters = {},
) {
  const params = new URLSearchParams();

  params.set(
    "transaction_type",
    filters.transaction_type ?? "all",
  );

  params.set(
    "category",
    filters.category ?? "all",
  );

  params.set(
    "page",
    String(filters.page ?? 1),
  );

  params.set(
    "page_size",
    String(filters.page_size ?? 20),
  );

  if (filters.start_date) {
    params.set("start_date", filters.start_date);
  }

  if (filters.end_date) {
    params.set("end_date", filters.end_date);
  }

  return apiRequest<PublicTransactionResponse>(
    `/api/v1/public/transactions?${params.toString()}`,
    {
      method: "GET",
    },
  );
}
