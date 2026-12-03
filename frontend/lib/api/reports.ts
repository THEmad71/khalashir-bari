
import { apiRequest } from "./client";

export interface MonthlyReport {
  month: string;
  income: string;
  expense: string;
  net: string;
}

export interface CategoryReport {
  code: string;
  name: string;
  amount: string;
}

export interface FinancialReport {
  currency: string;

  start_date: string | null;
  end_date: string | null;

  total_donations: string;
  total_expenses: string;
  net_income: string;
  available_balance: string | null;

  accounts_configured: boolean;
  missing_accounts: string[];

  monthly_report: MonthlyReport[];

  donation_categories: CategoryReport[];
  expense_categories: CategoryReport[];
}

export interface ReportFilters {
  start_date?: string;
  end_date?: string;
}

export async function getFinancialReport(
  filters: ReportFilters = {},
): Promise<FinancialReport> {
  const params = new URLSearchParams();

  if (filters.start_date) {
    params.set("start_date", filters.start_date);
  }

  if (filters.end_date) {
    params.set("end_date", filters.end_date);
  }

  const query = params.toString();

  return apiRequest<FinancialReport>(
    `/api/v1/reports/summary${query ? `?${query}` : ""}`,
    {
      method: "GET",
    },
  );
}
