
import { apiRequest } from "@/lib/api/client";
import { getCsrfToken } from "@/lib/api/csrf";

export interface ExpenseCreate {
  amount: string;
  category: string;
  payment_account: string;
  description: string;
  expense_date: string;
  request_id: string;
}

export interface Expense {
  id: string;
  reference_number: string;
  description: string;
  amount: string;
  category: string;
  payment_account: string;
  expense_date: string;
  status: "draft" | "posted";
}

export interface ExpenseList {
  items: Expense[];
  total_expenses: string;
}

const BASE = "/api/v1/expenses";

export async function createExpense(
  payload: ExpenseCreate,
) {
  const token = await getCsrfToken(true);

  return apiRequest<{
    id: string;
    reference_number: string;
    status: string;
  }>(BASE, {
    method: "POST",
    headers: {
      "X-CSRF-Token": token,
    },
    json: payload,
  });
}

export async function getExpenses() {
  return apiRequest<ExpenseList>(BASE);
}
